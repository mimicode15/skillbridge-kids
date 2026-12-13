"use client";

import { useAction } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { AudioTipButton } from "./AudioTipButton";
import { useI18n } from "./LanguageProvider";

type Room = Doc<"rooms">;

const OWNER_CHIPS = [
  { en: "Price fair?", th: "ราคาพอดีไหม?" },
  { en: "Stock too much?", th: "ซื้อของเยอะไปไหม?" },
];

const CUSTOMER_CHIPS = [
  { en: "Save for the toy?", th: "ออมซื้อของเล่น?" },
  { en: "Bargain or buy?", th: "ต่อหรือซื้อ?" },
];

export function CoachChat({
  role,
  room,
  locked,
  compact = false,
}: {
  role: "owner" | "customer";
  room: Room;
  locked: boolean;
  compact?: boolean;
}) {
  const { lang, t } = useI18n();
  const ask = useAction(api.chat.askCoach);
  const [draft, setDraft] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const [speak, setSpeak] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const chips = role === "owner" ? OWNER_CHIPS : CUSTOMER_CHIPS;
  const title = role === "owner" ? t.coachOwner : t.coachCustomer;
  const sendColor = "btn-primary";

  async function send(question: string) {
    const text = question.trim();
    if (!text || pending || locked) return;
    setPending(true);
    setDraft("");
    try {
      const result = await ask({
        role,
        question: text,
        lang,
        roomSnapshot: {
          round: room.round,
          phase: room.phase,
          ownerCash: room.ownerCash,
          ownerProfit: room.ownerProfit,
          customerWallet: room.customerWallet,
          customerSavings: room.customerSavings,
          prices: room.prices,
          stock: room.stock,
          owned: room.owned,
          twistTitle: lang === "th" ? room.twist.titleTh : room.twist.titleEn,
          demandMultiplier: room.twist.demandMultiplier,
          costDelta: room.twist.costDelta,
          itemBoost: room.twist.itemBoost,
        },
      });
      setReply(result.reply);
      setSpeak(result.speak);
    } catch {
      setReply(lang === "th" ? "โค้ชสะดุดนิดหน่อย ลองถามอีกครั้งได้เลย" : "The coach stumbled. Ask that again in a moment.");
      setSpeak("โค้ชสะดุดนิดหน่อย ลองถามอีกครั้งได้เลย");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={`shrink-0 border-t border-[#E2D9FA] bg-white/70 ${compact ? "px-3 py-2" : "px-4 py-3"}`}>
      <div className="flex items-center gap-2">
        <span className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-base ${role === "owner" ? "bg-[#F3EEFF]" : "bg-[#ECFBF4]"}`} aria-hidden>
          {role === "owner" ? "🐘" : "🐷"}
        </span>
        <p className={`${compact ? "text-sm" : "text-lg"} font-bold`}>{title}</p>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {chips.map((chip) => {
          const label = lang === "th" ? chip.th : chip.en;
          return (
            <button
              key={chip.en}
              type="button"
              disabled={locked || pending}
              onClick={() => void send(label)}
              className="btn-chip px-3 py-1 text-base font-bold"
            >
              {label}
            </button>
          );
        })}
      </div>
      {reply ? (
        <div className="mt-2 flex items-start gap-2">
          <p className={`min-w-0 flex-1 leading-[1.6] ${compact ? "line-clamp-2 text-sm" : "text-lg"}`}>{reply}</p>
          <AudioTipButton text={speak ?? reply} />
        </div>
      ) : null}
      <form
        className="mt-2 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void send(draft);
        }}
      >
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t.askPlaceholder}
          aria-label={t.askPlaceholder}
          maxLength={240}
          disabled={locked}
          className={`min-w-0 flex-1 rounded-2xl border border-[#E2D9FA] bg-white px-3 outline-none ${compact ? "h-10 text-sm" : "h-[52px] px-4 text-lg"}`}
        />
        <button type="submit" disabled={locked || pending || draft.trim().length === 0} className={`${sendColor} px-4 font-bold ${compact ? "h-10 text-sm" : "h-[52px] px-5 text-lg"}`}>
          {pending ? "…" : t.send}
        </button>
      </form>
    </div>
  );
}
