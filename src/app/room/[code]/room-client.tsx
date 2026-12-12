"use client";

import { useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "../../../../convex/_generated/api";
import { type Copy } from "@/lib/i18n";
import type { ItemId } from "@/lib/gameEngine";
import { forgetSeat, getPlayerId, recallSeat, rememberSeat, type Seat } from "@/lib/session";
import { CustomerPanel } from "@/components/CustomerPanel";
import { HeaderBar } from "@/components/HeaderBar";
import { useI18n } from "@/components/LanguageProvider";
import { IntroOverlay } from "@/components/IntroOverlay";
import { MarketStage, type StageMode } from "@/components/MarketStage";
import { OwnerPanel } from "@/components/OwnerPanel";
import { Scorecard } from "@/components/Scorecard";

export function RoomLoading() {
  return (
    <div className="flex h-screen items-center justify-center overflow-hidden" suppressHydrationWarning>
      <p className="text-lg font-bold text-[#143028]" suppressHydrationWarning>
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
  const [burst, setBurst] = useState<StageMode | null>(null);
  const [selected, setSelected] = useState<ItemId[]>([]);
  const [introStep, setIntroStep] = useState<"brief" | "mission">("brief");
  const [introStatus, setIntroStatus] = useState<string | null>(null);
  const basketKey = room ? `${room.twistToken}:${room.round}` : "";
  const [seenBasket, setSeenBasket] = useState(basketKey);
  if (mounted && room && seenBasket !== basketKey) {
    setSeenBasket(basketKey);
    setSelected([]);
  }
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
      setBurst(null);
      return;
    }
    setBurst(lastKey.endsWith(":skip") ? "skip" : "buying");
    const timer = window.setTimeout(() => setBurst(null), 2600);
    return () => window.clearTimeout(timer);
  }, [lastKey]);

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
  const display = lang === "en" ? "font-display" : "font-sans";
  const mode: StageMode = burst ?? (match.phase === "shopping" ? "approach" : "wallet");
  const canPick = seat === "customer" && match.status === "playing";

  function toggleItem(id: ItemId) {
    if (!canPick || match.owned.includes(id)) return;
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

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
        <main className="grid min-h-0 flex-1 grid-cols-[clamp(200px,26vw,380px)_minmax(0,1fr)_clamp(200px,26vw,380px)] gap-3 px-3 pb-3">
          {playerId ? (
            <OwnerPanel room={match} isOwner={seat === "owner"} playerId={playerId} />
          ) : (
            <div className="hard-card bg-white" />
          )}
          <div className="relative h-full min-h-0">
            <MarketStage
              room={match}
              mode={mode}
              selected={selected}
              canPick={canPick}
              onToggle={toggleItem}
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
            <CustomerPanel
              room={match}
              isCustomer={seat === "customer"}
              playerId={playerId}
              selected={selected}
              onToggle={toggleItem}
            />
          ) : (
            <div className="hard-card bg-white" />
          )}
        </main>
      )}
      {booted && !seat ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#FFF6E5] p-4">
          <div className="hard-card w-full max-w-md bg-white p-6">
            <h2 className={`${display} text-[28px]`}>{t.joinThis}</h2>
            <p className="mt-1 text-lg font-bold">
              {t.roomCode} {match.code}
            </p>
            {joinError ? <p className="mt-3 text-lg font-bold text-[#B42318]">{messageFor(joinError, t)}</p> : null}
            <div className="mt-4 grid gap-2">
              <button
                type="button"
                className="press font-display h-16 rounded-full bg-[#1B5E3B] text-[22px] font-bold text-white"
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
                className="press font-display h-16 rounded-full bg-[#E6DCF8] text-[22px] font-bold text-[#143028]"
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
