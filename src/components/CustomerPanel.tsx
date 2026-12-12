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
  const playing = isCustomer && room.status === "playing";
  const stallOpen = playing && room.phase === "shopping";
  const canPick = playing;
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
    try {
      await submit({
        code: room.code,
        playerId,
        action,
        selected: action === "buy" ? [...selected] : [],
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="hard-card flex h-full min-h-0 flex-col overflow-hidden bg-white">
      {waiting ? (
        <p className="shrink-0 bg-[#E6DCF8] px-3 py-2 text-center text-lg font-bold text-[#143028]">
          {room.customerId ? t.partnerTurn : t.waitingPartner}
        </p>
      ) : null}
      <div className={`flex min-h-0 flex-1 flex-col ${waiting ? "pointer-events-none" : ""}`}>
        <div className="shrink-0 px-3 pt-3">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-[28px] font-bold leading-none">{t.customerRole}</h2>
            <span className={`rounded-full border-2 border-[#143028] px-3 py-1 text-base font-bold ${isCustomer ? "bg-[#E6DCF8] text-[#143028]" : "bg-[#F3ECFF]"}`}>
              {isCustomer ? t.you : room.customerId ? t.partner : t.emptySeat}
            </span>
          </div>
          <p className="mt-2 text-lg font-bold">
            {t.wallet} <MoneyText value={formatBaht(room.customerWallet)} className="font-display text-[28px] leading-none" />
          </p>
          <p className="text-lg font-bold">
            {t.savings} <MoneyText value={`${formatBaht(room.customerSavings)} / ${formatBaht(CUSTOMER_SAVINGS_GOAL)}`} className="font-display text-[28px] leading-none" />
          </p>
          <div className="mt-2 h-4 overflow-hidden rounded-full border-2 border-[#143028] bg-[#F3ECFF]">
            <div className="h-full bg-[#1B5E3B]" style={{ width: `${saveWidth}%` }} />
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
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
                className={`flex min-h-[88px] w-full items-center gap-3 rounded-2xl bg-white px-3 py-2 text-left shadow-[0_4px_0_#143028] ${on ? "border-4 border-[#1B5E3B]" : "border-2 border-[#143028]"}`}
              >
                <ItemGlyph id={item.id} className="h-14 w-14 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="font-display block text-[22px] font-bold leading-none">{itemName(item.id, lang)}</span>
                  <span className="font-display mt-1 block text-[28px] font-bold leading-none">{formatBaht(room.prices[item.id])}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className={`rounded-full px-3 py-1 text-base font-bold text-white ${item.kind === "need" ? "bg-[#1B5E3B]" : "bg-[#5C4A86]"}`}>
                    {item.kind === "need" ? t.need : t.want}
                  </span>
                  {have ? <span className="text-base font-bold">{t.owned}</span> : null}
                  {on ? <span className="rounded-full bg-[#1B5E3B] px-3 py-1 text-base font-bold text-white">✓ {t.inCart}</span> : null}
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
          {playing && !stallOpen ? <p className="text-base font-bold">{t.cartWaiting}</p> : null}
          {playing && stallOpen && basket > room.customerWallet ? <p className="text-base font-bold text-[#B42318]">{t.tooPricey}</p> : null}
        </div>

        <CoachChat role="customer" room={room} locked={!isCustomer} />

        <div className="shrink-0 space-y-2 p-3 pt-0">
          <button
            type="button"
            disabled={!stallOpen || pending || selected.length === 0 || basket > room.customerWallet}
            onClick={() => void send("buy")}
            className="press font-display h-16 w-full rounded-full bg-[#E6DCF8] text-[22px] font-bold text-[#143028]"
          >
            {t.buy}
          </button>
          <button
            type="button"
            disabled={!stallOpen || pending || room.customerWallet <= 0}
            onClick={() => void send("skip")}
            className="press font-display h-16 w-full rounded-full bg-[#1B5E3B] text-[22px] font-bold text-white"
          >
            {t.skipSave} {formatBaht(saveAmount)}
          </button>
        </div>
      </div>
    </section>
  );
}
