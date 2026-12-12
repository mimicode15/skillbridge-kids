"use client";

import { useAction } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { AudioTipButton } from "./AudioTipButton";
import { useI18n } from "./LanguageProvider";

type Room = Doc<"rooms">;

const OWNER_CHIPS = [
  { en: "Too pricey?", th: "แพงไปไหม?" },
  { en: "How to profit?", th: "ทำกำไรยังไง?" },
];

const CUSTOMER_CHIPS = [
  { en: "Still save ฿50?", th: "ยังออม ฿50?" },
  { en: "Need or want?", th: "จำเป็นหรืออยาก?" },
];

export function CoachChat({
  role,
  room,
  locked,
}: {
  role: "owner" | "customer";
  room: Room;
  locked: boolean;
}) {
  const { lang, t } = useI18n();
  const ask = useAction(api.chat.askCoach);
  const [draft, setDraft] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const [speak, setSpeak] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const chips = role === "owner" ? OWNER_CHIPS : CUSTOMER_CHIPS;
  const title = role === "owner" ? t.coachOwner : t.coachCustomer;
  const tint = role === "owner" ? "bg-[#E6DCF8]" : "bg-[#F3ECFF]";
  const sendColor = role === "owner" ? "bg-[#1B5E3B] text-white" : "bg-[#E6DCF8] text-[#143028]";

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
    <div className="shrink-0 border-t-2 border-[#143028] bg-white px-3 py-2">
      <div className="flex items-center gap-2">
        <span className={`inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#143028] text-lg ${tint}`} aria-hidden>
          {role === "owner" ? "🐘" : "🐷"}
        </span>
        <p className="text-lg font-bold">{title}</p>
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
              className={`rounded-full border-2 border-[#143028] px-3 py-1 text-base font-bold ${tint}`}
            >
              {label}
            </button>
          );
        })}
      </div>
      {reply ? (
        <div className="mt-2 flex items-start gap-2">
          <p className="min-w-0 flex-1 text-lg leading-[1.6]">{reply}</p>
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
          className="h-[52px] min-w-0 flex-1 rounded-full border-2 border-[#143028] bg-white px-4 text-lg outline-none"
        />
        <button type="submit" disabled={locked || pending || draft.trim().length === 0} className={`press h-[52px] rounded-full px-4 text-lg font-bold ${sendColor}`}>
          {pending ? "…" : t.send}
        </button>
      </form>
    </div>
  );
}
