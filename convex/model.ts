import { v } from "convex/values";

export const itemIdV = v.union(
  v.literal("cotton_tee"),
  v.literal("classic_elephant_pants"),
  v.literal("tiedye_elephant_pants"),
);

export const countMapV = v.object({
  cotton_tee: v.number(),
  classic_elephant_pants: v.number(),
  tiedye_elephant_pants: v.number(),
});

export const conceptV = v.union(
  v.literal("Needs vs. Wants"),
  v.literal("Profit"),
  v.literal("Price vs. Demand"),
);

export const twistV = v.object({
  id: v.string(),
  titleEn: v.string(),
  titleTh: v.string(),
  summaryEn: v.string(),
  summaryTh: v.string(),
  demandMultiplier: v.number(),
  costDelta: v.number(),
  itemBoost: v.union(itemIdV, v.null()),
  concept: conceptV,
  ownerTipEn: v.string(),
  ownerTipTh: v.string(),
  customerTipEn: v.string(),
  customerTipTh: v.string(),
});

export const newsV = v.union(
  v.null(),
  v.object({
    title: v.string(),
    url: v.string(),
    highlight: v.string(),
  }),
);

export const missedV = v.object({
  itemId: itemIdV,
  reason: v.union(v.literal("stock"), v.literal("wallet"), v.literal("owned")),
});

export const roundResultV = v.object({
  round: v.number(),
  prices: countMapV,
  stock: countMapV,
  customerAction: v.union(v.literal("buy"), v.literal("skip")),
  bought: v.array(itemIdV),
  missed: v.array(missedV),
  saved: v.number(),
  npcSold: countMapV,
  npcDemand: countMapV,
  revenue: v.number(),
  stockingCost: v.number(),
  profitDelta: v.number(),
  ownerCash: v.number(),
  ownerProfit: v.number(),
  customerWallet: v.number(),
  customerSavings: v.number(),
  owned: v.array(itemIdV),
  concept: conceptV,
  titleEn: v.string(),
  titleTh: v.string(),
});

export const perkV = v.union(v.literal("sample"), v.literal("bulk_ice"), v.literal("flash_sale"));

export const reasonV = v.union(v.literal("regular"), v.literal("rain"), v.literal("allowance"));

export const iceV = v.object({
  scoops: v.number(),
  price: v.number(),
  perk: v.union(perkV, v.null()),
  offerPrice: v.union(v.number(), v.null()),
  offerScoops: v.union(v.number(), v.null()),
  offerReason: v.union(reasonV, v.null()),
  happiness: v.number(),
  cones: v.number(),
  eventEndsAt: v.number(),
  lastTakeawayEn: v.string(),
  lastTakeawayTh: v.string(),
  lastOutcome: v.union(v.literal("deal"), v.literal("walk"), v.null()),
  lastProfit: v.number(),
  lastWaste: v.number(),
  lastPaid: v.number(),
});

export const roomFields = {
  code: v.string(),
  status: v.union(
    v.literal("lobby"),
    v.literal("briefing"),
    v.literal("countdown"),
    v.literal("playing"),
    v.literal("finished"),
  ),
  ownerReady: v.optional(v.boolean()),
  customerReady: v.optional(v.boolean()),
  countdownStartedAt: v.optional(v.union(v.number(), v.null())),
  endsAt: v.optional(v.union(v.number(), v.null())),
  phase: v.union(v.literal("lobby"), v.literal("pricing"), v.literal("shopping"), v.literal("bargain")),
  round: v.number(),
  twistToken: v.number(),
  ownerId: v.union(v.string(), v.null()),
  customerId: v.union(v.string(), v.null()),
  ownerCash: v.number(),
  ownerProfit: v.number(),
  customerWallet: v.number(),
  customerSavings: v.number(),
  owned: v.array(itemIdV),
  prices: countMapV,
  stock: countMapV,
  twist: twistV,
  news: newsV,
  lastRound: v.union(roundResultV, v.null()),
  history: v.array(roundResultV),
  ice: v.optional(iceV),
};

export const roomReturnV = v.object({
  _id: v.id("rooms"),
  _creationTime: v.number(),
  ...roomFields,
});

export const moveErrorV = v.union(
  v.literal("not_found"),
  v.literal("not_your_role"),
  v.literal("wrong_phase"),
  v.literal("not_enough_cash"),
  v.literal("bad_code"),
  v.literal("role_taken"),
);

export const okResultV = v.object({
  ok: v.boolean(),
  error: v.union(moveErrorV, v.null()),
});
