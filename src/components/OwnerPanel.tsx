"use client";

import { useMutation } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../../convex/_generated/api";
import { ITEM_IDS, OWNER_PROFIT_GOAL, formatBaht, stockingCost, type CountMap } from "@/lib/gameEngine";
import type { Doc } from "../../convex/_generated/dataModel";
import { CoachChat } from "./CoachChat";
import { MoneyText } from "./MoneyText";
import { useI18n } from "./LanguageProvider";

type Room = Doc<"rooms">;

const PRICE_PLANS = {
  bargain: { cotton_tee: 60, classic_elephant_pants: 80, tiedye_elephant_pants: 100 },
  fair: { cotton_tee: 80, classic_elephant_pants: 110, tiedye_elephant_pants: 140 },
  trap: { cotton_tee: 120, classic_elephant_pants: 160, tiedye_elephant_pants: 200 },
} as const satisfies Record<string, CountMap>;

const STOCK_PLANS = {
  small: { cotton_tee: 1, classic_elephant_pants: 1, tiedye_elephant_pants: 1 },
  medium: { cotton_tee: 2, classic_elephant_pants: 2, tiedye_elephant_pants: 2 },
  big: { cotton_tee: 3, classic_elephant_pants: 3, tiedye_elephant_pants: 3 },
} as const satisfies Record<string, CountMap>;

function sameMap(a: CountMap, b: CountMap): boolean {
  return ITEM_IDS.every((id) => a[id] === b[id]);
}

export function OwnerPanel({
  room,
  isOwner,
  playerId,
}: {
  room: Room;
  isOwner: boolean;
  playerId: string;
}) {
  const { lang, t } = useI18n();
  const updateDraft = useMutation(api.game.updateOwnerDraft);
  const submit = useMutation(api.game.submitOwnerMove);
  const canEdit = isOwner && room.status === "playing" && room.phase === "pricing";
  const syncKey = `${room.round}:${room.phase}:${room.status}`;
  const [prices, setPrices] = useState(room.prices);
  const [stock, setStock] = useState(room.stock);
  const [seenKey, setSeenKey] = useState(syncKey);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<number | null>(null);
  const waiting = !isOwner;

  if (seenKey !== syncKey) {
    setSeenKey(syncKey);
    setPrices(room.prices);
    setStock(room.stock);
  }

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const shownPrices = canEdit ? prices : room.prices;
  const shownStock = canEdit ? stock : room.stock;
  const cost = stockingCost(shownStock, room.twist.costDelta);
  const overBudget = cost > room.ownerCash;
  const goalWidth = Math.max(0, Math.min(100, (room.ownerProfit / OWNER_PROFIT_GOAL) * 100));
  const strategy = (Object.keys(PRICE_PLANS) as (keyof typeof PRICE_PLANS)[]).find((id) => sameMap(PRICE_PLANS[id], shownPrices));
  const batch = (Object.keys(STOCK_PLANS) as (keyof typeof STOCK_PLANS)[]).find((id) => sameMap(STOCK_PLANS[id], shownStock));

  function push(nextPrices: Room["prices"], nextStock: Room["stock"]) {
    if (!canEdit) return;
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      void updateDraft({
        code: room.code,
        playerId,
        prices: nextPrices,
        stock: nextStock,
      });
    }, 120);
  }

  function chooseStrategy(id: keyof typeof PRICE_PLANS) {
    if (!canEdit) return;
    const next = PRICE_PLANS[id];
    setPrices(next);
    push(next, shownStock);
  }

  function chooseStock(id: keyof typeof STOCK_PLANS) {
    if (!canEdit) return;
    const next = STOCK_PLANS[id];
    setStock(next);
    push(shownPrices, next);
  }

  async function openStall() {
    if (!canEdit || overBudget || pending) return;
    if (timer.current) window.clearTimeout(timer.current);
    setPending(true);
    setError(null);
    try {
      const result = await submit({
        code: room.code,
        playerId,
        prices: shownPrices,
        stock: shownStock,
      });
      if (!result.ok && result.error === "not_enough_cash") setError(t.notEnoughCash);
      if (!result.ok && result.error === "wrong_phase") setError(t.openNeedsPartner);
    } finally {
      setPending(false);
    }
  }

  const plans: { id: keyof typeof PRICE_PLANS; name: string; hint: string; tone: string }[] = [
    { id: "bargain", name: t.bargainName, hint: t.bargainHint, tone: "ring-[#0F9D7A]" },
    { id: "fair", name: t.fairName, hint: t.fairHint, tone: "ring-[#7C69C4]" },
    { id: "trap", name: t.trapName, hint: t.trapHint, tone: "ring-[#B42318]" },
  ];
  const batches: { id: keyof typeof STOCK_PLANS; label: string }[] = [
    { id: "small", label: t.stockSmall },
    { id: "medium", label: t.stockMedium },
    { id: "big", label: t.stockBig },
  ];

  return (
    <section className="soft-card flex h-full min-h-0 flex-col overflow-hidden">
      {waiting ? (
        <p className="shrink-0 bg-[#F3EEFF] px-3 py-1.5 text-center text-base font-bold text-[#4C3B88]">
          {room.ownerId ? t.partnerTurn : t.waitingPartner}
        </p>
      ) : null}
      <div className={`flex min-h-0 flex-1 flex-col ${waiting ? "pointer-events-none" : ""}`}>
        <div className="shrink-0 bg-[#F3EEFF] px-3 pb-2 pt-3">
          <div className="flex items-center gap-2">
            <h2 className="font-serif text-xl leading-none text-[#4C3B88]">{t.bizOwner}</h2>
            <span className={`rounded-full px-2.5 py-0.5 text-sm font-bold ${isOwner ? "bg-[#7C69C4] text-white" : "bg-white/80 text-[#4C3B88]"}`}>
              {isOwner ? t.you : room.ownerId ? t.partner : t.emptySeat}
            </span>
          </div>
          <div className="mt-2 flex items-end justify-between gap-2 text-base font-bold">
            <span>
              {t.cash}: <MoneyText value={formatBaht(room.ownerCash)} className="font-display text-xl leading-none" />
            </span>
            <span>
              {t.goal}: <MoneyText value={`${formatBaht(room.ownerProfit)}/${formatBaht(OWNER_PROFIT_GOAL)}`} className="font-display text-xl leading-none" />
            </span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/80">
            <div className="h-full rounded-full bg-[#7C69C4]" style={{ width: `${goalWidth}%` }} />
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-2">
          <p className="rounded-2xl bg-white/80 px-3 py-1.5 text-sm font-bold leading-tight text-[#4C3B88]">{t.ownerMissionShort}</p>
          <p className="text-sm font-bold">{t.pickStrategy}</p>
          {plans.map((plan) => {
            const pricesForPlan = PRICE_PLANS[plan.id];
            const on = strategy === plan.id;
            return (
              <button
                key={plan.id}
                type="button"
                disabled={!canEdit}
                onClick={() => chooseStrategy(plan.id)}
                aria-pressed={on}
                className={`w-full rounded-2xl bg-white/90 px-2.5 py-1.5 text-left shadow-[0_8px_30px_rgba(95,75,139,0.07)] ${on ? `ring-4 ${plan.tone}` : "ring-1 ring-[#E2D9FA]"}`}
              >
                <span className="block text-sm font-bold leading-tight">
                  {plan.id === "bargain" ? "🟢" : plan.id === "fair" ? "🟣" : "🔴"} {plan.name}
                </span>
                <span className="mt-0.5 block text-xs font-bold leading-tight text-[#3A3158]">
                  {t.teeShort} {formatBaht(pricesForPlan.cotton_tee)} · {t.pantsShort} {formatBaht(pricesForPlan.classic_elephant_pants)} · {t.dyeShort}{" "}
                  {formatBaht(pricesForPlan.tiedye_elephant_pants)}
                </span>
                <span className="block text-xs leading-tight text-[#4C3B88]">{plan.hint}</span>
              </button>
            );
          })}
          <p className="text-sm font-bold">{t.pickStock}</p>
          <div className="grid grid-cols-3 gap-1.5">
            {batches.map((item) => {
              const batchCost = stockingCost(STOCK_PLANS[item.id], room.twist.costDelta);
              const on = batch === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => chooseStock(item.id)}
                  aria-pressed={on}
                  className={`rounded-2xl px-1 py-1.5 text-center text-xs font-bold leading-tight ${on ? "bg-[#7C69C4] text-white" : "btn-chip"}`}
                >
                  <span className="block">{item.label}</span>
                  <span className="block">-{formatBaht(batchCost)}</span>
                </button>
              );
            })}
          </div>
          {overBudget ? <p className="text-sm font-bold text-[#B42318]">{lang === "th" ? "เงินสดไม่พอสำหรับชุดนี้" : "Not enough cash for this batch"}</p> : null}
          {error ? <p className="text-sm font-bold text-[#B42318]">{error}</p> : null}
        </div>

        <div className="shrink-0 px-3 pb-2">
          <button
            type="button"
            onClick={() => void openStall()}
            disabled={!canEdit || overBudget || pending || room.status !== "playing"}
            className={`font-display h-12 w-full text-lg font-bold ${room.phase === "shopping" ? "btn-chip btn-wait" : "btn-primary"}`}
          >
            {room.phase === "shopping" ? t.waitingCustomer : t.openLantern}
          </button>
        </div>
        <CoachChat role="owner" room={room} locked={!isOwner} compact />
      </div>
    </section>
  );
}
