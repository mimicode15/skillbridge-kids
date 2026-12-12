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
    { n: 1, label: t.stepOwner, fill: "bg-[#7C69C4] text-white" },
    { n: 2, label: t.stepShop, fill: "bg-[#0F9D7A] text-white" },
    { n: 3, label: t.stepResult, fill: "bg-[#F6C7A8] text-[#3A3158]" },
  ];
  const shift = mode === "buying" ? -40 : mode === "skip" ? 96 : mode === "approach" ? 0 : 72;
  const bubble = night
    ? night.customerAction === "skip"
      ? `🐷 +${formatBaht(night.saved)} ${lang === "th" ? "ออมแล้ว!" : "Saved!"}`
      : `💰 +${formatBaht(night.profitDelta)}`
    : null;

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col gap-3">
      <div className="soft-pill flex shrink-0 items-center gap-2 bg-white/75 px-4 py-2 text-base font-bold">
        {room.news ? <span className="h-3 w-3 shrink-0 rounded-full bg-[#0F9D7A]" aria-hidden /> : null}
        <span className="shrink-0">{t.newsLive}</span>
        <p className="min-w-0 flex-1 truncate">{room.news?.title ?? (lang === "th" ? room.twist.titleTh : room.twist.titleEn)}</p>
        {room.news ? (
          <a href={room.news.url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-[#7C69C4] underline">
            {t.source} ↗
          </a>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center justify-center gap-2">
        {steps.map((step, index) => (
          <div key={step.n} className="flex items-center gap-2">
            <span className={`rounded-full px-4 py-2 text-lg font-bold ${active === step.n ? step.fill : "bg-white/80 text-[#4C3B88]"}`}>
              {step.n === 1 ? "①" : step.n === 2 ? "②" : "③"} {step.label}
            </span>
            {index < steps.length - 1 ? <span className="text-lg text-[#7C69C4]">→</span> : null}
          </div>
        ))}
      </div>
      <p className="shrink-0 text-center text-lg font-bold">
        {active === 3 ? t.promptResult : active === 2 ? t.promptShop : t.promptOwner}
      </p>
      <div className="flex min-h-0 w-full flex-1 items-center justify-center" style={{ containerType: "size" }}>
        <div
          className="relative aspect-square overflow-visible rounded-3xl shadow-[0_8px_30px_rgba(95,75,139,0.12)]"
          style={{ width: "min(100cqw, 100cqh)", background: "linear-gradient(160deg, #EAE3FB 0%, #F6F1FE 48%, #FDF5E8 100%)" }}
        >
          <div className="pointer-events-none absolute left-[12%] top-[8%] text-lg text-[#C4B5FD]" aria-hidden>✦</div>
          <div className="pointer-events-none absolute right-[16%] top-[14%] text-base text-[#F6C7A8]" aria-hidden>✦</div>
          <div className="pointer-events-none absolute right-[28%] top-[7%] text-lg text-[#DDD0FA]" aria-hidden>✦</div>
          <div className="absolute inset-[6%] flex flex-col overflow-visible">
            <svg viewBox="0 0 520 70" className="h-14 w-full shrink-0" aria-hidden>
              <path d="M16 18 Q260 2 504 18" fill="none" stroke="#C4B5FD" strokeWidth="2" />
              {[70, 170, 270, 370, 460].map((x) => (
                <g key={x}>
                  <circle cx={x} cy="42" r="18" fill="#FBBF24" opacity="0.35" />
                  <circle cx={x} cy="42" r="9" fill="#FBBF24" />
                  <circle cx={x} cy="39" r="3" fill="#FFF6D8" />
                </g>
              ))}
            </svg>
            <div className="relative h-9 shrink-0">
              <div className="absolute inset-x-3 top-0 h-5 rounded-t-2xl bg-[#D9C8F5]" />
              <div className="absolute inset-x-3 top-3 flex">
                {Array.from({ length: 12 }, (_, index) => (
                  <span key={index} className={`h-6 flex-1 rounded-b-full ${index % 2 === 0 ? "bg-[#E7D9FB]" : "bg-[#FFF8F1]"}`} />
                ))}
              </div>
            </div>
            <div className="relative flex min-h-0 flex-1 gap-2 px-3 pb-10 pt-2">
              <div className="w-3 shrink-0 rounded-full bg-[#E7C59A] shadow-[0_8px_16px_rgba(180,130,70,0.18)]" />
              <div className="relative flex min-h-0 flex-1 items-stretch justify-center gap-2">
                {RACK.map((item) => {
                  const picked = selected.includes(item.id);
                  const have = owned.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!canPick || have}
                      onClick={() => onToggle(item.id)}
                      className={`relative z-10 flex h-full min-w-0 flex-1 flex-col items-center justify-evenly rounded-2xl bg-white/95 px-1 py-2 shadow-[0_8px_24px_rgba(95,75,139,0.12)] transition-transform duration-150 hover:scale-105 ${picked ? "ring-4 ring-[#7C69C4]" : ""}`}
                    >
                      <ItemGlyph id={item.id} className="h-14 w-14" />
                      <span className="mt-1 inline-flex items-center gap-1 text-base font-bold">
                        <span className={`h-3 w-3 rounded-full ${item.kind === "need" ? "bg-[#0F9D7A]" : "bg-[#7C69C4]"}`} />
                        {item.kind === "need" ? t.need : t.want}
                      </span>
                      <span className="font-display mt-1 text-[28px] font-bold leading-none">{formatBaht(prices[item.id])}</span>
                      <span className="mt-1 rounded-full bg-[#F4F0FE] px-2 text-base font-bold text-[#4C3B88]">
                        {t.stock}: {stock[item.id]}
                      </span>
                      {picked ? <span className="mt-1 rounded-full bg-[#7C69C4] px-2 text-base font-bold text-white">✓ {t.inCart}</span> : null}
                    </button>
                  );
                })}
                <div className="pointer-events-none absolute -bottom-6 left-1/2 z-0 -translate-x-1/2">
                  <OwnerBlob />
                </div>
              </div>
              <div className="w-3 shrink-0 rounded-full bg-[#E7C59A] shadow-[0_8px_16px_rgba(180,130,70,0.18)]" />
            </div>
            <div className="relative z-10 -mt-3 h-12 shrink-0 rounded-[20px] bg-[#E8C99B] shadow-[0_10px_18px_rgba(180,130,70,0.2)]" />
            <div className="relative z-20 -mt-1 flex items-end justify-center overflow-visible">
              <div className="transition-transform duration-200" style={{ transform: `translateX(${shift}px)` }}>
                <div className="relative overflow-visible">
                  {bubble ? (
                    <div className="absolute bottom-full left-1/2 z-30 mb-2 w-[260px] -translate-x-1/2 rounded-2xl border border-[#E2D9FA] bg-white/95 px-3 py-2 text-center text-[20px] font-bold leading-snug shadow-[0_8px_24px_rgba(95,75,139,0.12)]">
                      {bubble}
                      {night ? <p className="text-base font-bold">{touristLine(night, lang)}</p> : null}
                      <span className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b border-r border-[#E2D9FA] bg-white" />
                    </div>
                  ) : null}
                  <div className={mode === "approach" || mode === "buying" ? "walk-bob" : ""}>
                    <CustomerBlob />
                  </div>
                </div>
              </div>
              <div className="mb-2 ml-3 rounded-full bg-[#ECFBF4] px-4 py-1 text-lg font-bold text-[#0F6E56] shadow-[0_0_18px_rgba(15,157,122,0.35)]">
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
      <circle cx="36" cy="40" r="22" fill="#C4B5FD" />
      <ellipse cx="16" cy="38" rx="8" ry="10" fill="#DDD0FA" />
      <ellipse cx="56" cy="38" rx="8" ry="10" fill="#DDD0FA" />
      <circle cx="28" cy="38" r="2" fill="#4C3B88" />
      <circle cx="44" cy="38" r="2" fill="#4C3B88" />
      <path d="M28 46 Q36 52 44 46" fill="none" stroke="#4C3B88" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function CustomerBlob() {
  return (
    <svg viewBox="0 0 80 96" className="h-24 w-20" aria-hidden>
      <circle cx="40" cy="22" r="16" fill="#FFE4D4" />
      <circle cx="34" cy="22" r="2" fill="#4C3B88" />
      <circle cx="46" cy="22" r="2" fill="#4C3B88" />
      <path d="M34 28 Q40 32 46 28" fill="none" stroke="#4C3B88" strokeWidth="2" strokeLinecap="round" />
      <rect x="22" y="40" width="36" height="40" rx="16" fill="#F6C7A8" />
    </svg>
  );
}
