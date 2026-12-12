"use client";

import { useMutation } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import type { Seat } from "@/lib/session";
import { useI18n } from "./LanguageProvider";

type Room = Doc<"rooms">;

export function IntroOverlay({
  room,
  seat,
  playerId,
  step,
  onSeeMission,
}: {
  room: Room;
  seat: Seat;
  playerId: string;
  step: "brief" | "mission";
  onSeeMission: () => void;
}) {
  const { lang, t } = useI18n();
  const startBriefing = useMutation(api.rooms.startBriefing);
  const markReady = useMutation(api.rooms.markReady);
  const releaseMarket = useMutation(api.rooms.releaseMarket);
  const [pending, setPending] = useState(false);
  const display = lang === "en" ? "font-display" : "font-sans";
  const mineReady = seat === "owner" ? Boolean(room.ownerReady) : Boolean(room.customerReady);
  const partnerSeated = seat === "owner" ? Boolean(room.customerId) : Boolean(room.ownerId);
  const twistTitle = lang === "th" ? room.twist.titleTh : room.twist.titleEn;
  const twistSummary = lang === "th" ? room.twist.summaryTh : room.twist.summaryEn;

  useEffect(() => {
    if (room.status !== "countdown" || !room.countdownStartedAt) return;
    const wait = Math.max(0, room.countdownStartedAt + 3000 - Date.now());
    const timer = window.setTimeout(() => {
      void releaseMarket({ code: room.code, playerId });
    }, wait + 40);
    return () => window.clearTimeout(timer);
  }, [playerId, releaseMarket, room.code, room.countdownStartedAt, room.status]);

  async function demo() {
    if (pending) return;
    setPending(true);
    try {
      await startBriefing({ code: room.code, playerId });
    } finally {
      setPending(false);
    }
  }

  async function ready() {
    if (pending || mineReady) return;
    setPending(true);
    try {
      await markReady({ code: room.code, playerId });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#FFF6E5] p-4">
      <div className="hard-card w-full max-w-md bg-white p-5">
        {room.status === "lobby" ? (
          <>
            <h2 className={`${display} text-[28px]`}>{t.brand}</h2>
            <p className="mt-2 text-lg leading-[1.6]">{t.briefLine1}</p>
            <button
              type="button"
              disabled={pending}
              onClick={() => void demo()}
              className="press font-display mt-4 h-16 rounded-full bg-[#1B5E3B] px-5 text-[22px] font-bold text-white"
            >
              {t.startDemo}
            </button>
          </>
        ) : null}
        {room.status === "briefing" && step === "brief" ? (
          <>
            <p className="text-lg font-bold">{twistTitle}</p>
            <h2 className={`${display} mt-1 text-[28px]`}>{t.briefLine1}</h2>
            <p className="mt-2 text-lg leading-[1.6]">{t.briefLine2}</p>
            <p className="mt-2 text-lg leading-[1.6]">{room.news?.title ?? twistSummary}</p>
            <button
              type="button"
              onClick={onSeeMission}
              className="press font-display mt-4 h-16 rounded-full bg-[#1B5E3B] px-5 text-[22px] font-bold text-white"
            >
              {t.seeMission}
            </button>
          </>
        ) : null}
        {room.status === "briefing" && step === "mission" ? (
          <>
            <p className="text-lg font-bold">{seat === "owner" ? t.bizOwner : t.customerRole}</p>
            <p className="mt-2 text-lg leading-[1.6]">{seat === "owner" ? t.ownerMission : t.customerMission}</p>
            <button
              type="button"
              disabled={pending || mineReady}
              onClick={() => void ready()}
              className="press font-display mt-4 h-16 rounded-full bg-[#E6DCF8] px-5 text-[22px] font-bold text-[#143028]"
            >
              {mineReady ? t.waitingReady : t.imReady}
            </button>
            {mineReady || !partnerSeated ? (
              <p className="mt-2 text-lg font-bold">{partnerSeated ? t.waitingReady : t.turnLobby}</p>
            ) : null}
          </>
        ) : null}
        {room.status === "countdown" && room.countdownStartedAt ? (
          <Countdown startedAt={room.countdownStartedAt} openLabel={t.marketOpen} />
        ) : null}
      </div>
    </div>
  );
}

function Countdown({ startedAt, openLabel }: { startedAt: number; openLabel: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 80);
    return () => window.clearInterval(timer);
  }, []);
  const elapsed = now - startedAt;
  const label = elapsed < 750 ? "3" : elapsed < 1500 ? "2" : elapsed < 2250 ? "1" : openLabel;
  const big = label === "3" || label === "2" || label === "1";
  return (
    <p className={`font-display text-center text-[#143028] ${big ? "text-8xl" : "text-[28px]"}`} aria-live="assertive">
      {label}
    </p>
  );
}
