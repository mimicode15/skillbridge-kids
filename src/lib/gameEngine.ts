/**
 * SkillBridge AI — deterministic night-market math.
 * Every baht, stock count, tourist crowd, profit, wallet, and win check
 * lives here. Language models may write tips. They never touch these numbers.
 */

export const ROUNDS = 5;
export const OWNER_START_CASH = 600;
export const OWNER_PROFIT_GOAL = 300;
export const CUSTOMER_START_WALLET = 400;
export const CUSTOMER_SAVINGS_GOAL = 50;
export const SKIP_SAVE_AMOUNT = 50;
export const MAX_STOCK = 8;
export const MIN_UNIT_COST = 5;

/** At the cheapest legal price, this fraction of base demand shows up. */
const WILLINGNESS_AT_MIN = 0.8;
/** How fast the crowd thins as the price moves from min to max. */
const WILLINGNESS_DROP = 0.75;
/** Extra crowd for the item a twist features. */
const FEATURED_BOOST = 1.8;

export const ITEM_IDS = [
  "cotton_tee",
  "classic_elephant_pants",
  "tiedye_elephant_pants",
] as const;

export type ItemId = (typeof ITEM_IDS)[number];
export type ItemKind = "need" | "want";
export type Concept = "Needs vs. Wants" | "Profit" | "Price vs. Demand";
export type CustomerAction = "buy" | "skip";
export type MissReason = "stock" | "wallet" | "owned";

export type CountMap = Record<ItemId, number>;

export type ItemDef = {
  id: ItemId;
  nameEn: string;
  nameTh: string;
  kind: ItemKind;
  unitCost: number;
  defaultPrice: number;
  minPrice: number;
  maxPrice: number;
  baseNpcDemand: number;
};

export const ITEMS: readonly ItemDef[] = [
  {
    id: "cotton_tee",
    nameEn: "Cotton Tee",
    nameTh: "เสื้อยืดผ้าฝ้าย",
    kind: "need",
    unitCost: 40,
    defaultPrice: 80,
    minPrice: 50,
    maxPrice: 120,
    baseNpcDemand: 3,
  },
  {
    id: "classic_elephant_pants",
    nameEn: "Classic Elephant Pants",
    nameTh: "กางเกงช้างลายคลาสสิก",
    kind: "want",
    unitCost: 55,
    defaultPrice: 100,
    minPrice: 70,
    maxPrice: 160,
    baseNpcDemand: 4,
  },
  {
    id: "tiedye_elephant_pants",
    nameEn: "Tie-Dye Elephant Pants",
    nameTh: "กางเกงช้างมัดย้อม",
    kind: "want",
    unitCost: 75,
    defaultPrice: 140,
    minPrice: 90,
    maxPrice: 220,
    baseNpcDemand: 2,
  },
];

export type Twist = {
  id: string;
  titleEn: string;
  titleTh: string;
  summaryEn: string;
  summaryTh: string;
  demandMultiplier: number;
  costDelta: number;
  itemBoost: ItemId | null;
  concept: Concept;
  ownerTipEn: string;
  ownerTipTh: string;
  customerTipEn: string;
  customerTipTh: string;
};

export const TWISTS: readonly Twist[] = [
  {
    id: "night_bazaar_tourist_rush",
    titleEn: "Night Bazaar Tourist Rush",
    titleTh: "นักท่องเที่ยวทะลักไนท์บาซาร์",
    summaryEn:
      "Tourists are pouring into the Night Bazaar, and classic elephant pants are the souvenir they want.",
    summaryTh:
      "นักท่องเที่ยวแห่มาไนท์บาซาร์ และกางเกงช้างลายคลาสสิกคือของฝากที่พวกเขาตามหา",
    demandMultiplier: 1.5,
    costDelta: 0,
    itemBoost: "classic_elephant_pants",
    concept: "Price vs. Demand",
    ownerTipEn:
      "Classic pants are popular tonight — stock more, but if the price is too high the crowd will walk past.",
    ownerTipTh:
      "กางเกงคลาสสิกขายดีคืนนี้ — เตรียมของเพิ่ม แต่ถ้าราคาสูงไปคนจะเดินผ่าน",
    customerTipEn:
      "Classic pants may cost more tonight. They are a want, so check your wallet before you buy.",
    customerTipTh:
      "กางเกงคลาสสิกอาจแพงขึ้นคืนนี้ เป็นของอยากได้ ตรวจกระเป๋าก่อนซื้อ",
  },
  {
    id: "elephant_pants_go_viral",
    titleEn: "Elephant Pants Go Viral",
    titleTh: "กางเกงช้างกำลังเป็นกระแส",
    summaryEn:
      "Tie-dye elephant pants are all over photos tonight, so more shoppers are looking for them.",
    summaryTh:
      "กางเกงช้างมัดย้อมโผล่ในรูปทั่วคืนนี้ เลยมีคนมาหาซื้อมากขึ้น",
    demandMultiplier: 1.4,
    costDelta: 0,
    itemBoost: "tiedye_elephant_pants",
    concept: "Price vs. Demand",
    ownerTipEn:
      "Tie-dye pants are the popular pair. A fair price can sell more than a sky-high one.",
    ownerTipTh:
      "กางเกงมัดย้อมกำลังดัง ราคาพอดีขายได้มากกว่าตั้งราคาสูงลิ่ว",
    customerTipEn:
      "Tie-dye pants are a want. Buy them only if you can still cover needs and savings.",
    customerTipTh:
      "กางเกงมัดย้อมเป็นของอยากได้ ซื้อเมื่อยังเหลือเงินสำหรับของจำเป็นและเงินออม",
  },
  {
    id: "sudden_rain_tha_phae",
    titleEn: "Sudden Rain at Tha Phae Gate",
    titleTh: "ฝนตกกะทันหันที่ประตูท่าแพ",
    summaryEn:
      "Rain at Tha Phae Gate sends shoppers under cover. Fewer people browse, but a cotton tee is still the useful buy.",
    summaryTh:
      "ฝนที่ประตูท่าแพทำให้คนเข้าร้านน้อยลง แต่เสื้อยืดผ้าฝ้ายยังเป็นของมีประโยชน์",
    demandMultiplier: 0.6,
    costDelta: 0,
    itemBoost: "cotton_tee",
    concept: "Needs vs. Wants",
    ownerTipEn:
      "Fewer shoppers tonight. Stock less, and keep the cotton tee ready — it is the need people still buy.",
    ownerTipTh:
      "ลูกค้าน้อยลงคืนนี้ เตรียมของให้น้อยลง และเก็บเสื้อยืดไว้ เพราะเป็นของจำเป็นที่คนยังซื้อ",
    customerTipEn:
      "A cotton tee is a need. Wants can wait while you protect your savings.",
    customerTipTh: "เสื้อยืดเป็นของจำเป็น ของอยากได้รอได้ เพื่อรักษาเงินออม",
  },
  {
    id: "warorot_fabric_sale",
    titleEn: "Warorot Market Fabric Sale",
    titleTh: "ตลาดวโรรสลดราคาผ้า",
    summaryEn:
      "Fabric is cheaper at Warorot Market today, so each piece costs the stall less to make.",
    summaryTh: "ผ้าที่ตลาดวโรรสถูกลงวันนี้ ร้านเลยจ่ายต้นทุนต่อชิ้นน้อยลง",
    demandMultiplier: 1,
    costDelta: -15,
    itemBoost: null,
    concept: "Profit",
    ownerTipEn:
      "Your costs dropped. You can price a little lower and still keep a healthy profit.",
    ownerTipTh: "ต้นทุนลดลง ตั้งราคาต่ำลงนิดได้ และยังมีกำไรดี",
    customerTipEn:
      "Prices may fall tonight. Compare the tag with your plan before you buy a want.",
    customerTipTh: "ราคาอาจถูกลงคืนนี้ เทียบป้ายกับแผนของคุณก่อนซื้อของอยากได้",
  },
  {
    id: "cotton_price_spike",
    titleEn: "Cotton Fabric Price Spike",
    titleTh: "ราคาผ้าฝ้ายพุ่ง",
    summaryEn:
      "Cotton fabric costs more tonight, so tees are more expensive for the stall to make.",
    summaryTh: "ผ้าฝ้ายแพงขึ้นคืนนี้ เสื้อยืดเลยมีต้นทุนสูงขึ้นสำหรับร้าน",
    demandMultiplier: 1,
    costDelta: 15,
    itemBoost: null,
    concept: "Profit",
    ownerTipEn:
      "Tee costs went up. Check that your price still leaves profit after the higher cost.",
    ownerTipTh: "ต้นทุนเสื้อสูงขึ้น ตรวจว่าราคาขายยังเหลือกำไรหลังหักต้นทุน",
    customerTipEn:
      "Needs can get pricier. Buy the tee if you need it, and skip a want to protect savings.",
    customerTipTh:
      "ของจำเป็นอาจแพงขึ้น ซื้อเสื้อถ้ายังต้องการ และข้ามของอยากได้เพื่อรักษาเงินออม",
  },
];

export type TwistMath = {
  demandMultiplier: number;
  costDelta: number;
  itemBoost: ItemId | null;
};

export type GeneratedTwist = {
  twistId?: string;
  summaryEn?: string;
  summaryTh?: string;
  ownerTipEn?: string;
  ownerTipTh?: string;
  customerTipEn?: string;
  customerTipTh?: string;
  concept?: string;
};

export type MissedItem = {
  itemId: ItemId;
  reason: MissReason;
};

export type ResolvedRound = {
  prices: CountMap;
  stock: CountMap;
  unitCost: CountMap;
  customerAction: CustomerAction;
  bought: ItemId[];
  missed: MissedItem[];
  saved: number;
  npcSold: CountMap;
  npcDemand: CountMap;
  revenue: number;
  stockingCost: number;
  profitDelta: number;
  ownerCash: number;
  ownerProfit: number;
  customerWallet: number;
  customerSavings: number;
  owned: ItemId[];
};

export type ResolveInput = {
  ownerCash: number;
  ownerProfit: number;
  customerWallet: number;
  customerSavings: number;
  owned: readonly ItemId[];
  prices: CountMap;
  stock: CountMap;
  customerAction: CustomerAction;
  selected: readonly ItemId[];
  twist: TwistMath;
};

const ITEM_BY_ID: Record<ItemId, ItemDef> = {
  cotton_tee: ITEMS[0],
  classic_elephant_pants: ITEMS[1],
  tiedye_elephant_pants: ITEMS[2],
};

export function getItem(id: ItemId): ItemDef {
  return ITEM_BY_ID[id];
}

export function itemName(id: ItemId, lang: "en" | "th"): string {
  const item = getItem(id);
  return lang === "th" ? item.nameTh : item.nameEn;
}

export function mapItems<T>(fn: (id: ItemId) => T): Record<ItemId, T> {
  return {
    cotton_tee: fn("cotton_tee"),
    classic_elephant_pants: fn("classic_elephant_pants"),
    tiedye_elephant_pants: fn("tiedye_elephant_pants"),
  };
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function clampPrice(id: ItemId, price: number): number {
  const item = getItem(id);
  return clamp(Math.round(price), item.minPrice, item.maxPrice);
}

export function clampStock(stock: number): number {
  return clamp(Math.round(stock), 0, MAX_STOCK);
}

export function defaultPrices(): CountMap {
  return mapItems((id) => getItem(id).defaultPrice);
}

/** A calm first stock. The live crowd estimate tells the owner if tonight needs more. */
export function defaultStock(): CountMap {
  return {
    cotton_tee: 1,
    classic_elephant_pants: 2,
    tiedye_elephant_pants: 1,
  };
}

export function fallbackTwistForRound(round: number): Twist {
  const index = ((Math.round(round) - 1) % TWISTS.length + TWISTS.length) % TWISTS.length;
  return TWISTS[index];
}

function cleanSentence(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const sentence = value.replace(/\s+/g, " ").trim();
  if (sentence.length < 8 || sentence.length > 220) return null;
  return sentence;
}

/** Keeps catalog numbers. A model may only replace the sentences, and only with a known twist id. */
export function mergeGeneratedTwist(round: number, generated: GeneratedTwist | null): Twist {
  const fallback = fallbackTwistForRound(round);
  if (!generated) return fallback;
  const picked = TWISTS.find((twist) => twist.id === generated.twistId) ?? fallback;
  return {
    ...picked,
    summaryEn: cleanSentence(generated.summaryEn) ?? picked.summaryEn,
    summaryTh: cleanSentence(generated.summaryTh) ?? picked.summaryTh,
    ownerTipEn: cleanSentence(generated.ownerTipEn) ?? picked.ownerTipEn,
    ownerTipTh: cleanSentence(generated.ownerTipTh) ?? picked.ownerTipTh,
    customerTipEn: cleanSentence(generated.customerTipEn) ?? picked.customerTipEn,
    customerTipTh: cleanSentence(generated.customerTipTh) ?? picked.customerTipTh,
  };
}

export function priceWillingness(price: number, min: number, max: number): number {
  const span = max - min;
  const t = span <= 0 ? 0 : clamp((price - min) / span, 0, 1);
  return WILLINGNESS_AT_MIN - t * WILLINGNESS_DROP;
}

export function npcDemand(id: ItemId, price: number, twist: TwistMath): number {
  const item = getItem(id);
  const boost = twist.itemBoost === id ? FEATURED_BOOST : 1;
  const raw =
    item.baseNpcDemand *
    twist.demandMultiplier *
    boost *
    priceWillingness(price, item.minPrice, item.maxPrice);
  return Math.max(0, Math.round(raw));
}

export function effectiveUnitCost(id: ItemId, costDelta: number): number {
  return Math.max(MIN_UNIT_COST, getItem(id).unitCost + costDelta);
}

export function stockingCost(stock: CountMap, costDelta: number): number {
  return ITEM_IDS.reduce(
    (sum, id) => sum + clampStock(stock[id]) * effectiveUnitCost(id, costDelta),
    0,
  );
}

export function normalizeOwnerMove(
  prices: CountMap,
  stock: CountMap,
): { prices: CountMap; stock: CountMap } {
  return {
    prices: mapItems((id) => clampPrice(id, prices[id])),
    stock: mapItems((id) => clampStock(stock[id])),
  };
}

export function ownerMoveFitsCash(
  cash: number,
  prices: CountMap,
  stock: CountMap,
  costDelta: number,
): { ok: true; prices: CountMap; stock: CountMap; cost: number } | { ok: false; prices: CountMap; stock: CountMap; cost: number } {
  const normalized = normalizeOwnerMove(prices, stock);
  const cost = stockingCost(normalized.stock, costDelta);
  if (cost > cash) {
    return { ok: false, ...normalized, cost };
  }
  return { ok: true, ...normalized, cost };
}

export function estimateTourists(prices: CountMap, twist: TwistMath): CountMap {
  const normalized = normalizeOwnerMove(prices, mapItems(() => 0)).prices;
  return mapItems((id) => npcDemand(id, normalized[id], twist));
}

function addOwned(owned: readonly ItemId[], id: ItemId): ItemId[] {
  return ITEM_IDS.filter((itemId) => owned.includes(itemId) || itemId === id);
}

export function resolveRound(input: ResolveInput): ResolvedRound {
  const normalized = normalizeOwnerMove(input.prices, input.stock);
  const prices = normalized.prices;
  const stock = normalized.stock;
  const unitCost = mapItems((id) => effectiveUnitCost(id, input.twist.costDelta));
  const cost = stockingCost(stock, input.twist.costDelta);

  let wallet = input.customerWallet;
  let savings = input.customerSavings;
  let owned = ITEM_IDS.filter((id) => input.owned.includes(id));
  const remaining = { ...stock };
  const bought: ItemId[] = [];
  const missed: MissedItem[] = [];
  let saved = 0;

  if (input.customerAction === "skip") {
    saved = Math.min(SKIP_SAVE_AMOUNT, Math.max(0, wallet));
    wallet -= saved;
    savings += saved;
  } else {
    const selected = new Set(input.selected);
    for (const id of ITEM_IDS) {
      if (!selected.has(id)) continue;
      if (owned.includes(id)) {
        missed.push({ itemId: id, reason: "owned" });
        continue;
      }
      if (remaining[id] < 1) {
        missed.push({ itemId: id, reason: "stock" });
        continue;
      }
      if (wallet < prices[id]) {
        missed.push({ itemId: id, reason: "wallet" });
        continue;
      }
      wallet -= prices[id];
      remaining[id] -= 1;
      bought.push(id);
      owned = addOwned(owned, id);
    }
  }

  const demand = mapItems((id) => npcDemand(id, prices[id], input.twist));
  const npcSold = mapItems((id) => Math.min(remaining[id], demand[id]));

  let revenue = 0;
  for (const id of ITEM_IDS) {
    const customerUnits = bought.includes(id) ? 1 : 0;
    revenue += (npcSold[id] + customerUnits) * prices[id];
  }

  const profitDelta = revenue - cost;
  return {
    prices,
    stock,
    unitCost,
    customerAction: input.customerAction,
    bought,
    missed,
    saved,
    npcSold,
    npcDemand: demand,
    revenue,
    stockingCost: cost,
    profitDelta,
    ownerCash: input.ownerCash - cost + revenue,
    ownerProfit: input.ownerProfit + profitDelta,
    customerWallet: wallet,
    customerSavings: savings,
    owned,
  };
}

export function ownerWins(profit: number): boolean {
  return profit >= OWNER_PROFIT_GOAL;
}

export function customerWins(owned: readonly ItemId[], savings: number): boolean {
  return ITEM_IDS.every((id) => owned.includes(id)) && savings >= CUSTOMER_SAVINGS_GOAL;
}

export function formatBaht(amount: number): string {
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? "-" : "";
  return `${sign}฿${Math.abs(rounded)}`;
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

/** Run with: node --experimental-strip-types src/lib/gameEngine.ts */
export function selfCheck(): void {
  const neutral: TwistMath = { demandMultiplier: 1, costDelta: 0, itemBoost: null };
  assert(npcDemand("cotton_tee", 80, neutral) === 1, "cotton fair demand");
  assert(npcDemand("classic_elephant_pants", 100, neutral) === 2, "classic fair demand");
  assert(npcDemand("tiedye_elephant_pants", 140, neutral) === 1, "tiedye fair demand");
  assert(npcDemand("cotton_tee", 50, neutral) === 2, "cotton cheap demand");
  assert(npcDemand("cotton_tee", 120, neutral) === 0, "cotton max demand");
  assert(
    npcDemand("classic_elephant_pants", 100, {
      demandMultiplier: 1.5,
      costDelta: 0,
      itemBoost: "classic_elephant_pants",
    }) === 6,
    "tourist rush classic demand",
  );
  assert(effectiveUnitCost("cotton_tee", -15) === 25, "sale cost");
  assert(effectiveUnitCost("cotton_tee", 15) === 55, "spike cost");
  assert(fallbackTwistForRound(1).id === "night_bazaar_tourist_rush", "round 1 twist");
  assert(fallbackTwistForRound(5).id === "cotton_price_spike", "round 5 twist");

  const over = ownerMoveFitsCash(OWNER_START_CASH, defaultPrices(), mapItems(() => 8), 0);
  assert(over.ok === false, "overstock should not fit in ฿600");

  const round = resolveRound({
    ownerCash: OWNER_START_CASH,
    ownerProfit: 0,
    customerWallet: CUSTOMER_START_WALLET,
    customerSavings: 0,
    owned: [],
    prices: defaultPrices(),
    stock: defaultStock(),
    customerAction: "buy",
    selected: ["cotton_tee"],
    twist: neutral,
  });
  assert(round.profitDelta === 195, `profit ${round.profitDelta}`);
  assert(round.ownerCash === 795, `cash ${round.ownerCash}`);
  assert(round.customerWallet === 320, `wallet ${round.customerWallet}`);
  assert(round.npcSold.cotton_tee === 0 && round.npcSold.classic_elephant_pants === 2, "npc split");
  assert(round.bought.length === 1 && round.owned[0] === "cotton_tee", "customer bought tee");

  let state = {
    ownerCash: OWNER_START_CASH,
    ownerProfit: 0,
    customerWallet: CUSTOMER_START_WALLET,
    customerSavings: 0,
    owned: [] as ItemId[],
  };
  const plan: { action: CustomerAction; selected: ItemId[] }[] = [
    { action: "buy", selected: ["cotton_tee"] },
    { action: "buy", selected: ["classic_elephant_pants"] },
    { action: "buy", selected: ["tiedye_elephant_pants"] },
    { action: "skip", selected: [] },
    { action: "skip", selected: [] },
  ];
  for (const step of plan) {
    const next = resolveRound({
      ...state,
      prices: defaultPrices(),
      stock: defaultStock(),
      customerAction: step.action,
      selected: step.selected,
      twist: neutral,
    });
    state = {
      ownerCash: next.ownerCash,
      ownerProfit: next.ownerProfit,
      customerWallet: next.customerWallet,
      customerSavings: next.customerSavings,
      owned: next.owned,
    };
  }
  assert(ownerWins(state.ownerProfit), `owner should win with ${state.ownerProfit}`);
  assert(customerWins(state.owned, state.customerSavings), "customer should win the fair plan");
  assert(state.customerSavings === 80, `savings ${state.customerSavings}`);

  const merged = mergeGeneratedTwist(3, {
    twistId: "warorot_fabric_sale",
    summaryEn: "Fabric is on sale at Warorot, so costs are lower tonight.",
    ownerTipEn: "nope",
    concept: "Needs vs. Wants",
  });
  assert(merged.id === "warorot_fabric_sale", "llm can pick a catalog twist");
  assert(merged.costDelta === -15, "llm cannot change the cost number");
  assert(merged.concept === "Profit", "concept stays with the catalog twist");
  assert(merged.ownerTipEn === TWISTS[3].ownerTipEn, "bad tip falls back");
}

