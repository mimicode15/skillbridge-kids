import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import {
  CUSTOMER_START_WALLET,
  OWNER_START_CASH,
  defaultPrices,
  defaultStock,
  fallbackTwistForRound,
} from "../src/lib/gameEngine";

export function economyReset(token: number) {
  return {
    status: "lobby" as const,
    phase: "lobby" as const,
    ownerReady: false,
    customerReady: false,
    countdownStartedAt: null,
    endsAt: null,
    round: 1,
    twistToken: token,
    ownerCash: OWNER_START_CASH,
    ownerProfit: 0,
    customerWallet: CUSTOMER_START_WALLET,
    customerSavings: 0,
    owned: [],
    prices: defaultPrices(),
    stock: defaultStock(),
    twist: fallbackTwistForRound(1),
    news: null,
    lastRound: null,
    history: [],
  };
}

export async function scheduleTwist(
  ctx: MutationCtx,
  roomId: Id<"rooms">,
  round: number,
  token: number,
) {
  await ctx.scheduler.runAfter(0, internal.gamemaker.generateForRound, {
    roomId,
    round,
    token,
  });
}
