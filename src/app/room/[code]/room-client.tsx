"use client";

import { useMutation, useQuery } from "convex/react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { api } from "../../../../convex/_generated/api";
import { type Copy } from "@/lib/i18n";
import { forgetSeat, getPlayerId, recallSeat, rememberSeat, type Seat } from "@/lib/session";
import { HeaderBar } from "@/components/HeaderBar";
import { useI18n } from "@/components/LanguageProvider";
import { IntroOverlay } from "@/components/IntroOverlay";
import { ActionDeck } from "@/components/game/ActionDeck";
import { levelForRound, salePrice, weatherOf } from "@/lib/roundEngine";
import { playBoing, playChaChing, playClink } from "@/lib/soundFx";
import { Scorecard } from "@/components/Scorecard";

const IceCreamGameStage = dynamic(
  () => import("@/components/game/IceCreamGameStage").then((mod) => mod.IceCreamGameStage),
  { ssr: false },
);

export function RoomLoading() {
  return (
    <div className="flex h-screen items-center justify-center overflow-hidden" suppressHydrationWarning>
      <p className="font-serif text-[28px] text-[#4C3B88]" suppressHydrationWarning>
        Opening the stall…
      </p>
    </div>
  );
}

export function RoomClient({ code }: { code: string }) {
  const normalized = code.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
  const { lang, t } = useI18n();
  const room = useQuery(api.rooms.getRoomByCode, normalized.length === 4 ? { code: normalized } : "skip");
  const join = useMutation(api.rooms.joinRoom);
  const expire = useMutation(api.rooms.expireMatch);
  const [seat, setSeat] = useState<Seat | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [booted, setBooted] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [burst, setBurst] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [introStep, setIntroStep] = useState<"brief" | "mission">("brief");
  const [introStatus, setIntroStatus] = useState<string | null>(null);
  if (mounted && room && room.status !== introStatus) {
    setIntroStatus(room.status);
    if (room.status === "briefing") setIntroStep("brief");
  }

  useEffect(() => {
    setPlayerId(getPlayerId());
    setSeat(recallSeat(normalized));
    setBooted(true);
    setMounted(true);
  }, [normalized]);

  useEffect(() => {
    if (!booted || !seat || !playerId) return;
    let cancel = false;
    void join({ code: normalized, playerId, role: seat }).then((result) => {
      if (cancel) return;
      if (!result.ok) {
        forgetSeat(normalized);
        setSeat(null);
        setJoinError(result.error);
      }
    });
    return () => {
      cancel = true;
    };
  }, [booted, seat, playerId, normalized, join]);

  const endsAt = room?.status === "playing" ? (room.endsAt ?? null) : null;
  const roomCode = room?.code ?? null;
  useEffect(() => {
    if (!playerId || !roomCode || !endsAt) return;
    const wait = Math.max(0, endsAt - Date.now());
    const timer = window.setTimeout(() => {
      void expire({ code: roomCode, playerId });
    }, wait + 40);
    return () => window.clearTimeout(timer);
  }, [playerId, roomCode, endsAt, expire]);

  const lastKey = room?.lastRound ? `${room.lastRound.round}:${room.lastRound.customerAction}` : "";
  useEffect(() => {
    if (!lastKey) {
      setBurst(false);
      return;
    }
    setBurst(true);
    const action = lastKey.split(":")[1];
    if (action === "buy") playChaChing();
    else if (action === "skip") playClink();
    else playBoing();
    const timer = window.setTimeout(() => setBurst(false), 2600);
    return () => window.clearTimeout(timer);
  }, [lastKey]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  if (normalized.length !== 4) {
    return (
      <div className="flex h-screen flex-col overflow-hidden">
        <HeaderBar />
        <p className="p-10 text-lg">{t.roomMissing}</p>
      </div>
    );
  }

  if (!mounted || !booted || room === undefined) return <RoomLoading />;
  if (room === null) {
    return (
      <div className="flex h-screen flex-col overflow-hidden">
        <HeaderBar />
        <p className="p-10 text-lg">{t.roomMissing}</p>
      </div>
    );
  }

  const match = room;
  const display = lang === "en" ? "font-serif" : "font-sans";
  const eventLeft = match.status === "playing" && match.phase === "pricing" ? Math.max(0, (match.ice?.eventEndsAt ?? 0) - now) : 0;
  const ice = match.ice;
  const eventText =
    eventLeft > 0
      ? `${lang === "th" ? match.twist.titleTh : match.twist.titleEn} — ${lang === "th" ? match.twist.summaryTh : match.twist.summaryEn}`
      : null;

  const showIntro =
    Boolean(seat && playerId) &&
    (match.status === "lobby" || match.status === "briefing" || match.status === "countdown");

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <HeaderBar
        compact
        code={match.code}
        round={match.round}
        profit={match.ownerProfit}
        itemsOwned={match.owned.length}
        saved={match.customerSavings}
        endsAt={match.status === "playing" ? (match.endsAt ?? null) : null}
      />
      {match.status === "finished" && playerId ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <Scorecard room={match} playerId={playerId} />
        </div>
      ) : (
        <main className="grid min-h-0 flex-1 grid-cols-[clamp(240px,24vw,320px)_minmax(0,1fr)_clamp(240px,24vw,320px)] gap-2 p-2">
          {playerId ? (
            <ActionDeck role="owner" room={match} playerId={playerId} isYou={seat === "owner"} eventLeftMs={eventLeft} />
          ) : (
            <div className="soft-card" />
          )}
          <div className="relative h-full min-h-0">
            <IceCreamGameStage
              live={{
                level: levelForRound(match.round),
                weather: weatherOf(match.twist.demandMultiplier),
                phase: match.phase,
                outcome: burst ? (ice?.lastOutcome ?? null) : null,
                price: ice ? salePrice(ice.price, ice.perk) : 0,
                popup: burst && ice?.lastOutcome === "deal" ? `+฿${ice.lastPaid}` : burst && ice ? `-฿${ice.lastWaste}` : "",
              }}
              eventText={eventText}
              takeaway={burst ? (lang === "th" ? ice?.lastTakeawayTh : ice?.lastTakeawayEn) ?? null : null}
            />
            {showIntro && seat && playerId ? (
              <IntroOverlay
                room={match}
                seat={seat}
                playerId={playerId}
                step={introStep}
                onSeeMission={() => setIntroStep("mission")}
              />
            ) : null}
          </div>
          {playerId ? (
            <ActionDeck role="customer" room={match} playerId={playerId} isYou={seat === "customer"} eventLeftMs={eventLeft} />
          ) : (
            <div className="soft-card" />
          )}
        </main>
      )}
      {booted && !seat ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#FAF6EE]/85 p-4 backdrop-blur-md">
          <div className="soft-card w-full max-w-md p-6">
            <h2 className={`${display} text-[28px]`}>{t.joinThis}</h2>
            <p className="mt-1 text-lg font-bold">
              {t.roomCode} {match.code}
            </p>
            {joinError ? <p className="mt-3 text-lg font-bold text-[#B42318]">{messageFor(joinError, t)}</p> : null}
            <div className="mt-4 grid gap-2">
              <button
                type="button"
                className="btn-primary font-display h-16 text-[22px] font-bold"
                onClick={() => {
                  rememberSeat(normalized, "owner");
                  setJoinError(null);
                  setSeat("owner");
                }}
              >
                {t.bizOwner}
              </button>
              <button
                type="button"
                className="btn-mint font-display h-16 text-[22px] font-bold"
                onClick={() => {
                  rememberSeat(normalized, "customer");
                  setJoinError(null);
                  setSeat("customer");
                }}
              >
                {t.customerRole}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function messageFor(error: string | null, t: Copy): string {
  if (error === "role_taken") return t.roleTaken;
  if (error === "bad_code") return t.badCode;
  if (error === "not_your_role") return t.locked;
  return t.notFound;
}
