import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, mutation } from "./_generated/server";
import {
  defaultPrices,
  defaultStock,
  fallbackTwistForRound,
  ownerMoveFitsCash,
  resolveRound,
  type ItemId,
} from "../src/lib/gameEngine";
import { countMapV, itemIdV, newsV, okResultV, twistV } from "./model";
import { findRoomByCode } from "./roomStore";

const customerActionV = v.union(v.literal("buy"), v.literal("skip"));

export const updateOwnerDraft = mutation({
  args: {
    code: v.string(),
    playerId: v.string(),
    prices: countMapV,
    stock: countMapV,
  },
  returns: okResultV,
  handler: async (ctx, args) => {
    const room = await findRoomByCode(ctx, args.code);
    if (!room) return { ok: false, error: "not_found" as const };
    if (room.ownerId !== args.playerId) return { ok: false, error: "not_your_role" as const };
    if (room.status !== "playing" || room.phase === "shopping") {
      return { ok: false, error: "wrong_phase" as const };
    }
    const fitted = ownerMoveFitsCash(room.ownerCash, args.prices, args.stock, room.twist.costDelta);
    await ctx.db.patch(room._id, {
      prices: fitted.prices,
      stock: fitted.stock,
    });
    return { ok: true, error: null };
  },
});

export const submitOwnerMove = mutation({
  args: {
    code: v.string(),
    playerId: v.string(),
    prices: countMapV,
    stock: countMapV,
  },
  returns: okResultV,
  handler: async (ctx, args) => {
    const room = await findRoomByCode(ctx, args.code);
    if (!room) return { ok: false, error: "not_found" as const };
    if (room.ownerId !== args.playerId) return { ok: false, error: "not_your_role" as const };
    if (room.status !== "playing" || room.phase !== "pricing") {
      return { ok: false, error: "wrong_phase" as const };
    }
    const fitted = ownerMoveFitsCash(room.ownerCash, args.prices, args.stock, room.twist.costDelta);
    if (!fitted.ok) return { ok: false, error: "not_enough_cash" as const };
    await ctx.db.patch(room._id, {
      prices: fitted.prices,
      stock: fitted.stock,
      phase: "shopping",
    });
    return { ok: true, error: null };
  },
});

export const submitCustomerMove = mutation({
  args: {
    code: v.string(),
    playerId: v.string(),
    action: customerActionV,
    selected: v.array(itemIdV),
  },
  returns: okResultV,
  handler: async (ctx, args) => {
    const room = await findRoomByCode(ctx, args.code);
    if (!room) return { ok: false, error: "not_found" as const };
    if (room.customerId !== args.playerId) return { ok: false, error: "not_your_role" as const };
    if (room.status !== "playing" || room.phase !== "shopping") {
      return { ok: false, error: "wrong_phase" as const };
    }

    const resolved = resolveRound({
      ownerCash: room.ownerCash,
      ownerProfit: room.ownerProfit,
      customerWallet: room.customerWallet,
      customerSavings: room.customerSavings,
      owned: room.owned as ItemId[],
      prices: room.prices,
      stock: room.stock,
      customerAction: args.action,
      selected: args.selected as ItemId[],
      twist: room.twist,
    });

    const stored = {
      round: room.round,
      prices: resolved.prices,
      stock: resolved.stock,
      customerAction: resolved.customerAction,
      bought: resolved.bought,
      missed: resolved.missed,
      saved: resolved.saved,
      npcSold: resolved.npcSold,
      npcDemand: resolved.npcDemand,
      revenue: resolved.revenue,
      stockingCost: resolved.stockingCost,
      profitDelta: resolved.profitDelta,
      ownerCash: resolved.ownerCash,
      ownerProfit: resolved.ownerProfit,
      customerWallet: resolved.customerWallet,
      customerSavings: resolved.customerSavings,
      owned: resolved.owned,
      concept: room.twist.concept,
      titleEn: room.twist.titleEn,
      titleTh: room.twist.titleTh,
    };

    if (room.round >= 5) {
      await ctx.db.patch(room._id, {
        ownerCash: resolved.ownerCash,
        ownerProfit: resolved.ownerProfit,
        customerWallet: resolved.customerWallet,
        customerSavings: resolved.customerSavings,
        owned: resolved.owned,
        lastRound: stored,
        history: [...room.history, stored],
        status: "finished",
        phase: "pricing",
      });
      return { ok: true, error: null };
    }

    const nextRound = room.round + 1;
    const token = room.twistToken + 1;
    await ctx.db.patch(room._id, {
      ownerCash: resolved.ownerCash,
      ownerProfit: resolved.ownerProfit,
      customerWallet: resolved.customerWallet,
      customerSavings: resolved.customerSavings,
      owned: resolved.owned,
      lastRound: stored,
      history: [...room.history, stored],
      round: nextRound,
      phase: "pricing",
      prices: defaultPrices(),
      stock: defaultStock(),
      twist: fallbackTwistForRound(nextRound),
      twistToken: token,
    });
    await ctx.scheduler.runAfter(0, internal.gamemaker.generateForRound, {
      roomId: room._id,
      round: nextRound,
      token,
    });
    return { ok: true, error: null };
  },
});

export const applyTwist = internalMutation({
  args: {
    roomId: v.id("rooms"),
    round: v.number(),
    token: v.number(),
    twist: twistV,
    news: newsV,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const room = await ctx.db.get(args.roomId);
    if (!room) return null;
    if (room.round !== args.round || room.twistToken !== args.token) return null;
    if (room.phase === "shopping" || room.status === "finished") return null;
    await ctx.db.patch(room._id, {
      twist: args.twist,
      ...(args.news ? { news: args.news } : {}),
    });
    return null;
  },
});
