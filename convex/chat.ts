import { v } from "convex/values";
import { resolveLlm } from "./llm";
import { action } from "./_generated/server";
import {
  ITEM_IDS,
  estimateTourists,
  formatBaht,
  stockingCost,
  type ItemId,
} from "../src/lib/gameEngine";
import { ICE_PROFIT_GOAL, ICE_SAVINGS_GOAL } from "../src/lib/gameTypes";
import { countMapV, itemIdV } from "./model";

const snapshotV = v.object({
  round: v.number(),
  phase: v.union(v.literal("lobby"), v.literal("pricing"), v.literal("shopping"), v.literal("bargain")),
  ownerCash: v.number(),
  ownerProfit: v.number(),
  customerWallet: v.number(),
  customerSavings: v.number(),
  prices: countMapV,
  stock: countMapV,
  owned: v.array(itemIdV),
  twistTitle: v.string(),
  demandMultiplier: v.number(),
  costDelta: v.number(),
  itemBoost: v.union(itemIdV, v.null()),
});

type Snapshot = {
  round: number;
  phase: string;
  ownerCash: number;
  ownerProfit: number;
  customerWallet: number;
  customerSavings: number;
  prices: Record<ItemId, number>;
  stock: Record<ItemId, number>;
  owned: ItemId[];
  twistTitle: string;
  demandMultiplier: number;
  costDelta: number;
  itemBoost: ItemId | null;
};

type CoachReply = { reply: string; speak: string };

function pair(reply: string, speak: string): CoachReply {
  return { reply, speak };
}

function fallbackReply(role: "owner" | "customer", question: string, room: Snapshot): CoachReply {
  const q = question.toLowerCase();
  const twist = {
    demandMultiplier: room.demandMultiplier,
    costDelta: room.costDelta,
    itemBoost: room.itemBoost,
  };
  const tourists = estimateTourists(room.prices, twist);
  const cost = stockingCost(room.stock, room.costDelta);
  const quietest = ITEM_IDS.reduce((best, id) => (tourists[id] < tourists[best] ? id : best));

  const priceAsk = /price|high|แพง|ราคา|สูง/.test(q);
  const profitAsk = /profit|earn|กำไร|รายได้/.test(q);
  const stockAsk = /stock|more|สต็อก|ของ/.test(q);
  const saveAsk = /save|50|ออม|กระปุก/.test(q);
  const needAsk = /need|want|จำเป็น|อยาก/.test(q);

  if (role === "owner" && priceAsk) {
    return pair(
      `The scoop price is ${formatBaht(room.prices.cotton_tee)}. About ${tourists[quietest]} extra kids stop when the price feels fair.`,
      `ราคาสกู๊ป ${formatBaht(room.prices.cotton_tee)} ถ้าราคาพอดีจะมีเด็กแวะเพิ่มประมาณ ${tourists[quietest]} คน`,
    );
  }
  if (role === "owner" && (profitAsk || stockAsk)) {
    return pair(
      `Profit is ${formatBaht(room.ownerProfit)} of ${formatBaht(ICE_PROFIT_GOAL)}. Scoops in the freezer cost ${formatBaht(cost)} and unsold ones melt.`,
      `กำไร ${formatBaht(room.ownerProfit)} จาก ${formatBaht(ICE_PROFIT_GOAL)} สกู๊ปในตู้ราคา ${formatBaht(cost)} ของที่ไม่ขายจะละลาย`,
    );
  }
  if (role === "customer" && saveAsk) {
    const still = Math.max(0, ICE_SAVINGS_GOAL - room.customerSavings);
    return pair(
      `Your jar has ${formatBaht(room.customerSavings)}. You still need ${formatBaht(still)} for the ฿${ICE_SAVINGS_GOAL} robot toy.`,
      `กระปุกมี ${formatBaht(room.customerSavings)} ยังขาด ${formatBaht(still)} สำหรับของเล่น ฿${ICE_SAVINGS_GOAL}`,
    );
  }
  if (role === "customer" && needAsk) {
    return pair(
      `Ice cream is a want. The robot toy needs ${formatBaht(ICE_SAVINGS_GOAL)} saved. A scoop is ${formatBaht(room.prices.cotton_tee)}.`,
      `ไอศกรีมเป็นของอยากได้ ของเล่นต้องออม ${formatBaht(ICE_SAVINGS_GOAL)} สกู๊ปละ ${formatBaht(room.prices.cotton_tee)}`,
    );
  }
  if (role === "owner") {
    return pair(
      `You have ${formatBaht(room.ownerCash)} cash and ${formatBaht(room.ownerProfit)} profit. Price the scoop so it still beats the ice cost.`,
      `มีเงินสด ${formatBaht(room.ownerCash)} กำไร ${formatBaht(room.ownerProfit)} ตั้งราคาสกู๊ปให้สูงกว่าค่าน้ำแข็ง`,
    );
  }
  return pair(
    `Wallet ${formatBaht(room.customerWallet)}, jar ${formatBaht(room.customerSavings)}. The scoop on the board is ${formatBaht(room.prices.cotton_tee)}.`,
    `กระเป๋า ${formatBaht(room.customerWallet)} กระปุก ${formatBaht(room.customerSavings)} สกู๊ปบนป้ายราคา ${formatBaht(room.prices.cotton_tee)}`,
  );
}

function readReply(payload: unknown): CoachReply | null {
  if (!payload || typeof payload !== "object") return null;
  const content = (payload as { choices?: { message?: { content?: unknown } }[] }).choices?.[0]?.message
    ?.content;
  if (typeof content !== "string") return null;
  const fenced = content.match(/```(?:json)?\s*([\s\S]*?)```/);
  try {
    const parsed = JSON.parse((fenced ? fenced[1] : content).trim()) as { reply?: unknown; speak?: unknown };
    if (typeof parsed.reply !== "string") return null;
    const reply = parsed.reply.replace(/\s+/g, " ").trim();
    const speak =
      typeof parsed.speak === "string" ? parsed.speak.replace(/\s+/g, " ").trim() : "";
    if (reply.length < 12 || reply.length > 360) return null;
    if (speak.length < 12 || speak.length > 360) return null;
    return { reply, speak };
  } catch {
    return null;
  }
}

async function askModel(
  role: "owner" | "customer",
  question: string,
  lang: "en" | "th",
  room: Snapshot,
): Promise<CoachReply | null> {
  const resolved = resolveLlm(process.env.LLM_API_KEY ?? "");
  if (!resolved) return null;
  const { key, url, model } = resolved;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You coach Grade 4 students at a Thai ice cream cart. cotton_tee price is the scoop price in baht and cotton_tee stock is scoops in the freezer. Profit goal is 80 baht. Savings goal is 60 baht for a robot toy. Ice cream is a want. Reply with JSON {\"reply\":\"at most two short cheerful sentences in the requested language\",\"speak\":\"the same tip in Thai\"}. Use only numbers from the snapshot. Do not invent prices, cash, or savings.",
          },
          {
            role: "user",
            content: JSON.stringify({ role, lang, question, room }),
          },
        ],
      }),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    return readReply(await response.json());
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export const askCoach = action({
  args: {
    role: v.union(v.literal("owner"), v.literal("customer")),
    question: v.string(),
    lang: v.union(v.literal("en"), v.literal("th")),
    roomSnapshot: snapshotV,
  },
  returns: v.object({
    reply: v.string(),
    speak: v.string(),
  }),
  handler: async (_ctx, args): Promise<CoachReply> => {
    const question = args.question.replace(/\s+/g, " ").trim().slice(0, 240);
    const fallback = fallbackReply(args.role, question, args.roomSnapshot);
    if (!question) return fallback;
    const generated = await askModel(args.role, question, args.lang, args.roomSnapshot);
    if (!generated) return fallback;
    return args.lang === "th"
      ? { reply: generated.speak, speak: generated.speak }
      : { reply: generated.reply, speak: generated.speak };
  },
});
