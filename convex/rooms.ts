import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { defaultIce } from "../src/lib/gameTypes";
import { economyReset, scheduleTwist } from "./economy";
import { okResultV, roomReturnV } from "./model";
import { findRoomByCode, normalizeCode } from "./roomStore";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";

function makeCode(): string {
  let code = "";
  for (let i = 0; i < 4; i += 1) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
}

const roleV = v.union(v.literal("owner"), v.literal("customer"));

export const createRoom = mutation({
  args: {
    playerId: v.string(),
    role: roleV,
  },
  returns: v.object({ code: v.string() }),
  handler: async (ctx, args) => {
    const playerId = args.playerId.trim().slice(0, 80);
    if (!playerId) throw new Error("Missing player");

    let code = makeCode();
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const existing = await findRoomByCode(ctx, code);
      if (!existing) break;
      code = makeCode();
    }

    const roomId = await ctx.db.insert("rooms", {
      code,
      ownerId: args.role === "owner" ? playerId : null,
      customerId: args.role === "customer" ? playerId : null,
      ...economyReset(1),
    });
    await scheduleTwist(ctx, roomId, 1, 1);
    return { code };
  },
});

export const joinRoom = mutation({
  args: {
    code: v.string(),
    playerId: v.string(),
    role: roleV,
  },
  returns: okResultV,
  handler: async (ctx, args) => {
    const playerId = args.playerId.trim().slice(0, 80);
    const code = normalizeCode(args.code);
    if (!playerId || code.length !== 4) return { ok: false, error: "bad_code" as const };

    const room = await findRoomByCode(ctx, code);
    if (!room) return { ok: false, error: "not_found" as const };

    const ownerId = room.ownerId;
    const customerId = room.customerId;
    if (args.role === "owner" && customerId === playerId) {
      return { ok: false, error: "role_taken" as const };
    }
    if (args.role === "customer" && ownerId === playerId) {
      return { ok: false, error: "role_taken" as const };
    }
    if (args.role === "owner" && ownerId && ownerId !== playerId) {
      return { ok: false, error: "role_taken" as const };
    }
    if (args.role === "customer" && customerId && customerId !== playerId) {
      return { ok: false, error: "role_taken" as const };
    }

    const nextOwner = args.role === "owner" ? playerId : ownerId;
    const nextCustomer = args.role === "customer" ? playerId : customerId;
    const bothSeated = Boolean(nextOwner && nextCustomer);
    const start = room.status === "lobby" && bothSeated;

    await ctx.db.patch(room._id, {
      ownerId: nextOwner,
      customerId: nextCustomer,
      ...(start
        ? {
            status: "briefing" as const,
            phase: "lobby" as const,
            ownerReady: false,
            customerReady: false,
            countdownStartedAt: null,
          }
        : {}),
    });
    return { ok: true, error: null };
  },
});

export const startBriefing = mutation({
  args: {
    code: v.string(),
    playerId: v.string(),
  },
  returns: okResultV,
  handler: async (ctx, args) => {
    const playerId = args.playerId.trim().slice(0, 80);
    const room = await findRoomByCode(ctx, args.code);
    if (!room || !playerId) return { ok: false, error: "not_found" as const };
    if (room.ownerId !== playerId && room.customerId !== playerId) {
      return { ok: false, error: "not_your_role" as const };
    }
    if (room.status !== "lobby") return { ok: false, error: "wrong_phase" as const };
    await ctx.db.patch(room._id, {
      status: "briefing",
      phase: "lobby",
      ownerReady: false,
      customerReady: false,
      countdownStartedAt: null,
      endsAt: null,
    });
    return { ok: true, error: null };
  },
});

export const markReady = mutation({
  args: {
    code: v.string(),
    playerId: v.string(),
  },
  returns: okResultV,
  handler: async (ctx, args) => {
    const playerId = args.playerId.trim().slice(0, 80);
    const room = await findRoomByCode(ctx, args.code);
    if (!room || !playerId) return { ok: false, error: "not_found" as const };
    const isOwner = room.ownerId === playerId;
    const isCustomer = room.customerId === playerId;
    if (!isOwner && !isCustomer) return { ok: false, error: "not_your_role" as const };
    if (room.status !== "briefing") return { ok: false, error: "wrong_phase" as const };

    const ownerReady = isOwner ? true : Boolean(room.ownerReady);
    const customerReady = isCustomer ? true : Boolean(room.customerReady);
    const bothReady = Boolean(room.ownerId && room.customerId && ownerReady && customerReady);
    await ctx.db.patch(room._id, {
      ownerReady,
      customerReady,
      ...(bothReady
        ? {
            status: "countdown" as const,
            phase: "lobby" as const,
            countdownStartedAt: Date.now(),
          }
        : {}),
    });
    if (bothReady) {
      await ctx.scheduler.runAfter(3000, internal.rooms.openMarket, { roomId: room._id });
    }
    return { ok: true, error: null };
  },
});

const MATCH_MS = 180_000;

async function openMarketIfDue(ctx: MutationCtx, roomId: Id<"rooms">) {
  const room = await ctx.db.get(roomId);
  if (!room || room.status !== "countdown") return;
  const started = room.countdownStartedAt ?? 0;
  if (Date.now() < started + 2800) return;
  const endsAt = Date.now() + MATCH_MS;
  const ice = room.ice ?? defaultIce();
  await ctx.db.patch(room._id, {
    status: "playing",
    phase: "pricing",
    endsAt,
    ice: { ...ice, eventEndsAt: Date.now() + 5000 },
  });
  await ctx.scheduler.runAfter(MATCH_MS, internal.rooms.finishOnTime, { roomId });
}

async function finishIfDue(ctx: MutationCtx, roomId: Id<"rooms">) {
  const room = await ctx.db.get(roomId);
  if (!room || room.status !== "playing") return;
  const ends = room.endsAt;
  if (!ends || Date.now() + 250 < ends) return;
  await ctx.db.patch(room._id, { status: "finished" });
}

export const openMarket = internalMutation({
  args: { roomId: v.id("rooms") },
  returns: v.null(),
  handler: async (ctx, args) => {
    await openMarketIfDue(ctx, args.roomId);
    return null;
  },
});

export const finishOnTime = internalMutation({
  args: { roomId: v.id("rooms") },
  returns: v.null(),
  handler: async (ctx, args) => {
    await finishIfDue(ctx, args.roomId);
    return null;
  },
});

export const expireMatch = mutation({
  args: {
    code: v.string(),
    playerId: v.string(),
  },
  returns: okResultV,
  handler: async (ctx, args) => {
    const playerId = args.playerId.trim().slice(0, 80);
    const room = await findRoomByCode(ctx, args.code);
    if (!room || !playerId) return { ok: false, error: "not_found" as const };
    if (room.ownerId !== playerId && room.customerId !== playerId) {
      return { ok: false, error: "not_your_role" as const };
    }
    await finishIfDue(ctx, room._id);
    return { ok: true, error: null };
  },
});

export const releaseMarket = mutation({
  args: {
    code: v.string(),
    playerId: v.string(),
  },
  returns: okResultV,
  handler: async (ctx, args) => {
    const playerId = args.playerId.trim().slice(0, 80);
    const room = await findRoomByCode(ctx, args.code);
    if (!room || !playerId) return { ok: false, error: "not_found" as const };
    if (room.ownerId !== playerId && room.customerId !== playerId) {
      return { ok: false, error: "not_your_role" as const };
    }
    await openMarketIfDue(ctx, room._id);
    return { ok: true, error: null };
  },
});

export const getRoomByCode = query({
  args: { code: v.string() },
  returns: v.union(roomReturnV, v.null()),
  handler: async (ctx, args) => {
    return await findRoomByCode(ctx, args.code);
  },
});

export const resetRoom = mutation({
  args: {
    code: v.string(),
    playerId: v.string(),
  },
  returns: okResultV,
  handler: async (ctx, args) => {
    const playerId = args.playerId.trim().slice(0, 80);
    const room = await findRoomByCode(ctx, args.code);
    if (!room || !playerId) return { ok: false, error: "not_found" as const };
    if (room.ownerId !== playerId && room.customerId !== playerId) {
      return { ok: false, error: "not_your_role" as const };
    }

    const token = room.twistToken + 1;
    const bothSeated = Boolean(room.ownerId && room.customerId);
    await ctx.db.patch(room._id, {
      ...economyReset(token),
      ownerId: room.ownerId,
      customerId: room.customerId,
      status: bothSeated ? "briefing" : "lobby",
      phase: "lobby",
      ownerReady: false,
      customerReady: false,
      countdownStartedAt: null,
      endsAt: null,
    });
    await scheduleTwist(ctx, room._id, 1, token);
    return { ok: true, error: null };
  },
});
