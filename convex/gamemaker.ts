import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";
import { mergeGeneratedTwist, type GeneratedTwist } from "../src/lib/gameEngine";
import { resolveLlm } from "./llm";

type NewsHit = { title: string; url: string; highlight: string };

function readGenerated(payload: unknown): GeneratedTwist | null {
  if (!payload || typeof payload !== "object") return null;
  const content = (payload as { choices?: { message?: { content?: unknown } }[] }).choices?.[0]
    ?.message?.content;
  if (typeof content !== "string") return null;
  const fenced = content.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = (fenced ? fenced[1] : content).trim();
  try {
    const parsed = JSON.parse(raw) as GeneratedTwist;
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

async function requestTwist(news: NewsHit | null, round: number): Promise<GeneratedTwist | null> {
  const resolved = resolveLlm(process.env.LLM_API_KEY ?? "");
  if (!resolved) return null;
  const { key, url, model } = resolved;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You write one short sentence each for Grade 4 students at a Thai ice cream cart. Twists are a heatwave, school's out, afternoon rain, cheaper ice, or pricier ice blocks. Return only JSON. Do not invent prices or numbers. Pick twistId from the allowed list.",
          },
          {
            role: "user",
            content: JSON.stringify({
              round,
              news: news
                ? { title: news.title, highlight: news.highlight, url: news.url }
                : null,
              allowedTwists: [
                { twistId: "night_bazaar_tourist_rush", concept: "Price vs. Demand" },
                { twistId: "elephant_pants_go_viral", concept: "Price vs. Demand" },
                { twistId: "sudden_rain_tha_phae", concept: "Needs vs. Wants" },
                { twistId: "warorot_fabric_sale", concept: "Profit" },
                { twistId: "cotton_price_spike", concept: "Profit" },
              ],
              jsonShape: {
                twistId: "one allowed id",
                summaryEn: "one sentence",
                summaryTh: "one Thai sentence",
                ownerTipEn: "one sentence for the stall owner",
                ownerTipTh: "one Thai sentence",
                customerTipEn: "one sentence for the shopper",
                customerTipTh: "one Thai sentence",
                concept: "Price vs. Demand | Needs vs. Wants | Profit",
              },
            }),
          },
        ],
      }),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    return readGenerated(await response.json());
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export const generateForRound = internalAction({
  args: {
    roomId: v.id("rooms"),
    round: v.number(),
    token: v.number(),
  },
  returns: v.null(),
  handler: async (ctx, args): Promise<null> => {
    const news: NewsHit | null = await ctx.runAction(internal.exa.searchNightMarket, {});
    const generated = await requestTwist(news, args.round);
    const twist = mergeGeneratedTwist(args.round, generated);
    await ctx.runMutation(internal.game.applyTwist, {
      roomId: args.roomId,
      round: args.round,
      token: args.token,
      twist,
      news,
    });
    return null;
  },
});
