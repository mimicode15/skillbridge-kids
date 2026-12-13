"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { ROUNDS, formatBaht } from "@/lib/gameEngine";
import { ICE_PROFIT_GOAL } from "@/lib/gameTypes";
import { bindButtonPops, hydrateMute, isMuted, setMuted, subscribeMute } from "@/lib/soundFx";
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
    <span className={`font-display text-[24px] font-bold leading-none ${urgent ? "text-[#B42318]" : "text-[#3A3158]"}`}>
      {clockLabel(left)}
    </span>
  );
}

export function HeaderBar({ code, round, profit, endsAt = null, compact = false }: HeaderBarProps) {
  const { lang, setLang, t } = useI18n();
  const [copied, setCopied] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [muted, setMutedState] = useState(false);
  const goal = profit === null || profit === undefined ? "—" : `${formatBaht(profit)} / ${formatBaht(ICE_PROFIT_GOAL)}`;

  useEffect(() => {
    hydrateMute();
    setMutedState(isMuted());
    const unsub = subscribeMute(() => setMutedState(isMuted()));
    const unbind = bindButtonPops();
    return () => {
      unsub();
      unbind();
    };
  }, []);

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
    <header className={`z-30 flex shrink-0 items-center ${compact ? "min-h-14 gap-2 px-2 py-1" : "min-h-[76px] gap-4 px-4 py-2"}`}>
      <h1 className={`font-serif shrink-0 leading-none text-[#3A3158] ${compact ? "text-[22px]" : "text-[28px]"}`}>{t.brand}</h1>
      <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5 overflow-x-auto">
        <span className={`soft-pill flex shrink-0 items-center gap-2 font-bold ${compact ? "px-2 py-1 text-sm" : "px-4 py-2 text-base"}`}>
          <span>{t.roomCode}:</span>
          <span className={`font-display leading-none ${compact ? "text-lg" : "text-[22px]"}`}>{code ?? "----"}</span>
          <button
            type="button"
            onClick={() => void copyCode()}
            disabled={!code}
            aria-label={copied ? t.copied : t.copy}
            className="btn-chip inline-flex h-9 items-center gap-1 px-3 text-base font-bold"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? t.copied : t.copy}
          </button>
        </span>
        <span className={`soft-pill inline-flex shrink-0 font-bold ${compact ? "px-2 py-1 text-sm" : "px-4 py-2 text-base"}`}>
          {t.round} {round ?? "–"} {t.of} {ROUNDS}
        </span>
        <span className={`soft-pill inline-flex items-center gap-2 font-bold ${compact ? "px-2 py-1 text-sm" : "px-4 py-2 text-base"}`}>
          {t.time}: {endsAt ? <MatchClock endsAt={endsAt} /> : <span className={`font-display leading-none ${compact ? "text-lg" : "text-[24px]"}`}>--:--</span>}
        </span>
        <span className={`soft-pill inline-flex shrink-0 items-center gap-2 font-bold ${compact ? "px-2 py-1 text-sm" : "px-4 py-2 text-base"}`}>
          {t.goal}: <MoneyText value={goal} className={`font-display leading-none ${compact ? "text-lg" : "text-[24px]"}`} />
        </span>
      </div>
      <button
        type="button"
        className="btn-chip h-10 w-10 shrink-0 text-lg"
        aria-pressed={!muted}
        aria-label={muted ? t.soundOff : t.soundOn}
        onClick={() => setMuted(!isMuted())}
      >
        {muted ? "🔇" : "🔊"}
      </button>
      <button type="button" className={`btn-chip shrink-0 font-bold ${compact ? "px-3 py-1.5 text-base" : "px-4 py-2 text-lg"}`} onClick={() => setRulesOpen(true)}>
        {t.rules}
      </button>
      <div className="soft-pill shrink-0 overflow-hidden p-1" role="group" aria-label={lang === "th" ? "ภาษา" : "Language"}>
        <button
          type="button"
          aria-pressed={lang === "en"}
          onClick={() => setLang("en")}
          className={`rounded-full px-4 py-2 text-lg font-bold ${lang === "en" ? "bg-gradient-to-b from-[#8B78D8] to-[#725EC0] text-white" : "text-[#4C3B88]"}`}
        >
          EN
        </button>
        <button
          type="button"
          aria-pressed={lang === "th"}
          onClick={() => setLang("th")}
          className={`rounded-full px-4 py-2 text-lg font-bold ${lang === "th" ? "bg-gradient-to-b from-[#8B78D8] to-[#725EC0] text-white" : "text-[#4C3B88]"}`}
        >
          ไทย
        </button>
      </div>
      {rulesOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3A3158]/30 p-4" onClick={() => setRulesOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="rules-title"
            className="soft-card w-full max-w-lg p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="rules-title" className="font-serif text-[28px] text-[#4C3B88]">
              {t.rulesTitle}
            </h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-lg leading-[1.6]">
              <li>{t.ruleRounds}</li>
              <li>{t.ruleOwnerTurn}</li>
              <li>{t.ruleOwnerGoal}</li>
              <li>{t.ruleCustomerGoal}</li>
            </ul>
            <button type="button" className="btn-primary font-display mt-5 h-12 px-5 text-lg font-bold" onClick={() => setRulesOpen(false)}>
              {lang === "th" ? "ปิด" : "Close"}
            </button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
