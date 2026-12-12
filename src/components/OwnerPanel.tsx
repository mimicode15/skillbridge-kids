"use client";

import { useMutation } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../../convex/_generated/api";
import {
  ITEMS,
  OWNER_PROFIT_GOAL,
  effectiveUnitCost,
  estimateTourists,
  formatBaht,
  itemName,
  stockingCost,
  type ItemId,
} from "@/lib/gameEngine";
import type { Doc } from "../../convex/_generated/dataModel";
import { CoachChat } from "./CoachChat";
import { ItemGlyph } from "./ItemGlyph";
import { MoneyText } from "./MoneyText";
import { useI18n } from "./LanguageProvider";

type Room = Doc<"rooms">;
const QTY_MAX = 5;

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
  const tourists = estimateTourists(shownPrices, room.twist);
  const overBudget = cost > room.ownerCash;
  const goalWidth = Math.max(0, Math.min(100, (room.ownerProfit / OWNER_PROFIT_GOAL) * 100));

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

  function setPrice(id: ItemId, value: number) {
    const next = { ...shownPrices, [id]: value };
    setPrices(next);
    push(next, shownStock);
  }

  function setItemStock(id: ItemId, value: number) {
    const next = { ...shownStock, [id]: value };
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

  return (
    <section className="soft-card flex h-full min-h-0 flex-col overflow-hidden">
      {waiting ? (
        <p className="shrink-0 bg-[#F3EEFF] px-4 py-2 text-center text-lg font-bold text-[#4C3B88]">
          {room.ownerId ? t.partnerTurn : t.waitingPartner}
        </p>
      ) : null}
      <div className={`flex min-h-0 flex-1 flex-col ${waiting ? "pointer-events-none" : ""}`}>
        <div className="shrink-0 bg-[#F3EEFF] px-4 pb-3 pt-4">
          <div className="flex items-center gap-2">
            <h2 className="font-serif text-[28px] leading-none text-[#4C3B88]">{t.bizOwner}</h2>
            <span className={`rounded-full px-3 py-1 text-base font-bold ${isOwner ? "bg-[#7C69C4] text-white" : "bg-white/80 text-[#4C3B88]"}`}>
              {isOwner ? t.you : room.ownerId ? t.partner : t.emptySeat}
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-3 text-lg font-bold">
            <span>
              {t.cash}: <MoneyText value={formatBaht(room.ownerCash)} className="font-display text-[28px] leading-none" />
            </span>
            <span>
              {t.goal}: <MoneyText value={`${formatBaht(room.ownerProfit)} / ${formatBaht(OWNER_PROFIT_GOAL)}`} className="font-display text-[28px] leading-none" />
            </span>
          </div>
          <div className="mt-3 h-4 overflow-hidden rounded-full bg-white/80">
            <div className="h-full rounded-full bg-[#7C69C4]" style={{ width: `${goalWidth}%` }} />
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {ITEMS.map((item) => {
            const unit = effectiveUnitCost(item.id, room.twist.costDelta);
            const price = shownPrices[item.id];
            const profitEach = price - unit;
            const qty = shownStock[item.id];
            return (
              <article key={item.id} className="rounded-2xl bg-white/80 p-4 shadow-[0_8px_30px_rgba(95,75,139,0.07)]">
                <div className="flex items-center gap-3">
                  <ItemGlyph id={item.id} className="h-12 w-12 shrink-0" />
                  <h3 className="font-serif text-[22px] leading-none">{itemName(item.id, lang)}</h3>
                </div>
                <p className="mt-3 text-lg font-bold">{t.price}</p>
                <div className="mt-1 flex items-center gap-2">
                  <StepButton label="-" disabled={!canEdit || price <= item.minPrice} onClick={() => setPrice(item.id, price - 5)} />
                  <span className="font-display min-w-24 text-center text-[32px] font-bold leading-none">{formatBaht(price)}</span>
                  <StepButton label="+" disabled={!canEdit || price >= item.maxPrice} onClick={() => setPrice(item.id, price + 5)} />
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[
                    [t.cheap, item.minPrice],
                    [t.fair, item.defaultPrice],
                    [t.pricey, item.maxPrice],
                  ].map(([label, value]) => (
                    <button
                      key={label}
                      type="button"
                      disabled={!canEdit}
                      onClick={() => setPrice(item.id, Number(value))}
                      className="btn-chip px-3 py-1 text-base font-bold"
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-lg font-bold">{t.makeQty}</p>
                <div className="mt-1 flex items-center gap-2">
                  <StepButton label="-" disabled={!canEdit || qty <= 0} onClick={() => setItemStock(item.id, qty - 1)} />
                  <span className="font-display min-w-12 text-center text-[32px] font-bold leading-none">{qty}</span>
                  <StepButton label="+" disabled={!canEdit || qty >= QTY_MAX} onClick={() => setItemStock(item.id, Math.min(QTY_MAX, qty + 1))} />
                </div>
                <p className="mt-2 text-base font-bold">
                  {t.costToMake} {formatBaht(unit)}
                </p>
                <p className={`text-base font-bold ${profitEach < 0 ? "text-[#B42318]" : "text-[#0F9D7A]"}`}>
                  {t.profitEach} {formatBaht(profitEach)}
                </p>
                <p className="text-base font-bold">
                  {t.people}: {tourists[item.id]}
                </p>
              </article>
            );
          })}
          <p className={`font-display text-[24px] font-bold ${overBudget ? "text-[#B42318]" : ""}`}>
            {t.totalCost} {formatBaht(cost)}
            {overBudget ? ` · ${lang === "th" ? "เงินสดไม่พอ" : "Need more cash"}` : ""}
          </p>
          {error ? <p className="text-base font-bold text-[#B42318]">{error}</p> : null}
        </div>

        <CoachChat role="owner" room={room} locked={!isOwner} />

        <div className="shrink-0 p-4 pt-0">
          <button
            type="button"
            onClick={() => void openStall()}
            disabled={!canEdit || overBudget || pending || room.status !== "playing"}
            className="btn-primary font-display h-16 w-full text-[22px] font-bold"
          >
            {room.phase === "shopping" ? t.stallOpen : t.openStall}
          </button>
        </div>
      </div>
    </section>
  );
}

function StepButton({ label, disabled, onClick }: { label: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      className="btn-chip h-14 w-14 text-[28px] font-bold leading-none"
    >
      {label}
    </button>
  );
}
