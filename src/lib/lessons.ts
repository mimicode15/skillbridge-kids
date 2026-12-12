import {
  CUSTOMER_SAVINGS_GOAL,
  ITEM_IDS,
  OWNER_PROFIT_GOAL,
  formatBaht,
  itemName,
  type ItemId,
} from "./gameEngine";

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
  const teeFirst = order[0] === "cotton_tee";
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
      ? `Profit is what is left after you pay for stock. You have ${formatBaht(match.ownerProfit)} so far, and the goal is ${formatBaht(OWNER_PROFIT_GOAL)}.`
      : `Sales brought in ${formatBaht(revenue)} and stock cost ${formatBaht(cost)}. Revenue minus cost left ${formatBaht(match.ownerProfit)} profit, toward the ${formatBaht(OWNER_PROFIT_GOAL)} goal.`;
  const profitBodyTh =
    nights.length === 0
      ? `กำไรคือเงินที่เหลือหลังจ่ายค่าสต็อก ตอนนี้มี ${formatBaht(match.ownerProfit)} เป้าหมายคือ ${formatBaht(OWNER_PROFIT_GOAL)}`
      : `ขายได้ ${formatBaht(revenue)} และจ่ายค่าสต็อก ${formatBaht(cost)} รายได้ลบต้นทุนเหลือกำไร ${formatBaht(match.ownerProfit)} จากเป้า ${formatBaht(OWNER_PROFIT_GOAL)}`;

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
    ? teeFirst
      ? `The cotton tee is a need, and you bought it before the fun pants. Elephant pants are wants, so the useful shirt came first.`
      : `You got the cotton tee, a need. The elephant pants are wants. Next time, put the tee in the bag before the fun pairs.`
    : `The cotton tee is the need. Classic and tie-dye elephant pants are wants. Buy the tee before the pants so the useful shirt is not left behind.`;
  const needsBodyTh = hasTee
    ? teeFirst
      ? `เสื้อยืดผ้าฝ้ายเป็นของจำเป็น และคุณซื้อมันก่อนกางเกงสนุก กางเกงช้างเป็นของอยากได้ ของจำเป็นมาก่อน`
      : `คุณได้เสื้อยืดผ้าฝ้ายซึ่งเป็นของจำเป็น กางเกงช้างเป็นของอยากได้ ครั้งหน้าเอาเสื้อเข้าถุงก่อนกางเกง`
    : `เสื้อยืดผ้าฝ้ายเป็นของจำเป็น กางเกงช้างทั้งสองแบบเป็นของอยากได้ ซื้อเสื้อก่อนกางเกง เพื่อไม่ให้ของจำเป็นตกหล่น`;

  const budgetBodyEn = `The jar holds ${formatBaht(match.customerSavings)} and the goal is ${formatBaht(CUSTOMER_SAVINGS_GOAL)}. Skip & Save moved ${formatBaht(savedMoves)} in, so that money could not be spent on a want.`;
  const budgetBodyTh = `กระปุกมี ${formatBaht(match.customerSavings)} เป้าหมายคือ ${formatBaht(CUSTOMER_SAVINGS_GOAL)} การข้ามแล้วออมใส่กระปุกไป ${formatBaht(savedMoves)} เงินก้อนนั้นเลยไม่ถูกใช้กับของอยากได้`;

  return [
    {
      id: "profit",
      role: "owner",
      earned: nights.length > 0,
      progress: Math.max(0, Math.min(100, (match.ownerProfit / OWNER_PROFIT_GOAL) * 100)),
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
      earned: match.customerSavings >= CUSTOMER_SAVINGS_GOAL,
      progress: Math.max(0, Math.min(100, (match.customerSavings / CUSTOMER_SAVINGS_GOAL) * 100)),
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
