"use client";

import { ITEM_IDS, formatBaht, type ItemId } from "@/lib/gameEngine";
import type { Doc } from "../../convex/_generated/dataModel";
import { ItemGlyph } from "./ItemGlyph";
import { useI18n } from "./LanguageProvider";

type Room = Doc<"rooms">;
export type StageMode = "wallet" | "approach" | "buying" | "skip";

const RACK: { id: ItemId; kind: "need" | "want" }[] = [
  { id: "cotton_tee", kind: "need" },
  { id: "classic_elephant_pants", kind: "want" },
  { id: "tiedye_elephant_pants", kind: "want" },
];

export function MarketStage({
  room,
  mode,
  selected,
  canPick,
  onToggle,
}: {
  room: Room;
  mode: StageMode;
  selected: readonly ItemId[];
  canPick: boolean;
  onToggle: (id: ItemId) => void;
}) {
  const { lang, t } = useI18n();
  const owned = new Set(room.owned);
  const showingResult = (mode === "buying" || mode === "skip") && room.lastRound != null;
  const night = showingResult ? room.lastRound : null;
  const prices = night ? night.prices : room.prices;
  const stock = night ? night.stock : room.stock;
  const active = mode === "buying" || mode === "skip" ? 3 : room.phase === "shopping" ? 2 : 1;
  const steps = [
    { n: 1, label: t.stepOwner, fill: "bg-[#1B5E3B] text-white" },
    { n: 2, label: t.stepShop, fill: "bg-[#E6DCF8] text-[#143028]" },
    { n: 3, label: t.stepResult, fill: "bg-[#143028] text-white" },
  ];
  const shift = mode === "buying" ? -40 : mode === "skip" ? 96 : mode === "approach" ? 0 : 72;
  const bubble = night
    ? night.customerAction === "skip"
      ? `🐷 +${formatBaht(night.saved)} ${lang === "th" ? "ออมแล้ว!" : "Saved!"}`
      : `💰 +${formatBaht(night.profitDelta)}`
    : null;

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col gap-2">
      <div className="hard-pill flex shrink-0 items-center gap-2 px-3 py-1 text-base font-bold">
        {room.news ? <span className="h-3 w-3 shrink-0 rounded-full bg-[#1B5E3B]" aria-hidden /> : null}
        <span className="shrink-0">{t.newsLive}</span>
        <p className="min-w-0 flex-1 truncate">{room.news?.title ?? (lang === "th" ? room.twist.titleTh : room.twist.titleEn)}</p>
        {room.news ? (
          <a href={room.news.url} target="_blank" rel="noopener noreferrer" className="shrink-0 underline">
            {t.source} ↗
          </a>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center justify-center gap-2">
        {steps.map((step, index) => (
          <div key={step.n} className="flex items-center gap-2">
            <span className={`rounded-full border-2 border-[#143028] px-3 py-1 text-lg font-bold ${active === step.n ? step.fill : "bg-white text-[#143028]"}`}>
              {step.n === 1 ? "①" : step.n === 2 ? "②" : "③"} {step.label}
            </span>
            {index < steps.length - 1 ? <span className="text-lg font-bold">→</span> : null}
          </div>
        ))}
      </div>
      <div className="flex min-h-0 w-full flex-1 items-center justify-center" style={{ containerType: "size" }}>
        <div className="relative aspect-square overflow-visible bg-[#E6DCF8]" style={{ width: "min(100cqw, 100cqh)" }}>
          <div className="absolute inset-[7.5%] flex flex-col overflow-visible">
            <svg viewBox="0 0 520 36" className="h-8 w-full shrink-0" aria-hidden>
              <line x1="16" y1="8" x2="504" y2="8" stroke="#143028" strokeWidth="3" />
              {[60, 150, 260, 370, 460].map((x) => (
                <circle key={x} cx={x} cy="22" r="10" fill="#1B5E3B" stroke="#143028" strokeWidth="3" />
              ))}
            </svg>
            <div className="flex h-8 w-full shrink-0 overflow-hidden border-2 border-[#143028]">
              {Array.from({ length: 16 }, (_, index) => (
                <span key={index} className={`h-full flex-1 ${index % 2 === 0 ? "bg-[#1B5E3B]" : "bg-white"}`} />
              ))}
            </div>
            <div className="relative flex min-h-0 flex-1 items-stretch justify-center gap-2 border-x-2 border-[#143028] bg-[#FFF6E5] px-2 pb-12 pt-2">
              {RACK.map((item) => {
                const picked = selected.includes(item.id);
                const have = owned.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!canPick || have}
                    onClick={() => onToggle(item.id)}
                    className={`relative z-10 flex h-full min-w-0 flex-1 flex-col items-center justify-evenly rounded-2xl bg-white px-1 py-2 shadow-[0_4px_0_#143028] ${picked ? "border-4 border-[#1B5E3B]" : "border-2 border-[#143028]"}`}
                  >
                    <ItemGlyph id={item.id} className="h-14 w-14" />
                    <span className={`mt-1 rounded-full px-2 py-0.5 text-base font-bold text-white ${item.kind === "need" ? "bg-[#1B5E3B]" : "bg-[#5C4A86]"}`}>
                      {item.kind === "need" ? t.need : t.want}
                    </span>
                    <span className="font-display mt-1 text-[28px] font-bold leading-none">{formatBaht(prices[item.id])}</span>
                    <span className="hard-pill mt-1 px-2 text-base font-bold">
                      {t.stock}: {stock[item.id]}
                    </span>
                    {picked ? <span className="mt-1 rounded-full bg-[#1B5E3B] px-2 text-base font-bold text-white">✓ {t.inCart}</span> : null}
                  </button>
                );
              })}
              <div className="pointer-events-none absolute -bottom-8 left-1/2 z-0 -translate-x-1/2">
                <OwnerBlob />
              </div>
            </div>
            <div className="relative z-10 h-10 shrink-0 border-2 border-[#143028] bg-[#C4A882]" />
            <div className="relative z-20 -mt-2 flex items-end justify-center overflow-visible">
              <div className="transition-transform duration-200" style={{ transform: `translateX(${shift}px)` }}>
                <div className="relative overflow-visible">
                  {bubble ? (
                    <div className="absolute bottom-full left-1/2 z-30 mb-2 w-[260px] -translate-x-1/2 rounded-2xl border-2 border-[#143028] bg-white px-3 py-2 text-center text-[20px] font-bold leading-snug shadow-[0_4px_0_#143028]">
                      {bubble}
                      {night ? <p className="text-base font-bold">{touristLine(night, lang)}</p> : null}
                      <span className="absolute -bottom-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-[#143028] bg-white" />
                    </div>
                  ) : null}
                  <div className={mode === "approach" || mode === "buying" ? "walk-bob" : ""}>
                    <CustomerBlob />
                  </div>
                </div>
              </div>
              <div className="mb-2 ml-3 rounded-full border-2 border-[#143028] bg-[#1B5E3B] px-3 py-1 text-lg font-bold text-white">
                🐷 {formatBaht(room.customerSavings)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function touristLine(night: NonNullable<Room["lastRound"]>, lang: "en" | "th"): string {
  const sold = ITEM_IDS.reduce((sum, id) => sum + night.npcSold[id], 0);
  const demand = ITEM_IDS.reduce((sum, id) => sum + night.npcDemand[id], 0);
  const walked = Math.max(0, demand - sold);
  if (sold === 0 && demand > 0) return lang === "th" ? "แพงไป นักท่องเที่ยวเดินผ่าน" : "Too pricey. Tourists walked.";
  if (walked > 0) return lang === "th" ? `เดินผ่าน ${walked} คน ราคาสูง` : `${walked} walked. Price was high.`;
  if (sold > 0) return lang === "th" ? `ราคาพอดี ซื้อ ${sold} ชิ้น` : `Fair price. Tourists bought ${sold}.`;
  return lang === "th" ? "คืนเงียบ ไม่มีคนแวะ" : "Quiet night. Nobody stopped.";
}

function OwnerBlob() {
  return (
    <svg viewBox="0 0 72 72" className="h-16 w-16" aria-hidden>
      <circle cx="36" cy="40" r="22" fill="#1B5E3B" stroke="#143028" strokeWidth="3" />
      <ellipse cx="16" cy="38" rx="8" ry="10" fill="#1B5E3B" stroke="#143028" strokeWidth="3" />
      <ellipse cx="56" cy="38" rx="8" ry="10" fill="#1B5E3B" stroke="#143028" strokeWidth="3" />
      <circle cx="28" cy="38" r="2" fill="#143028" />
      <circle cx="44" cy="38" r="2" fill="#143028" />
      <path d="M28 46 Q36 52 44 46" fill="none" stroke="#143028" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function CustomerBlob() {
  return (
    <svg viewBox="0 0 80 96" className="h-24 w-20" aria-hidden>
      <circle cx="40" cy="22" r="16" fill="#E6DCF8" stroke="#143028" strokeWidth="3" />
      <circle cx="34" cy="22" r="2" fill="#143028" />
      <circle cx="46" cy="22" r="2" fill="#143028" />
      <path d="M34 28 Q40 32 46 28" fill="none" stroke="#143028" strokeWidth="3" strokeLinecap="round" />
      <rect x="22" y="40" width="36" height="40" rx="16" fill="#E6DCF8" stroke="#143028" strokeWidth="3" />
    </svg>
  );
}
