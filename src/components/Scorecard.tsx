"use client";

import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import {
  CUSTOMER_SAVINGS_GOAL,
  OWNER_PROFIT_GOAL,
  customerWins,
  formatBaht,
  ownerWins,
} from "@/lib/gameEngine";
import { buildLessons, narration } from "@/lib/lessons";
import type { Doc } from "../../convex/_generated/dataModel";
import { AudioTipButton } from "./AudioTipButton";
import { useI18n } from "./LanguageProvider";

const CONFETTI = ["#1B5E3B", "#E6DCF8", "#5C4A86", "#CDB8F0", "#FFF6E5", "#F3ECFF"];
const MEXTY_URL = process.env.NEXT_PUBLIC_MEXTY_LESSON_URL || "https://mexty.ai";

export function Scorecard({ room, playerId }: { room: Doc<"rooms">; playerId: string }) {
  const { lang, t } = useI18n();
  const reset = useMutation(api.rooms.resetRoom);
  const [pending, setPending] = useState(false);
  const ownerDid = ownerWins(room.ownerProfit);
  const customerDid = customerWins(room.owned, room.customerSavings);
  const headline = ownerDid && customerDid ? t.bothWin : ownerDid ? t.ownerOnly : customerDid ? t.customerOnly : t.neither;
  const display = lang === "en" ? "font-display" : "font-sans";
  const lessons = buildLessons(room);
  const spoken = narration(lessons, "th");

  async function playAgain() {
    setPending(true);
    await reset({ code: room.code, playerId });
    setPending(false);
  }

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-3 py-3">
      <div className="hard-card relative overflow-hidden bg-white p-5">
        <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-around" aria-hidden>
          {CONFETTI.map((color, index) => (
            <span
              key={color + index}
              className="confetti-bit mt-1 inline-block h-2.5 w-2.5 rounded-sm"
              style={{ background: color, animationDelay: `${index * 0.12}s` }}
            />
          ))}
        </div>
        <p className="text-center text-lg" aria-hidden>
          ✦ ✦ ✦
        </p>
        <p className="text-center text-lg font-bold">{t.scoreTitle}</p>
        <h2 className={`${display} mt-1 text-center text-[28px]`}>{headline}</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <ResultChip
            ok={ownerDid}
            title={t.ownerWinsLabel}
            detail={`${t.finalProfit} ${formatBaht(room.ownerProfit)} / ${formatBaht(OWNER_PROFIT_GOAL)}`}
            win={t.winShort}
            again={t.tryAgainShort}
          />
          <ResultChip
            ok={customerDid}
            title={t.customerWinsLabel}
            detail={`${room.owned.length}/3 ${t.items} · ${formatBaht(room.customerSavings)} / ${formatBaht(CUSTOMER_SAVINGS_GOAL)}`}
            win={t.winShort}
            again={t.tryAgainShort}
          />
        </div>
      </div>

      <div className="grid gap-2 md:grid-cols-2">
        {lessons.map((lesson) => {
          const title = lang === "th" ? lesson.titleTh : lesson.titleEn;
          const body = lang === "th" ? lesson.bodyTh : lesson.bodyEn;
          const other = lang === "th" ? lesson.bodyEn : lesson.bodyTh;
          return (
            <article key={lesson.id} className="hard-card bg-white p-3">
              <p className="text-base font-bold">{lesson.role === "owner" ? t.bizOwner : t.customerRole}</p>
              <h3 className="font-display mt-1 text-[22px] font-bold">{title}</h3>
              <p className="mt-1 text-lg leading-[1.6]">{body}</p>
              <p className="mt-1 text-base leading-[1.6]">{other}</p>
            </article>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-lg font-bold">{t.narrateLesson}</span>
        <AudioTipButton text={spoken} />
      </div>

      <a
        href={MEXTY_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="press font-display inline-flex h-16 items-center rounded-full bg-[#E6DCF8] px-6 text-[22px] font-bold"
      >
        {t.mextyQuiz}
      </a>

      <button
        type="button"
        disabled={pending}
        onClick={() => void playAgain()}
        className="press font-display h-16 w-fit rounded-full bg-[#1B5E3B] px-6 text-[22px] font-bold text-white"
      >
        {t.playAgain}
      </button>
      <p className="text-lg">{t.playAgainHint}</p>
      <p className="hard-pill w-fit px-4 py-1 text-base font-bold">{t.builtWith}</p>
    </section>
  );
}

function ResultChip({
  ok,
  title,
  detail,
  win,
  again,
}: {
  ok: boolean;
  title: string;
  detail: string;
  win: string;
  again: string;
}) {
  return (
    <div className={`rounded-2xl border-2 border-[#143028] p-3 ${ok ? "bg-[#E6DCF8]" : "bg-[#FFF6E5]"}`}>
      <p className="text-base font-bold">{ok ? win : again}</p>
      <p className="font-display text-[22px] font-bold">{title}</p>
      <p className="text-lg">{detail}</p>
    </div>
  );
}
