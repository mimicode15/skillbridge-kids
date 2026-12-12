import { v } from "convex/values";
import { resolveLlm } from "./llm";
import { action } from "./_generated/server";
import {
  CUSTOMER_SAVINGS_GOAL,
  ITEM_IDS,
  OWNER_PROFIT_GOAL,
  estimateTourists,
  formatBaht,
  getItem,
  itemName,
  stockingCost,
  type ItemId,
} from "../src/lib/gameEngine";
import { countMapV, itemIdV } from "./model";

const snapshotV = v.object({
  round: v.number(),
  phase: v.union(v.literal("lobby"), v.literal("pricing"), v.literal("shopping")),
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
  const teeOwned = room.owned.includes("cotton_tee");

  const priceAsk = /price|high|แพง|ราคา|สูง/.test(q);
  const profitAsk = /profit|earn|กำไร|รายได้/.test(q);
  const stockAsk = /stock|more|สต็อก|ของ/.test(q);
  const saveAsk = /save|50|ออม|กระปุก/.test(q);
  const needAsk = /need|want|จำเป็น|อยาก/.test(q);

  if (role === "owner" && priceAsk) {
    return pair(
      `${itemName(quietest, "en")} is ${formatBaht(room.prices[quietest])}, so about ${tourists[quietest]} tourists stop.`,
      `${itemName(quietest, "th")}ราคา ${formatBaht(room.prices[quietest])} นักท่องเที่ยวจะแวะประมาณ ${tourists[quietest]} คน`,
    );
  }
  if (role === "owner" && (profitAsk || stockAsk)) {
    return pair(
      `Profit is ${formatBaht(room.ownerProfit)} of ${formatBaht(OWNER_PROFIT_GOAL)}, and tonight's stock costs ${formatBaht(cost)}.`,
      `กำไร ${formatBaht(room.ownerProfit)} จาก ${formatBaht(OWNER_PROFIT_GOAL)} คืนนี้สต็อกราคา ${formatBaht(cost)}`,
    );
  }
  if (role === "customer" && saveAsk) {
    const still = Math.max(0, CUSTOMER_SAVINGS_GOAL - room.customerSavings);
    return pair(
      `Your jar has ${formatBaht(room.customerSavings)}; you still need ${formatBaht(still)} to reach ${formatBaht(CUSTOMER_SAVINGS_GOAL)}.`,
      `กระปุกมี ${formatBaht(room.customerSavings)} ยังขาด ${formatBaht(still)} จะถึง ${formatBaht(CUSTOMER_SAVINGS_GOAL)}`,
    );
  }
  if (role === "customer" && needAsk) {
    return pair(
      teeOwned
        ? `The tee is already yours; pants are wants, so save if the jar is under ${formatBaht(CUSTOMER_SAVINGS_GOAL)}.`
        : `Buy the cotton tee first at ${formatBaht(room.prices.cotton_tee)}; the pants are wants.`,
      teeOwned
        ? `เสื้อได้แล้ว กางเกงเป็นของอยากได้ ออมถ้ากระปุกยังไม่ถึง ${formatBaht(CUSTOMER_SAVINGS_GOAL)}`
        : `ซื้อเสื้อก่อนราคา ${formatBaht(room.prices.cotton_tee)} กางเกงเป็นของอยากได้`,
    );
  }
  if (role === "owner") {
    return pair(
      `You have ${formatBaht(room.ownerCash)} cash and ${formatBaht(room.ownerProfit)} profit — open when the price feels fair.`,
      `มีเงินสด ${formatBaht(room.ownerCash)} กำไร ${formatBaht(room.ownerProfit)} เปิดร้านเมื่อราคาพอดี`,
    );
  }
  const name = getItem("cotton_tee");
  return pair(
    `Wallet ${formatBaht(room.customerWallet)}, jar ${formatBaht(room.customerSavings)}; the ${name.nameEn} costs ${formatBaht(room.prices.cotton_tee)}.`,
    `กระเป๋า ${formatBaht(room.customerWallet)} กระปุก ${formatBaht(room.customerSavings)} ${name.nameTh}ราคา ${formatBaht(room.prices.cotton_tee)}`,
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
              "You coach Grade 4 students at a Chiang Mai night market game. Reply with JSON {\"reply\":\"one short cheerful sentence in the requested language\",\"speak\":\"the same sentence in Thai\"}. Use only numbers from the snapshot. Do not invent prices, cash, or savings.",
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
