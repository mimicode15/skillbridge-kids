import {
  ICE_PROFIT_GOAL,
  ICE_SAVINGS_GOAL,
  MAX_SCOOP_PRICE,
  MIN_SCOOP_PRICE,
  SAVE_AMOUNT,
  type CartLevel,
  type IceOutcome,
  type Perk,
  type Reason,
} from "./gameTypes";

export function levelForRound(round: number): CartLevel {
  if (round >= 5) return 3;
  if (round >= 3) return 2;
  return 1;
}

export function weatherOf(demandMultiplier: number): "sun" | "rain" {
  return demandMultiplier < 0.9 ? "rain" : "sun";
}

/** Twist costDelta is ±15 in the live events. That is ±฿5 of ice per scoop. */
export function unitCost(costDelta: number, perk: Perk | null): number {
  const shifted = 10 + Math.round(costDelta / 3);
  const base = Math.max(5, shifted);
  return perk === "bulk_ice" ? Math.max(5, base - 4) : base;
}

export function salePrice(menu: number, perk: Perk | null): number {
  const tagged = perk === "flash_sale" ? menu - 5 : menu;
  return clampPrice(tagged);
}

export function clampPrice(price: number): number {
  const stepped = Math.round(price / 5) * 5;
  return Math.max(MIN_SCOOP_PRICE, Math.min(MAX_SCOOP_PRICE, stepped));
}

export function clampScoops(scoops: number): 5 | 10 | 15 {
  if (scoops >= 15) return 15;
  if (scoops >= 10) return 10;
  return 5;
}

export function stockingCost(scoops: number, costDelta: number, perk: Perk | null): number {
  return scoops * unitCost(costDelta, perk);
}

export function counterTotal(menu: number, offerTotal: number, scoops: number): number {
  const per = offerTotal / Math.max(1, scoops);
  return clampPrice((menu + per) / 2) * Math.max(1, scoops);
}

export type ResolvedIce = {
  ownerCash: number;
  ownerProfit: number;
  wallet: number;
  savings: number;
  happiness: number;
  cones: number;
  sold: number;
  paid: number;
  revenue: number;
  stockingCost: number;
  wasteBaht: number;
  profitDelta: number;
  outcome: IceOutcome;
  takeawayEn: string;
  takeawayTh: string;
};

type Books = {
  ownerCash: number;
  ownerProfit: number;
  wallet: number;
  savings: number;
  happiness: number;
  cones: number;
  scoops: number;
  menu: number;
  perk: Perk | null;
  costDelta: number;
  demand: number;
};

function thirstBuy(demand: number, price: number, left: number, perk: Perk | null): number {
  if (left <= 0) return 0;
  const hot = demand >= 1.3 || (perk === "sample" && demand >= 1);
  if (hot && price <= 35) return 1;
  return 0;
}

function closeBooks(
  books: Books,
  playerScoops: number,
  playerPay: number,
  outcome: IceOutcome,
  happinessDelta: number,
  saved: number,
  takeawayEn: string,
  takeawayTh: string,
): ResolvedIce {
  const price = salePrice(books.menu, books.perk);
  const costEach = unitCost(books.costDelta, books.perk);
  const cost = books.scoops * costEach;
  const afterPlayer = Math.max(0, books.scoops - playerScoops);
  const npc = thirstBuy(books.demand, price, afterPlayer, books.perk);
  const revenue = playerPay + npc * price;
  const profitDelta = revenue - cost;
  const unsold = Math.max(0, books.scoops - playerScoops - npc);
  return {
    ownerCash: books.ownerCash - cost + revenue,
    ownerProfit: books.ownerProfit + profitDelta,
    wallet: books.wallet - playerPay - saved,
    savings: books.savings + saved,
    happiness: books.happiness + happinessDelta,
    cones: books.cones + playerScoops,
    sold: playerScoops + npc,
    paid: playerPay,
    revenue,
    stockingCost: cost,
    wasteBaht: unsold * costEach,
    profitDelta,
    outcome,
    takeawayEn,
    takeawayTh,
  };
}

export function resolveBuy(books: Books): ResolvedIce {
  const price = salePrice(books.menu, books.perk);
  if (books.scoops < 1 || books.wallet < price) {
    return closeBooks(
      books,
      0,
      0,
      "walk",
      0,
      0,
      "The cone cost more than the wallet, so the scoops melted.",
      "ไอศกรีมแพงกว่าเงินในกระเป๋า สกู๊ปที่เหลือเลยละลาย",
    );
  }
  const sample = books.perk === "sample" ? 1 : 0;
  return closeBooks(
    books,
    1,
    price,
    "deal",
    1 + sample,
    0,
    `A scoop sold for ฿${price}. Unsold scoops melted, so profit is revenue minus the whole ice bill.`,
    `ขายได้สกู๊ปละ ฿${price} สกู๊ปที่เหลือละลาย กำไรคือรายได้ลบค่าน้ำแข็งทั้งหมด`,
  );
}

export function resolveSave(books: Books): ResolvedIce {
  const saved = Math.min(SAVE_AMOUNT, books.wallet);
  const smart = books.menu > 35 ? 1 : 0;
  return closeBooks(
    books,
    0,
    0,
    "walk",
    smart,
    saved,
    `No sale. ฿${saved} stayed for the robot toy, and unsold scoops melted.`,
    `ไม่มีคนซื้อ ออม ฿${saved} ไว้ซื้อของเล่น และสกู๊ปที่เหลือละลาย`,
  );
}

export function resolveOffer(
  books: Books,
  total: number,
  scoops: number,
  accepted: boolean,
): ResolvedIce {
  const want = Math.max(1, Math.min(2, Math.round(scoops)));
  const can = accepted && books.scoops >= want && books.wallet >= total && total > 0;
  if (!can) {
    return closeBooks(
      books,
      0,
      0,
      "walk",
      0,
      0,
      "No deal. The customer walked away and the unsold scoops melted.",
      "ตกลงกันไม่ได้ ลูกค้าเดินจากไป และสกู๊ปที่เหลือละลาย",
    );
  }
  return closeBooks(
    books,
    want,
    total,
    "deal",
    2,
    0,
    `You agreed on ฿${total} for ${want} scoop${want > 1 ? "s" : ""}. A fair deal still has to cover the ice.`,
    `ตกลงที่ ฿${total} สำหรับ ${want} สกู๊ป ข้อเสนอที่แฟร์ยังต้องครอบคลุมค่าน้ำแข็ง`,
  );
}

export function ownerAhead(profit: number): boolean {
  return profit >= ICE_PROFIT_GOAL;
}

export function customerAhead(savings: number): boolean {
  return savings >= ICE_SAVINGS_GOAL;
}

export function reasonLabel(reason: Reason, lang: "en" | "th"): string {
  if (reason === "regular") return lang === "th" ? "ฉันเป็นลูกค้าประจำ!" : "I'm a regular!";
  if (reason === "rain") return lang === "th" ? "ฝนใกล้จะตก!" : "It's about to rain!";
  return lang === "th" ? "นี่คือเงินค่าขนมทั้งหมด!" : "That's all my allowance!";
}
