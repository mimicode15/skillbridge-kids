import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx, mutation } from "./_generated/server";
import { defaultPrices, defaultStock, fallbackTwistForRound } from "../src/lib/gameEngine";
import { defaultIce, type IceState } from "../src/lib/gameTypes";
import {
  clampPrice,
  clampScoops,
  counterTotal,
  resolveBuy,
  resolveOffer,
  resolveSave,
  stockingCost,
  type ResolvedIce,
} from "../src/lib/roundEngine";
import { okResultV, perkV, reasonV } from "./model";
import { findRoomByCode } from "./roomStore";

const emptyMap = { cotton_tee: 0, classic_elephant_pants: 0, tiedye_elephant_pants: 0 };

function liveIce(ice: IceState | undefined): IceState {
  return ice ?? defaultIce();
}

function booksFrom(room: Doc<"rooms">, ice: IceState) {
  return {
    ownerCash: room.ownerCash,
    ownerProfit: room.ownerProfit,
    wallet: room.customerWallet,
    savings: room.customerSavings,
    happiness: ice.happiness,
    cones: ice.cones,
    scoops: ice.scoops,
    menu: ice.price,
    perk: ice.perk,
    costDelta: room.twist.costDelta,
    demand: room.twist.demandMultiplier,
  };
}

async function finishRound(ctx: MutationCtx, room: Doc<"rooms">, ice: IceState, result: ResolvedIce) {
  const playerScoops = result.cones - ice.cones;
  const owned: Array<"cotton_tee"> = result.cones > 0 ? ["cotton_tee"] : [];
  const bought: Array<"cotton_tee"> = result.outcome === "deal" ? ["cotton_tee"] : [];
  const stored = {
    round: room.round,
    prices: { ...room.prices, cotton_tee: ice.price },
    stock: { ...emptyMap, cotton_tee: ice.scoops },
    customerAction: result.outcome === "deal" ? ("buy" as const) : ("skip" as const),
    bought,
    missed: [] as Array<{ itemId: "cotton_tee"; reason: "wallet" }>,
    saved: Math.max(0, result.savings - room.customerSavings),
    npcSold: { ...emptyMap, cotton_tee: Math.max(0, result.sold - playerScoops) },
    npcDemand: { ...emptyMap, cotton_tee: Math.max(result.sold, playerScoops) },
    revenue: result.revenue,
    stockingCost: result.stockingCost,
    profitDelta: result.profitDelta,
    ownerCash: result.ownerCash,
    ownerProfit: result.ownerProfit,
    customerWallet: result.wallet,
    customerSavings: result.savings,
    owned: [...owned],
    concept: room.twist.concept,
    titleEn: room.twist.titleEn,
    titleTh: room.twist.titleTh,
  };
  const nextIce: IceState = {
    ...defaultIce(Date.now() + 5000),
    happiness: result.happiness,
    cones: result.cones,
    lastTakeawayEn: result.takeawayEn,
    lastTakeawayTh: result.takeawayTh,
    lastOutcome: result.outcome,
    lastProfit: result.profitDelta,
    lastWaste: result.wasteBaht,
    lastPaid: result.paid,
  };
  const patch = {
    ownerCash: result.ownerCash,
    ownerProfit: result.ownerProfit,
    customerWallet: result.wallet,
    customerSavings: result.savings,
    owned: [...owned],
    lastRound: stored,
    history: [...room.history, stored],
    ice: nextIce,
    prices: defaultPrices(),
    stock: defaultStock(),
  };
  if (room.round >= 5) {
    await ctx.db.patch(room._id, { ...patch, status: "finished", phase: "pricing" });
    return;
  }
  const nextRound = room.round + 1;
  const token = room.twistToken + 1;
  await ctx.db.patch(room._id, {
    ...patch,
    round: nextRound,
    phase: "pricing",
    twist: fallbackTwistForRound(nextRound),
    twistToken: token,
  });
  await ctx.scheduler.runAfter(0, internal.gamemaker.generateForRound, {
    roomId: room._id,
    round: nextRound,
    token,
  });
}

async function applyReply(ctx: MutationCtx, room: Doc<"rooms">, reply: "accept" | "counter" | "decline") {
  const ice = liveIce(room.ice);
  const offer = ice.offerPrice ?? 0;
  const scoops = ice.offerScoops ?? 1;
  const total = reply === "counter" ? counterTotal(ice.price, offer, scoops) : reply === "accept" ? offer : 0;
  const result = resolveOffer(booksFrom(room, ice), total, scoops, reply !== "decline");
  await finishRound(ctx, room, ice, result);
}

export const submitOwnerPlan = mutation({
  args: {
    code: v.string(),
    playerId: v.string(),
    scoops: v.number(),
    price: v.number(),
    perk: perkV,
  },
  returns: okResultV,
  handler: async (ctx, args) => {
    const room = await findRoomByCode(ctx, args.code);
    if (!room) return { ok: false, error: "not_found" as const };
    if (room.ownerId !== args.playerId) return { ok: false, error: "not_your_role" as const };
    if (room.status !== "playing" || room.phase !== "pricing") return { ok: false, error: "wrong_phase" as const };
    const ice = liveIce(room.ice);
    const scoops = clampScoops(args.scoops);
    const price = clampPrice(args.price);
    const cost = stockingCost(scoops, room.twist.costDelta, args.perk);
    if (cost > room.ownerCash) return { ok: false, error: "not_enough_cash" as const };
    const next: IceState = {
      ...ice,
      scoops,
      price,
      perk: args.perk,
      offerPrice: null,
      offerScoops: null,
      offerReason: null,
    };
    await ctx.db.patch(room._id, {
      ice: next,
      phase: "shopping",
      prices: { ...room.prices, cotton_tee: price },
      stock: { ...room.stock, cotton_tee: scoops },
    });
    return { ok: true, error: null };
  },
});

export const submitCustomerChoice = mutation({
  args: {
    code: v.string(),
    playerId: v.string(),
    action: v.union(v.literal("buy"), v.literal("bargain"), v.literal("save")),
    offerPrice: v.optional(v.number()),
    offerScoops: v.optional(v.number()),
    reason: v.optional(reasonV),
  },
  returns: okResultV,
  handler: async (ctx, args) => {
    const room = await findRoomByCode(ctx, args.code);
    if (!room) return { ok: false, error: "not_found" as const };
    if (room.customerId !== args.playerId) return { ok: false, error: "not_your_role" as const };
    if (room.status !== "playing" || room.phase !== "shopping") return { ok: false, error: "wrong_phase" as const };
    const ice = liveIce(room.ice);
    if (ice.scoops < 1) return { ok: false, error: "wrong_phase" as const };
    if (args.action === "bargain") {
      const scoops = args.offerScoops === 2 ? 2 : 1;
      const offer = Math.round(args.offerPrice ?? 0);
      const ceiling = ice.price * scoops;
      if (offer < 10 || offer >= ceiling) return { ok: false, error: "not_enough_cash" as const };
      await ctx.db.patch(room._id, {
        phase: "bargain",
        ice: {
          ...ice,
          offerPrice: offer,
          offerScoops: scoops,
          offerReason: args.reason ?? "allowance",
        },
      });
      await ctx.scheduler.runAfter(10000, internal.ice.expireBargain, { roomId: room._id, round: room.round });
      return { ok: true, error: null };
    }
    const result = args.action === "buy" ? resolveBuy(booksFrom(room, ice)) : resolveSave(booksFrom(room, ice));
    if (args.action === "buy" && result.outcome !== "deal") return { ok: false, error: "not_enough_cash" as const };
    await finishRound(ctx, room, ice, result);
    return { ok: true, error: null };
  },
});

export const submitOwnerReply = mutation({
  args: {
    code: v.string(),
    playerId: v.string(),
    reply: v.union(v.literal("accept"), v.literal("counter"), v.literal("decline")),
  },
  returns: okResultV,
  handler: async (ctx, args) => {
    const room = await findRoomByCode(ctx, args.code);
    if (!room) return { ok: false, error: "not_found" as const };
    if (room.ownerId !== args.playerId) return { ok: false, error: "not_your_role" as const };
    if (room.status !== "playing" || room.phase !== "bargain") return { ok: false, error: "wrong_phase" as const };
    await applyReply(ctx, room, args.reply);
    return { ok: true, error: null };
  },
});

export const expireBargain = internalMutation({
  args: { roomId: v.id("rooms"), round: v.number() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const room = await ctx.db.get(args.roomId);
    if (!room || room.status !== "playing" || room.phase !== "bargain" || room.round !== args.round) return null;
    await applyReply(ctx, room, "decline");
    return null;
  },
});

export type RoomId = Id<"rooms">;
