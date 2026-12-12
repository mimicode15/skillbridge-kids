export type LlmCall = {
  key: string;
  url: string;
  model: string;
  provider: "openai" | "openrouter" | "groq" | "gemini" | "xai";
};

function cleanKey(raw: string): string {
  let key = raw.trim().replace(/^Bearer\s+/i, "");
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1).trim();
  }
  return key;
}

/** Pick an OpenAI-compatible chat endpoint from the key shape when LLM_BASE_URL is unset. */
export function resolveLlm(rawKey: string): LlmCall | null {
  const key = cleanKey(rawKey);
  if (!key) return null;

  let provider: LlmCall["provider"] = "openai";
  let url = "https://api.openai.com/v1/chat/completions";
  let model = "gpt-4o-mini";

  if (key.startsWith("sk-or-")) {
    provider = "openrouter";
    url = "https://openrouter.ai/api/v1/chat/completions";
    model = "openai/gpt-4o-mini";
  } else if (key.startsWith("gsk_")) {
    provider = "groq";
    url = "https://api.groq.com/openai/v1/chat/completions";
    model = "llama-3.1-8b-instant";
  } else if (key.startsWith("AIza")) {
    provider = "gemini";
    url = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
    model = "gemini-2.0-flash";
  } else if (key.startsWith("xai-")) {
    provider = "xai";
    url = "https://api.x.ai/v1/chat/completions";
    model = "grok-4.7";
  }

  const urlOverride = process.env.LLM_BASE_URL?.trim();
  const modelOverride = process.env.LLM_MODEL?.trim();
  if (urlOverride) url = urlOverride;
  if (modelOverride) model = modelOverride;

  return { key, url, model, provider };
}

export function redactLlmError(body: string): string {
  const withoutKeys = body
    .replace(/sk-[A-Za-z0-9_-]+/g, "[key]")
    .replace(/xai-[A-Za-z0-9_*]+/g, "[key]")
    .replace(/AIza[A-Za-z0-9_-]+/g, "[key]")
    .replace(/gsk_[A-Za-z0-9_-]+/g, "[key]");
  try {
    const parsed = JSON.parse(withoutKeys) as {
      error?: { message?: unknown; code?: unknown; type?: unknown };
      message?: unknown;
    };
    const message = parsed.error?.message ?? parsed.message;
    const code = parsed.error?.code ?? parsed.error?.type;
    const text = [code, message].filter((part) => typeof part === "string").join(" ");
    return text.replace(/\s+/g, " ").trim().slice(0, 160);
  } catch {
    return withoutKeys.replace(/\s+/g, " ").trim().slice(0, 160);
  }
}
