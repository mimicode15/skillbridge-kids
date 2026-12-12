"use client";

import { useAction } from "convex/react";
import { Volume2 } from "lucide-react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import { useI18n } from "./LanguageProvider";

export function AudioTipButton({ text }: { text: string; compact?: boolean }) {
  const { t, lang } = useI18n();
  const speak = useAction(api.elevenlabs.speak);
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");

  async function onClick() {
    if (state !== "idle") return;
    setState("loading");
    try {
      const result = await speak({ text, lang });
      if (!result.audio) {
        if (result.status) console.warn(`ElevenLabs TTS status ${result.status}`);
        else console.warn("ElevenLabs TTS unavailable");
        speakLocally(text, lang);
        setState("idle");
        return;
      }
      const binary = atob(result.audio);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
      const url = URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" }));
      const audio = new Audio(url);
      setState("playing");
      await new Promise<void>((resolve) => {
        audio.onended = () => {
          URL.revokeObjectURL(url);
          resolve();
        };
        audio.onerror = () => {
          URL.revokeObjectURL(url);
          console.warn("ElevenLabs audio failed to play");
          speakLocally(text, lang);
          resolve();
        };
        void audio.play().catch(() => {
          URL.revokeObjectURL(url);
          console.warn("ElevenLabs audio play was blocked");
          speakLocally(text, lang);
          resolve();
        });
      });
    } catch {
      console.warn("ElevenLabs TTS request failed");
      speakLocally(text, lang);
    } finally {
      setState("idle");
    }
  }

  const label = state === "playing" ? t.playingNow : state === "loading" ? "…" : t.listen;

  return (
    <button
      type="button"
      onClick={() => void onClick()}
      aria-label={label}
      className="press inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-[#E6DCF8] px-3 text-base font-bold"
    >
      <Volume2 className="h-5 w-5" aria-hidden />
      {label}
    </button>
  );
}

function speakLocally(text: string, lang: "en" | "th") {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang === "th" ? "th-TH" : "en-US";
  utterance.rate = 0.95;
  window.speechSynthesis.speak(utterance);
}
