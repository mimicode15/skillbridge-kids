"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { OWNER_PROFIT_GOAL, ROUNDS, formatBaht } from "@/lib/gameEngine";
import { MoneyText } from "./MoneyText";
import { useI18n } from "./LanguageProvider";

type HeaderBarProps = {
  code?: string | null;
  round?: number | null;
  profit?: number | null;
  itemsOwned?: number | null;
  saved?: number | null;
  endsAt?: number | null;
  compact?: boolean;
};

function clockLabel(ms: number): string {
  const secs = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(secs / 60);
  const seconds = secs % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function MatchClock({ endsAt }: { endsAt: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);
  const left = Math.max(0, endsAt - now);
  const urgent = left < 30_000;
  return (
    <span className={`font-display text-[24px] font-bold leading-none ${urgent ? "text-[#B42318]" : "text-[#143028]"}`}>
      {clockLabel(left)}
    </span>
  );
}

export function HeaderBar({ code, round, profit, endsAt = null }: HeaderBarProps) {
  const { lang, setLang, t } = useI18n();
  const [copied, setCopied] = useState(false);
  const goal = profit === null || profit === undefined ? "—" : `${formatBaht(profit)} / ${formatBaht(OWNER_PROFIT_GOAL)}`;

  async function copyCode() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }

  return (
    <header className="z-30 flex h-[72px] shrink-0 items-center gap-3 border-b-2 border-[#143028] bg-[#FFF6E5] px-3">
      <h1 className="font-display shrink-0 text-[28px] font-bold leading-none text-[#143028]">{t.brand}</h1>
      <div className="flex min-w-0 flex-1 items-center justify-center gap-1 overflow-x-auto">
        <span className="hard-pill flex shrink-0 items-center gap-2 px-3 py-1 text-base font-bold">
          <span>{t.roomCode}</span>
          <span className="font-display text-[22px] leading-none">{code ?? "----"}</span>
          <button
            type="button"
            onClick={() => void copyCode()}
            disabled={!code}
            aria-label={copied ? t.copied : t.copy}
            className="press inline-flex h-9 items-center gap-1 rounded-full bg-[#E6DCF8] px-3 text-base font-bold"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? t.copied : t.copy}
          </button>
        </span>
        <span className="hard-pill inline-flex shrink-0 px-3 py-1 text-base font-bold">
          {t.round} {round ?? "–"} {t.of} {ROUNDS}
        </span>
        <span className="hard-pill inline-flex items-center gap-2 px-3 py-1 text-base font-bold">
          {t.time} {endsAt ? <MatchClock endsAt={endsAt} /> : <span className="font-display text-[24px] leading-none">--:--</span>}
        </span>
        <span className="hard-pill inline-flex shrink-0 px-3 py-1 text-base font-bold">
          {t.goal} <MoneyText value={goal} className="font-display text-[24px] leading-none" />
        </span>
      </div>
      <div className="press shrink-0 overflow-hidden rounded-full bg-white" role="group" aria-label={lang === "th" ? "ภาษา" : "Language"}>
        <button
          type="button"
          aria-pressed={lang === "en"}
          onClick={() => setLang("en")}
          className={`px-4 py-2 text-lg font-bold ${lang === "en" ? "bg-[#143028] text-white" : "bg-white text-[#143028]"}`}
        >
          EN
        </button>
        <button
          type="button"
          aria-pressed={lang === "th"}
          onClick={() => setLang("th")}
          className={`px-4 py-2 text-lg font-bold ${lang === "th" ? "bg-[#143028] text-white" : "bg-white text-[#143028]"}`}
        >
          ไทย
        </button>
      </div>
    </header>
  );
}
