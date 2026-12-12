"use client";

import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import { getPlayerId, rememberSeat, type Seat } from "@/lib/session";
import { HeaderBar } from "./HeaderBar";
import { useI18n } from "./LanguageProvider";

export function Lobby() {
  const { lang, t } = useI18n();
  const router = useRouter();
  const createRoom = useMutation(api.rooms.createRoom);
  const joinRoom = useMutation(api.rooms.joinRoom);
  const [createSeat, setCreateSeat] = useState<Seat>("owner");
  const [joinSeat, setJoinSeat] = useState<Seat>("customer");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState<"create" | "join" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const display = lang === "en" ? "font-display" : "font-sans";

  async function create() {
    setPending("create");
    setError(null);
    try {
      const playerId = getPlayerId();
      const result = await createRoom({ playerId, role: createSeat });
      rememberSeat(result.code, createSeat);
      router.push(`/room/${result.code}`);
    } catch {
      setError(t.notFound);
      setPending(null);
    }
  }

  async function join() {
    setPending("join");
    setError(null);
    try {
      const playerId = getPlayerId();
      const result = await joinRoom({ code, playerId, role: joinSeat });
      if (!result.ok) {
        setError(messageFor(result.error, t));
        setPending(null);
        return;
      }
      rememberSeat(code, joinSeat);
      router.push(`/room/${code.toUpperCase()}`);
    } catch {
      setError(t.notFound);
      setPending(null);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <HeaderBar />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-6 px-4 py-8">
        <div className="max-w-2xl">
          <p className="text-lg font-bold">Chiang Mai</p>
          <h2 className={`${display} text-5xl leading-tight`}>{t.brand}</h2>
          <p className="mt-3 max-w-xl text-lg leading-[1.6]">{t.lobbyLead}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <section className="hard-card bg-white p-5">
            <h3 className={`${display} text-[28px]`}>{t.createRoom}</h3>
            <p className="mt-1 text-lg">{t.pickRole}</p>
            <RolePicker value={createSeat} onChange={setCreateSeat} ownerLabel={t.bizOwner} customerLabel={t.customerRole} />
            <button
              type="button"
              disabled={pending !== null}
              onClick={() => void create()}
              className="press font-display mt-4 h-16 w-full rounded-full bg-[#1B5E3B] text-[22px] font-bold text-white"
            >
              {t.createRoom}
            </button>
          </section>
          <section className="hard-card bg-white p-5">
            <h3 className={`${display} text-[28px]`}>{t.joinRoom}</h3>
            <p className="mt-1 text-lg">{t.pickRole}</p>
            <input
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4))}
              placeholder={t.codePlaceholder}
              aria-label={t.roomCode}
              maxLength={4}
              className="font-display mt-4 w-full rounded-2xl border-2 border-[#143028] bg-[#FFF6E5] px-4 py-3 text-center text-[28px] font-bold outline-none"
            />
            <RolePicker value={joinSeat} onChange={setJoinSeat} ownerLabel={t.bizOwner} customerLabel={t.customerRole} />
            <button
              type="button"
              disabled={pending !== null || code.length !== 4}
              onClick={() => void join()}
              className="press font-display mt-4 h-16 w-full rounded-full bg-[#E6DCF8] text-[22px] font-bold text-[#143028]"
            >
              {t.joinRoom}
            </button>
          </section>
        </div>
        {error ? <p className="text-center text-lg font-bold text-[#B42318]">{error}</p> : null}
        <p className="hard-pill mx-auto w-fit px-4 py-1 text-base font-bold">{t.builtWith}</p>
      </main>
    </div>
  );
}

function RolePicker({
  value,
  onChange,
  ownerLabel,
  customerLabel,
}: {
  value: Seat;
  onChange: (seat: Seat) => void;
  ownerLabel: string;
  customerLabel: string;
}) {
  return (
    <div className="mt-4 grid grid-cols-2 gap-2" role="group">
      <button
        type="button"
        aria-pressed={value === "owner"}
        onClick={() => onChange("owner")}
        className={`rounded-2xl border-2 border-[#143028] px-3 py-3 text-lg font-bold ${value === "owner" ? "bg-[#1B5E3B] text-white" : "bg-[#E6DCF8]"}`}
      >
        {ownerLabel}
      </button>
      <button
        type="button"
        aria-pressed={value === "customer"}
        onClick={() => onChange("customer")}
        className={`rounded-2xl border-2 border-[#143028] px-3 py-3 text-lg font-bold ${value === "customer" ? "bg-[#E6DCF8] text-[#143028]" : "bg-[#F3ECFF]"}`}
      >
        {customerLabel}
      </button>
    </div>
  );
}

function messageFor(error: string | null, t: { roleTaken: string; notFound: string; badCode: string }): string {
  if (error === "role_taken") return t.roleTaken;
  if (error === "bad_code") return t.badCode;
  return t.notFound;
}
