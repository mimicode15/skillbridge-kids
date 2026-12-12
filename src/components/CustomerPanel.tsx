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
import { MoneyText } from "./MoneyText";
import { useI18n } from "./LanguageProvider";

type Room = Doc<"rooms">;

const CHECKS: { id: ItemId; icon: string; label: "teeShort" | "pantsShort" | "dyeShort" }[] = [
  { id: "cotton_tee", icon: "👕", label: "teeShort" },
  { id: "classic_elephant_pants", icon: "👖", label: "pantsShort" },
  { id: "tiedye_elephant_pants", icon: "✨", label: "dyeShort" },
];

export function CustomerPanel({
  room,
  isCustomer,
  playerId,
}: {
  room: Room;
  isCustomer: boolean;
  playerId: string;
}) {
  const { lang, t } = useI18n();
  const submit = useMutation(api.game.submitCustomerMove);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const playing = isCustomer && room.status === "playing";
  const stallOpen = playing && room.phase === "shopping";
  const owned = new Set(room.owned);
  const saveAmount = Math.min(SKIP_SAVE_AMOUNT, room.customerWallet);
  const waiting = !isCustomer;
  const saveWidth = Math.max(0, Math.min(100, (room.customerSavings / CUSTOMER_SAVINGS_GOAL) * 100));
  const showWait = room.status === "playing" && room.phase !== "shopping";

  async function send(action: "buy" | "skip", selected: ItemId[]) {
    if (!stallOpen || pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await submit({
        code: room.code,
        playerId,
        action,
        selected,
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

  function buy(id: ItemId) {
    if (owned.has(id) || room.stock[id] < 1) return;
    if (room.prices[id] > room.customerWallet) {
      setError(t.tooPricey);
      return;
    }
    void send("buy", [id]);
  }

  return (
    <section className="soft-card flex h-full min-h-0 flex-col overflow-hidden">
      {waiting ? (
        <p className="shrink-0 bg-[#ECFBF4] px-3 py-1.5 text-center text-base font-bold text-[#0F6E56]">
          {room.customerId ? t.partnerTurn : t.waitingPartner}
        </p>
      ) : null}
      <div className={`flex min-h-0 flex-1 flex-col ${waiting ? "pointer-events-none" : ""}`}>
        <div className="shrink-0 bg-[#ECFBF4] px-3 pb-2 pt-3">
          <div className="flex items-center gap-2">
            <h2 className="font-serif text-xl leading-none text-[#0F6E56]">{t.customerRole}</h2>
            <span className={`rounded-full px-2.5 py-0.5 text-sm font-bold ${isCustomer ? "bg-[#0F9D7A] text-white" : "bg-[#FFF4EC] text-[#0F6E56]"}`}>
              {isCustomer ? t.you : room.customerId ? t.partner : t.emptySeat}
            </span>
            <span className="ml-auto text-sm font-bold">
              {t.wallet} <MoneyText value={formatBaht(room.customerWallet)} className="font-display text-lg leading-none" />
            </span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/80">
            <div className="h-full rounded-full bg-[#0F9D7A]" style={{ width: `${saveWidth}%` }} />
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-2">
          <div className="rounded-2xl bg-white/80 px-2.5 py-1.5">
            <p className="text-sm font-bold leading-tight text-[#0F6E56]">{t.customerMissionShort}</p>
            <p className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-sm font-bold">
              {CHECKS.map((item) => (
                <span key={item.id}>
                  {item.icon} {t[item.label]} {owned.has(item.id) ? "✓" : "○"}
                </span>
              ))}
              <span>
                🐷 {formatBaht(room.customerSavings)}/{formatBaht(CUSTOMER_SAVINGS_GOAL)}
              </span>
            </p>
          </div>
          {showWait ? (
            <p className="rounded-2xl bg-[#FFF4EC] px-3 py-2 text-center text-sm font-bold leading-snug text-[#4C3B88]">{t.waitingOwnerBanner}</p>
          ) : null}
          {ITEMS.map((item) => {
            const have = owned.has(item.id);
            const pricey = room.prices[item.id] > room.customerWallet;
            const out = room.stock[item.id] < 1;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!stallOpen || pending || have || out || pricey}
                onClick={() => buy(item.id)}
                className="flex w-full items-center gap-1.5 rounded-2xl bg-white/90 px-2.5 py-1.5 text-left shadow-[0_8px_30px_rgba(95,75,139,0.07)] ring-1 ring-[#E2D9FA]"
              >
                <span className="min-w-0 flex-1 text-sm font-bold leading-tight">
                  {t.buy} {itemName(item.id, lang)}
                </span>
                <span className="font-display shrink-0 text-lg font-bold leading-none">{formatBaht(room.prices[item.id])}</span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className={`rounded-full px-2 py-0.5 text-sm font-bold text-white ${item.kind === "need" ? "bg-[#0F9D7A]" : "bg-[#7C69C4]"}`}>
                    {item.kind === "need" ? t.need : t.want}
                  </span>
                  {have ? <span className="text-sm font-bold">{t.owned}</span> : null}
                  {!have && out ? <span className="text-sm font-bold">{t.soldOut}</span> : null}
                  {!have && !out && pricey && stallOpen ? <span className="text-sm font-bold text-[#B42318]">{t.tooPricey}</span> : null}
                </span>
              </button>
            );
          })}
          {error ? <p className="text-sm font-bold text-[#B42318]">{error}</p> : null}
        </div>

        <div className="shrink-0 px-3 pb-2">
          <button
            type="button"
            disabled={!stallOpen || pending || room.customerWallet <= 0}
            onClick={() => void send("skip", [])}
            className="btn-mint font-display h-12 w-full text-lg font-bold"
          >
            {t.skipSaveJar}
          </button>
        </div>
        <CoachChat role="customer" room={room} locked={!isCustomer} compact />
      </div>
    </section>
  );
}
