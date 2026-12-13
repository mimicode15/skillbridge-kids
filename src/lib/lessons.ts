import {
  ITEM_IDS,
  formatBaht,
  itemName,
  type ItemId,
} from "./gameEngine";
import { ICE_PROFIT_GOAL, ICE_SAVINGS_GOAL } from "./gameTypes";

export type LessonId = "profit" | "demand" | "needs" | "budget";

export type Lesson = {
  id: LessonId;
  role: "owner" | "customer";
  earned: boolean;
  progress: number;
  titleEn: string;
  titleTh: string;
  bodyEn: string;
  bodyTh: string;
};

type Night = {
  round: number;
  prices: Record<ItemId, number>;
  customerAction: "buy" | "skip";
  bought: ItemId[];
  missed: { itemId: ItemId; reason: "stock" | "wallet" | "owned" }[];
  saved: number;
  npcSold: Record<ItemId, number>;
  npcDemand: Record<ItemId, number>;
  revenue: number;
  stockingCost: number;
};

type Match = {
  ownerProfit: number;
  customerSavings: number;
  owned: readonly ItemId[];
  history: readonly Night[];
};

function sum(nights: readonly Night[], key: "revenue" | "stockingCost" | "saved"): number {
  return nights.reduce((total, night) => total + night[key], 0);
}

function purchaseOrder(nights: readonly Night[]): ItemId[] {
  const order: ItemId[] = [];
  for (const night of nights) {
    for (const id of night.bought) {
      if (!order.includes(id)) order.push(id);
    }
  }
  return order;
}

function demandGap(night: Night): number {
  return ITEM_IDS.reduce((total, id) => total + Math.max(0, night.npcDemand[id] - night.npcSold[id]), 0);
}

export function buildLessons(match: Match): Lesson[] {
  const nights = match.history;
  const revenue = sum(nights, "revenue");
  const cost = sum(nights, "stockingCost");
  const savedMoves = sum(nights, "saved");
  const order = purchaseOrder(nights);
  const hasTee = match.owned.includes("cotton_tee") || order.includes("cotton_tee");
  const widest = nights.reduce<Night | null>((best, night) => {
    if (!best || demandGap(night) > demandGap(best)) return night;
    return best;
  }, null);
  const walletMiss = nights.flatMap((night) =>
    night.missed.filter((miss) => miss.reason === "wallet").map((miss) => ({ night, id: miss.itemId })),
  );

  const profitBodyEn =
    nights.length === 0
      ? `Profit is what is left after you pay for ice. You have ${formatBaht(match.ownerProfit)} so far, and the goal is ${formatBaht(ICE_PROFIT_GOAL)}.`
      : `Scoops brought in ${formatBaht(revenue)} and the ice cost ${formatBaht(cost)}. Revenue minus cost left ${formatBaht(match.ownerProfit)} profit, toward ${formatBaht(ICE_PROFIT_GOAL)}.`;
  const profitBodyTh =
    nights.length === 0
      ? `กำไรคือเงินที่เหลือหลังจ่ายค่าน้ำแข็ง ตอนนี้มี ${formatBaht(match.ownerProfit)} เป้าหมายคือ ${formatBaht(ICE_PROFIT_GOAL)}`
      : `ขายได้ ${formatBaht(revenue)} และจ่ายค่าน้ำแข็ง ${formatBaht(cost)} รายได้ลบต้นทุนเหลือกำไร ${formatBaht(match.ownerProfit)} จากเป้า ${formatBaht(ICE_PROFIT_GOAL)}`;

  let demandBodyEn =
    "A lower fair price brings more shoppers. A price that is too high makes tourists and the customer walk past.";
  let demandBodyTh = "ราคาพอดีทำให้คนแวะซื้อมากขึ้น ราคาสูงไปทำให้นักท่องเที่ยวและลูกค้าเดินผ่าน";
  if (widest && demandGap(widest) > 0) {
    const hungriest = ITEM_IDS.reduce((best, id) =>
      widest.npcDemand[id] - widest.npcSold[id] > widest.npcDemand[best] - widest.npcSold[best] ? id : best,
    );
    demandBodyEn = `On night ${widest.round}, tourists wanted ${widest.npcDemand[hungriest]} ${itemName(hungriest, "en")} at ${formatBaht(widest.prices[hungriest])}, and ${widest.npcSold[hungriest]} sold. When the price is high or the rack is short, people walk away.`;
    demandBodyTh = `คืนที่ ${widest.round} นักท่องเที่ยวอยากได้${itemName(hungriest, "th")} ${widest.npcDemand[hungriest]} ชิ้นที่ราคา ${formatBaht(widest.prices[hungriest])} แต่ขายได้ ${widest.npcSold[hungriest]} ชิ้น ราคาสูงหรือของไม่พอ คนจะเดินจากไป`;
  } else if (walletMiss[0]) {
    const miss = walletMiss[0];
    demandBodyEn = `On night ${miss.night.round}, ${itemName(miss.id, "en")} cost ${formatBaht(miss.night.prices[miss.id])} and did not fit the wallet. A high price can send the customer away.`;
    demandBodyTh = `คืนที่ ${miss.night.round} ${itemName(miss.id, "th")}ราคา ${formatBaht(miss.night.prices[miss.id])} เงินในกระเป๋าไม่พอ ราคาสูงทำให้ลูกค้าเดินผ่าน`;
  }

  const needsBodyEn = hasTee
    ? `You bought ice cream, which is a want. The robot toy is the plan, so saving still comes first.`
    : `Ice cream is a want. Saving ฿60 for the robot toy is the plan. A walk-away protects that money.`;
  const needsBodyTh = hasTee
    ? `คุณซื้อไอศกรีมซึ่งเป็นของอยากได้ ของเล่นหุ่นยนต์คือแผน ดังนั้นเงินออมยังมาก่อน`
    : `ไอศกรีมเป็นของอยากได้ การออม ฿60 ซื้อของเล่นคือแผน การเดินจากไปช่วยรักษาเงินนั้น`;

  const budgetBodyEn = `The jar holds ${formatBaht(match.customerSavings)} and the robot toy costs ${formatBaht(ICE_SAVINGS_GOAL)}. Walking away saved ${formatBaht(savedMoves)} that was not spent on a want.`;
  const budgetBodyTh = `กระปุกมี ${formatBaht(match.customerSavings)} ของเล่นราคา ${formatBaht(ICE_SAVINGS_GOAL)} การเดินไปออมเก็บได้ ${formatBaht(savedMoves)} ที่ไม่ได้ใช้กับของอยากได้`;

  return [
    {
      id: "profit",
      role: "owner",
      earned: nights.length > 0,
      progress: Math.max(0, Math.min(100, (match.ownerProfit / ICE_PROFIT_GOAL) * 100)),
      titleEn: "Profit (Revenue − Cost)",
      titleTh: "กำไร (รายได้ − ต้นทุน)",
      bodyEn: profitBodyEn,
      bodyTh: profitBodyTh,
    },
    {
      id: "demand",
      role: "owner",
      earned: nights.length > 0,
      progress: nights.length > 0 ? 100 : 0,
      titleEn: "Price vs. Demand",
      titleTh: "ราคา vs ความต้องการ",
      bodyEn: demandBodyEn,
      bodyTh: demandBodyTh,
    },
    {
      id: "needs",
      role: "customer",
      earned: hasTee,
      progress: hasTee ? 100 : order.length > 0 ? 40 : 0,
      titleEn: "Needs vs. Wants",
      titleTh: "ความจำเป็น vs ความอยาก",
      bodyEn: needsBodyEn,
      bodyTh: needsBodyTh,
    },
    {
      id: "budget",
      role: "customer",
      earned: match.customerSavings >= ICE_SAVINGS_GOAL,
      progress: Math.max(0, Math.min(100, (match.customerSavings / ICE_SAVINGS_GOAL) * 100)),
      titleEn: "Budgeting & Paying Yourself First",
      titleTh: "จัดงบและจ่ายให้ตัวเองก่อน",
      bodyEn: budgetBodyEn,
      bodyTh: budgetBodyTh,
    },
  ];
}

export function narration(lessons: readonly Lesson[], lang: "en" | "th"): string {
  return lessons.map((lesson) => (lang === "th" ? lesson.bodyTh : lesson.bodyEn)).join(" ");
}
