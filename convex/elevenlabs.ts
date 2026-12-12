import { v } from "convex/values";
import { action } from "./_generated/server";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function bytesToBase64(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triple = (a << 16) | (b << 8) | c;
    out += ALPHABET[(triple >> 18) & 63];
    out += ALPHABET[(triple >> 12) & 63];
    out += i + 1 < bytes.length ? ALPHABET[(triple >> 6) & 63] : "=";
    out += i + 2 < bytes.length ? ALPHABET[triple & 63] : "=";
  }
  return out;
}

const speakResult = v.object({
  audio: v.union(v.string(), v.null()),
  status: v.union(v.number(), v.null()),
});

export const speak = action({
  args: {
    text: v.string(),
    lang: v.optional(v.union(v.literal("en"), v.literal("th"))),
  },
  returns: speakResult,
  handler: async (_ctx, args) => {
    const key = process.env.ELEVENLABS_API_KEY;
    const voiceId = process.env.ELEVENLABS_VOICE_ID;
    const text = args.text.replace(/\s+/g, " ").trim().slice(0, 400);
    if (!key || !voiceId || !text) return { audio: null, status: null };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
        {
          method: "POST",
          headers: {
            "xi-api-key": key,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text,
            model_id: "eleven_v3",
            language_code: args.lang === "en" ? "en" : "th",
          }),
          signal: controller.signal,
        },
      );
      if (response.status === 429 || !response.ok) {
        console.warn(`ElevenLabs TTS status ${response.status}`);
        return { audio: null, status: response.status };
      }
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.byteLength === 0 || bytes.byteLength > 1_500_000) {
        console.warn("ElevenLabs TTS returned an empty audio file");
        return { audio: null, status: response.status };
      }
      return { audio: bytesToBase64(bytes), status: null };
    } catch {
      console.warn("ElevenLabs TTS request failed");
      return { audio: null, status: null };
    } finally {
      clearTimeout(timer);
    }
  },
});
