import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { newsV } from "./model";

type NewsHit = { title: string; url: string; highlight: string };

function readNews(payload: unknown): NewsHit | null {
  if (!payload || typeof payload !== "object") return null;
  const results = (payload as { results?: unknown }).results;
  if (!Array.isArray(results)) return null;
  for (const result of results) {
    if (!result || typeof result !== "object") continue;
    const row = result as {
      title?: unknown;
      url?: unknown;
      highlights?: unknown;
    };
    const title = typeof row.title === "string" ? row.title.trim() : "";
    const url = typeof row.url === "string" ? row.url.trim() : "";
    const highlightSource = Array.isArray(row.highlights) ? row.highlights[0] : "";
    const highlight =
      typeof highlightSource === "string" ? highlightSource.trim().slice(0, 300) : "";
    if (title && url.startsWith("http")) {
      return { title: title.slice(0, 180), url, highlight };
    }
  }
  return null;
}

export const searchNightMarket = internalAction({
  args: {},
  returns: newsV,
  handler: async (): Promise<NewsHit | null> => {
    const key = process.env.EXA_API_KEY;
    if (!key) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch("https://api.exa.ai/search", {
        method: "POST",
        headers: {
          "x-api-key": key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query:
            "Chiang Mai Night Bazaar tourism weather festival or elephant pants Thailand news",
          type: "auto",
          numResults: 3,
          contents: { highlights: { maxCharacters: 300 } },
        }),
        signal: controller.signal,
      });
      if (!response.ok) return null;
      return readNews(await response.json());
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  },
});
