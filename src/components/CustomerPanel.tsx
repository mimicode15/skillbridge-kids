"use client";

import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import {
  CUSTOMER_SAVINGS_GOAL,
  ITEMS,
  SKIP_SAVE_AMOUNT,
  formatBaht,
  itemName,
  type ItemId,
} from "@/lib/gameEngine";
import type { Doc } from "../../convex/_generated/dataModel";
import { CoachChat } from "./CoachChat";
import { ItemGlyph } from "./ItemGlyph";
import { MoneyText } from "./MoneyText";
import { useI18n } from "./LanguageProvider";

type Room = Doc<"rooms">;

export function CustomerPanel({
  room,
  isCustomer,
  playerId,
  selected,
  onToggle,
}: {
  room: Room;
  isCustomer: boolean;
  playerId: string;
  selected: readonly ItemId[];
  onToggle: (id: ItemId) => void;
}) {
  const { lang, t } = useI18n();
  const submit = useMutation(api.game.submitCustomerMove);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const playing = isCustomer && room.status === "playing";
  const stallOpen = playing && room.phase === "shopping";
  const canPick = stallOpen;
  const owned = new Set(room.owned);
  const basket = selected.reduce((sum, id) => sum + room.prices[id], 0);
  const saveAmount = Math.min(SKIP_SAVE_AMOUNT, room.customerWallet);
  const walletAfter = room.customerWallet - basket;
  const stillNeed = Math.max(0, CUSTOMER_SAVINGS_GOAL - room.customerSavings);
  const breaksGoal = basket > 0 && walletAfter < stillNeed;
  const waiting = !isCustomer;
  const saveWidth = Math.max(0, Math.min(100, (room.customerSavings / CUSTOMER_SAVINGS_GOAL) * 100));

  async function send(action: "buy" | "skip") {
    if (!stallOpen || pending) return;
    if (action === "buy" && (selected.length === 0 || basket > room.customerWallet)) return;
    setPending(true);
    setError(null);
    try {
      const result = await submit({
        code: room.code,
        playerId,
        action,
        selected: action === "buy" ? [...selected] : [],
      });
      if (!result.ok) {
        setError(
          result.error === "wrong_phase"
            ? t.buyWaiting
            : result.error === "not_your_role"
              ? t.locked
              : result.error === "not_found"
                ? t.notFound
                : t.buyFailed,
        );
      }
    } catch {
      setError(t.buyFailed);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="soft-card flex h-full min-h-0 flex-col overflow-hidden">
      {waiting ? (
        <p className="shrink-0 bg-[#ECFBF4] px-4 py-2 text-center text-lg font-bold text-[#0F6E56]">
          {room.customerId ? t.partnerTurn : t.waitingPartner}
        </p>
      ) : null}
      <div className={`flex min-h-0 flex-1 flex-col ${waiting ? "pointer-events-none" : ""}`}>
        <div className="shrink-0 bg-[#ECFBF4] px-4 pb-3 pt-4">
          <div className="flex items-center gap-2">
            <h2 className="font-serif text-[28px] leading-none text-[#0F6E56]">{t.customerRole}</h2>
            <span className={`rounded-full px-3 py-1 text-base font-bold ${isCustomer ? "bg-[#0F9D7A] text-white" : "bg-[#FFF4EC] text-[#0F6E56]"}`}>
              {isCustomer ? t.you : room.customerId ? t.partner : t.emptySeat}
            </span>
          </div>
          <p className="mt-3 text-lg font-bold">
            {t.wallet}: <MoneyText value={formatBaht(room.customerWallet)} className="font-display text-[28px] leading-none" />
          </p>
          <p className="mt-1 text-lg font-bold">
            {t.savings}: <MoneyText value={`${formatBaht(room.customerSavings)} / ${formatBaht(CUSTOMER_SAVINGS_GOAL)}`} className="font-display text-[28px] leading-none" />
          </p>
          <div className="mt-3 h-4 overflow-hidden rounded-full bg-white/80">
            <div className="h-full rounded-full bg-[#0F9D7A]" style={{ width: `${saveWidth}%` }} />
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {ITEMS.map((item) => {
            const have = owned.has(item.id);
            const on = selected.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                disabled={!canPick || have}
                onClick={() => onToggle(item.id)}
                aria-pressed={on}
                className={`flex min-h-[88px] w-full items-center gap-3 rounded-2xl bg-white/90 px-4 py-3 text-left shadow-[0_8px_30px_rgba(95,75,139,0.07)] transition-transform duration-150 hover:scale-[1.02] ${on ? "ring-4 ring-[#0F9D7A]" : "ring-1 ring-[#E2D9FA]"}`}
              >
                <ItemGlyph id={item.id} className="h-14 w-14 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="font-serif block text-[22px] leading-none">{itemName(item.id, lang)}</span>
                  <span className="font-display mt-1 block text-[28px] font-bold leading-none">{formatBaht(room.prices[item.id])}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className={`rounded-full px-3 py-1 text-base font-bold text-white ${item.kind === "need" ? "bg-[#0F9D7A]" : "bg-[#7C69C4]"}`}>
                    {item.kind === "need" ? t.need : t.want}
                  </span>
                  {have ? <span className="text-base font-bold">{t.owned}</span> : null}
                  {on ? <span className="rounded-full bg-[#0F9D7A] px-3 py-1 text-base font-bold text-white">✓ {t.inCart}</span> : null}
                  {!have && !on && room.stock[item.id] < 1 ? <span className="text-base font-bold">{t.soldOut}</span> : null}
                </span>
              </button>
            );
          })}
          <p className="text-[20px] font-bold">
            {t.basket} {formatBaht(basket)} → {t.walletAfter}{" "}
            <span className={breaksGoal || basket > room.customerWallet ? "text-[#B42318]" : ""}>{formatBaht(Math.max(0, walletAfter))}</span>
          </p>
          {breaksGoal ? <p className="text-base font-bold text-[#B42318]">{t.savingsWarn}</p> : null}
          {playing && stallOpen && basket > room.customerWallet ? <p className="text-base font-bold text-[#B42318]">{t.tooPricey}</p> : null}
          {error ? <p className="text-base font-bold text-[#B42318]">{error}</p> : null}
        </div>

        <CoachChat role="customer" room={room} locked={!isCustomer} />

        <div className="shrink-0 space-y-2 p-4 pt-0">
          <button
            type="button"
            disabled={!stallOpen || pending || selected.length === 0 || basket > room.customerWallet}
            onClick={() => void send("buy")}
            className={`font-display h-16 w-full px-3 text-center font-bold leading-tight ${room.status === "playing" && room.phase !== "shopping" ? "btn-chip btn-wait text-lg" : "btn-primary text-[22px]"}`}
          >
            {room.status === "playing" && room.phase !== "shopping" ? t.buyWaiting : t.buy}
          </button>
          <button
            type="button"
            disabled={!stallOpen || pending || room.customerWallet <= 0}
            onClick={() => void send("skip")}
            className="btn-mint font-display h-16 w-full text-[22px] font-bold"
          >
            {t.skipSave} {formatBaht(saveAmount)}
          </button>
        </div>
      </div>
    </section>
  );
}
