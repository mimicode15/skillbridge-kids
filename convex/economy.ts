import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { defaultPrices, defaultStock, fallbackTwistForRound } from "../src/lib/gameEngine";
import { defaultIce, ICE_OWNER_CASH, ICE_WALLET } from "../src/lib/gameTypes";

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
    ownerCash: ICE_OWNER_CASH,
    ownerProfit: 0,
    customerWallet: ICE_WALLET,
    customerSavings: 0,
    owned: [],
    prices: defaultPrices(),
    stock: defaultStock(),
    twist: fallbackTwistForRound(1),
    news: null,
    lastRound: null,
    history: [],
    ice: defaultIce(),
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
