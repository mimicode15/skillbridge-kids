import { v } from "convex/values";
import { action } from "./_generated/server";
import { redactLlmError, resolveLlm } from "./llm";

const checkV = v.object({
  ok: v.boolean(),
  detail: v.string(),
});

function detailFor(status: number): string {
  return status >= 200 && status < 300 ? "ok" : `HTTP ${status}`;
}

export const checkSponsors = action({
  args: {},
  returns: v.object({
    exa: checkV,
    elevenlabs: checkV,
    llm: checkV,
  }),
  handler: async () => {
    const [exa, elevenlabs, llm] = await Promise.all([checkExa(), checkEleven(), checkLlm()]);
    return { exa, elevenlabs, llm };
  },
});

async function checkExa(): Promise<{ ok: boolean; detail: string }> {
  const key = process.env.EXA_API_KEY;
  if (!key) return { ok: false, detail: "missing EXA_API_KEY" };
  try {
    const response = await fetch("https://api.exa.ai/search", {
      method: "POST",
      headers: { "x-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        query: "Chiang Mai night market",
        type: "auto",
        numResults: 1,
        contents: { highlights: { maxCharacters: 80 } },
      }),
    });
    return { ok: response.ok, detail: detailFor(response.status) };
  } catch {
    return { ok: false, detail: "network error" };
  }
}

async function checkEleven(): Promise<{ ok: boolean; detail: string }> {
  const key = process.env.ELEVENLABS_API_KEY;
  const voiceId = process.env.ELEVENLABS_VOICE_ID;
  if (!key || !voiceId) return { ok: false, detail: "missing ELEVENLABS_API_KEY or ELEVENLABS_VOICE_ID" };
  try {
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: { "xi-api-key": key, "Content-Type": "application/json" },
        body: JSON.stringify({ text: "สวัสดี", model_id: "eleven_v3", language_code: "th" }),
      },
    );
    return { ok: response.ok, detail: detailFor(response.status) };
  } catch {
    return { ok: false, detail: "network error" };
  }
}

async function checkLlm(): Promise<{ ok: boolean; detail: string }> {
  const resolved = resolveLlm(process.env.LLM_API_KEY ?? "");
  if (!resolved) return { ok: false, detail: "missing LLM_API_KEY" };
  try {
    const response = await fetch(resolved.url, {
      method: "POST",
      headers: { Authorization: `Bearer ${resolved.key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: resolved.model,
        max_tokens: 16,
        messages: [{ role: "user", content: "Reply with the word ok" }],
      }),
    });
    if (response.ok) return { ok: true, detail: "ok" };
    if (response.status === 401) {
      return { ok: false, detail: `HTTP 401 ${resolved.provider}: invalid_api_key` };
    }
    const reason = redactLlmError(await response.text());
    const extra = reason ? `: ${reason}` : "";
    return { ok: false, detail: `HTTP ${response.status} ${resolved.provider}${extra}` };
  } catch {
    return { ok: false, detail: "network error" };
  }
}
