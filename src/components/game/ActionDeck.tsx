"use client";

import { useMutation } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { Doc } from "../../../convex/_generated/dataModel";
import { ICE_PROFIT_GOAL, ICE_SAVINGS_GOAL, SCOOP_BATCHES, type Perk, type Reason } from "@/lib/gameTypes";
import { counterTotal, salePrice, stockingCost, unitCost } from "@/lib/roundEngine";
import { formatBaht } from "@/lib/gameEngine";
import { CoachChat } from "../CoachChat";
import { MoneyText } from "../MoneyText";
import { useI18n } from "../LanguageProvider";

type Room = Doc<"rooms">;

export function ActionDeck({
  role,
  room,
  playerId,
  isYou,
  eventLeftMs,
}: {
  role: "owner" | "customer";
  room: Room;
  playerId: string;
  isYou: boolean;
  eventLeftMs: number;
}) {
  const { lang } = useI18n();
  const ice = room.ice;
  const price = ice?.price ?? 25;
  const scoops = ice?.scoops ?? 0;
  const th = lang === "th";
  if (role === "owner") {
    return (
      <OwnerDeck
        room={room}
        playerId={playerId}
        isYou={isYou}
        eventLeftMs={eventLeftMs}
        th={th}
        menu={price}
        stocked={scoops}
      />
    );
  }
  return <CustomerDeck room={room} playerId={playerId} isYou={isYou} th={th} menu={price} stocked={scoops} />;
}

function OwnerDeck({
  room,
  playerId,
  isYou,
  eventLeftMs,
  th,
  menu,
  stocked,
}: {
  room: Room;
  playerId: string;
  isYou: boolean;
  eventLeftMs: number;
  th: boolean;
  menu: number;
  stocked: number;
}) {
  const submit = useMutation(api.ice.submitOwnerPlan);
  const reply = useMutation(api.ice.submitOwnerReply);
  const canPlan = isYou && room.status === "playing" && room.phase === "pricing" && eventLeftMs <= 0;
  const [scoops, setScoops] = useState<5 | 10 | 15>(10);
  const [price, setPrice] = useState(25);
  const [perk, setPerk] = useState<Perk>("sample");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(10);
  const costEach = unitCost(room.twist.costDelta, perk);
  const cost = stockingCost(scoops, room.twist.costDelta, perk);
  const each = salePrice(price, perk) - costEach;
  const waiting = !isYou;

  useEffect(() => {
    if (room.phase !== "bargain") return;
    setSeconds(10);
    const timer = window.setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000);
    const expire = window.setTimeout(() => {
      if (isYou) void reply({ code: room.code, playerId, reply: "decline" });
    }, 10000);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(expire);
    };
  }, [room.phase, room.round, room.code, playerId, isYou, reply]);

  async function openCart() {
    if (!canPlan || pending || cost > room.ownerCash) return;
    setPending(true);
    setError(null);
    try {
      const result = await submit({ code: room.code, playerId, scoops, price, perk });
      if (!result.ok) setError(th ? "เงินสดไม่พอสำหรับน้ำแข็งชุดนี้" : "Not enough cash for this ice.");
    } finally {
      setPending(false);
    }
  }

  async function answer(kind: "accept" | "counter" | "decline") {
    if (pending) return;
    setPending(true);
    try {
      await reply({ code: room.code, playerId, reply: kind });
    } finally {
      setPending(false);
    }
  }

  const offer = room.ice?.offerPrice ?? 0;
  const offerScoops = room.ice?.offerScoops ?? 1;
  const counter = counterTotal(menu, offer, offerScoops);
  const perks: { id: Perk; en: string; th: string }[] = [
    { id: "sample", en: "Free Sample Spoon", th: "ช้อนชิมฟรี" },
    { id: "bulk_ice", en: "Bulk Ice Deal", th: "น้ำแข็งยกแพ็ก" },
    { id: "flash_sale", en: "Flash Sale Sign", th: "ป้ายลดด่วน" },
  ];

  return (
    <section className="soft-card flex h-full min-h-0 flex-col overflow-hidden">
      {waiting ? <p className="shrink-0 bg-[#F3EEFF] px-3 py-1.5 text-center text-sm font-bold text-[#4C3B88]">{th ? "ตาของเพื่อน" : "Partner's turn"}</p> : null}
      <div className={`flex min-h-0 flex-1 flex-col ${waiting ? "pointer-events-none" : ""}`}>
        <div className="shrink-0 bg-[#F3EEFF] px-3 py-2">
          <h2 className="font-serif text-xl leading-none text-[#4C3B88]">{th ? "เจ้าของร้าน" : "Biz Owner"}</h2>
          <p className="mt-1 text-sm font-bold">
            {th ? "เงินสด" : "Cash"} <MoneyText value={formatBaht(room.ownerCash)} className="font-display text-lg" />
            {" · "}
            {th ? "กำไร" : "Profit"} <MoneyText value={`${formatBaht(room.ownerProfit)}/${formatBaht(ICE_PROFIT_GOAL)}`} className="font-display text-lg" />
          </p>
          <p className="text-sm font-bold leading-tight text-[#4C3B88]">
            {th ? "เป้าหมาย: กำไร ฿80 ใน 5 รอบ โดยไม่ซื้อน้ำแข็งจนละลาย!" : "Goal: Earn ฿80 profit in 5 rounds without buying ice that melts!"}
          </p>
        </div>
        {room.phase === "bargain" && room.ice?.offerReason ? (
          <div className="shrink-0 space-y-1.5 px-3 py-2">
            <p className="text-sm font-bold">{th ? `ข้อเสนอ ฿${offer} / ${offerScoops} สกู๊ป · ${seconds}s` : `Offer ฿${offer} for ${offerScoops} · ${seconds}s`}</p>
            <button type="button" className="btn-mint h-10 w-full text-sm font-bold" disabled={!isYou || pending} onClick={() => void answer("accept")}>{th ? "รับข้อเสนอ" : "Accept Offer"}</button>
            <button type="button" className="btn-primary h-10 w-full text-sm font-bold" disabled={!isYou || pending} onClick={() => void answer("counter")}>{th ? `เสนอกลับ ฿${counter}` : `Counter ฿${counter}`}</button>
            <button type="button" className="btn-chip h-10 w-full text-sm font-bold" disabled={!isYou || pending} onClick={() => void answer("decline")}>{th ? "ปฏิเสธสุภาพ" : "Politely Decline"}</button>
          </div>
        ) : null}
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-2">
          {eventLeftMs > 0 ? (
            <p className="rounded-2xl bg-[#FFF4EC] px-3 py-2 text-sm font-bold">{th ? `เหตุการณ์วันนี้ ${Math.ceil(eventLeftMs / 1000)} วิ` : `Today's event ${Math.ceil(eventLeftMs / 1000)}s`}</p>
          ) : null}
          {room.phase === "bargain" ? null : (
            <>
              <p className="text-sm font-bold">{th ? "ซื้อวัตถุดิบ" : "Buy Ingredients"}</p>
              <div className="grid grid-cols-3 gap-1.5">
                {SCOOP_BATCHES.map((batch) => (
                  <button key={batch} type="button" disabled={!canPlan} onClick={() => setScoops(batch)} className={`rounded-2xl px-1 py-1.5 text-xs font-bold leading-tight ${scoops === batch ? "bg-[#7C69C4] text-white" : "btn-chip"}`}>
                    {batch} {th ? "สกู๊ป" : "scoops"}
                    <span className="block">-{formatBaht(stockingCost(batch, room.twist.costDelta, perk))}</span>
                  </button>
                ))}
              </div>
              <label className="block text-sm font-bold">
                {th ? "ราคาเมนู" : "Menu price"} {formatBaht(price)}
                <input className="mt-1 w-full" type="range" min={15} max={50} step={5} value={price} disabled={!canPlan} onChange={(event) => setPrice(Number(event.target.value))} />
              </label>
              <p className={`text-sm font-bold ${each < 0 ? "text-[#B42318]" : "text-[#0F9D7A]"}`}>
                {th ? "กำไรต่อสกู๊ป" : "Profit / scoop"} {formatBaht(each)}
              </p>
              <div className="grid gap-1.5">
                {perks.map((card) => (
                  <button key={card.id} type="button" disabled={!canPlan} onClick={() => setPerk(card.id)} className={`rounded-2xl px-3 py-1.5 text-left text-sm font-bold ${perk === card.id ? "bg-[#7C69C4] text-white" : "bg-white ring-1 ring-[#E2D9FA]"}`}>
                    {th ? card.th : card.en}
                  </button>
                ))}
              </div>
              {error ? <p className="text-sm font-bold text-[#B42318]">{error}</p> : null}
            </>
          )}
        </div>
        <div className="shrink-0 px-3 pb-2">
          <button type="button" disabled={!canPlan || pending || cost > room.ownerCash} onClick={() => void openCart()} className={`font-display h-11 w-full text-base font-bold ${room.phase === "shopping" ? "btn-chip btn-wait" : "btn-primary"}`}>
            {room.phase === "shopping" ? (th ? "รอลูกค้า..." : "Waiting for Customer...") : room.phase === "bargain" ? (th ? "กำลังต่อรอง" : "Bargaining") : th ? "🍦 เปิดรถเข็น" : "🍦 Open Cart"}
          </button>
        </div>
        <CoachChat role="owner" room={room} locked={!isYou} compact />
      </div>
      <span className="sr-only">{stocked}{menu}</span>
    </section>
  );
}

function CustomerDeck({
  room,
  playerId,
  isYou,
  th,
  menu,
  stocked,
}: {
  room: Room;
  playerId: string;
  isYou: boolean;
  th: boolean;
  menu: number;
  stocked: number;
}) {
  const submit = useMutation(api.ice.submitCustomerChoice);
  const stallOpen = isYou && room.status === "playing" && room.phase === "shopping" && stocked > 0;
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bargaining, setBargaining] = useState(false);
  const [reason, setReason] = useState<Reason>("allowance");
  const [two, setTwo] = useState(false);
  const tagged = salePrice(menu, room.ice?.perk ?? null);
  const offer = two ? Math.max(20, tagged * 2 - 15) : Math.max(10, tagged - 10);
  const waiting = !isYou;
  const stars = "★".repeat(Math.min(5, room.ice?.happiness ?? 0)) || "☆";

  async function send(action: "buy" | "save" | "bargain") {
    if (!stallOpen || pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await submit({
        code: room.code,
        playerId,
        action,
        offerPrice: action === "bargain" ? offer : undefined,
        offerScoops: action === "bargain" ? (two ? 2 : 1) : undefined,
        reason: action === "bargain" ? reason : undefined,
      });
      if (!result.ok) setError(th ? "เงินในกระเป๋าไม่พอ" : "Not enough in the wallet");
    } finally {
      setPending(false);
    }
  }

  const reasons: { id: Reason; en: string; th: string }[] = [
    { id: "regular", en: "I'm a regular!", th: "ฉันเป็นลูกค้าประจำ!" },
    { id: "rain", en: "It's about to rain!", th: "ฝนใกล้จะตก!" },
    { id: "allowance", en: "That's all my allowance!", th: "นี่คือเงินค่าขนมทั้งหมด!" },
  ];

  return (
    <section className="soft-card flex h-full min-h-0 flex-col overflow-hidden">
      {waiting ? <p className="shrink-0 bg-[#ECFBF4] px-3 py-1.5 text-center text-sm font-bold text-[#0F6E56]">{th ? "ตาของเพื่อน" : "Partner's turn"}</p> : null}
      <div className={`flex min-h-0 flex-1 flex-col ${waiting ? "pointer-events-none" : ""}`}>
        <div className="shrink-0 bg-[#ECFBF4] px-3 py-2">
          <h2 className="font-serif text-xl leading-none text-[#0F6E56]">{th ? "ลูกค้า" : "Customer"}</h2>
          <p className="mt-1 text-sm font-bold">
            {th ? "กระเป๋า" : "Wallet"} <MoneyText value={formatBaht(room.customerWallet)} className="font-display text-lg" />
            {" · "}
            {formatBaht(room.customerSavings)}/{formatBaht(ICE_SAVINGS_GOAL)} {stars}
          </p>
          <p className="text-sm font-bold leading-tight text-[#0F6E56]">
            {th ? "เป้าหมาย: ออม ฿60 ซื้อของเล่นหุ่นยนต์ ไอศกรีมเป็นของอยากได้" : "Goal: Save ฿60 for a robot toy. Ice cream is a want!"}
          </p>
        </div>
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-2">
          {room.phase !== "shopping" ? (
            <p className="rounded-2xl bg-[#FFF4EC] px-3 py-2 text-center text-sm font-bold leading-snug">
              {room.phase === "bargain" ? (th ? "รอเจ้าของตอบข้อเสนอ..." : "Waiting for the owner to answer...") : th ? "⏳ รอเจ้าของเปิดรถเข็น..." : "⏳ Waiting for the owner to open the cart..."}
            </p>
          ) : null}
          <button type="button" disabled={!stallOpen || pending || room.customerWallet < tagged} onClick={() => void send("buy")} className="w-full rounded-2xl bg-white px-3 py-2 text-left ring-1 ring-[#E2D9FA]">
            <span className="block text-sm font-bold">{th ? "🍦 ซื้อตามป้าย" : "🍦 Deal! Buy at menu"}</span>
            <span className="font-display text-lg font-bold">{formatBaht(tagged)}</span>
          </button>
          <button type="button" disabled={!stallOpen || pending} onClick={() => setBargaining((value) => !value)} className="w-full rounded-2xl bg-white px-3 py-2 text-left ring-1 ring-[#E2D9FA]">
            <span className="block text-sm font-bold">{th ? "🤝 ต่อราคา" : "🤝 Bargain!"}</span>
            <span className="text-sm">{th ? `ขอ ฿${offer} แทน ฿${tagged}` : `Would you take ฿${offer} instead of ฿${tagged}?`}</span>
          </button>
          {bargaining && stallOpen ? (
            <div className="grid gap-1.5">
              <button type="button" className={`rounded-full px-3 py-1 text-sm font-bold ${two ? "btn-chip" : "bg-[#7C69C4] text-white"}`} onClick={() => setTwo(false)}>{th ? "1 สกู๊ป" : "1 scoop"}</button>
              <button type="button" className={`rounded-full px-3 py-1 text-sm font-bold ${two ? "bg-[#7C69C4] text-white" : "btn-chip"}`} onClick={() => setTwo(true)}>{th ? "2 สกู๊ป" : "2 scoops"}</button>
              {reasons.map((card) => (
                <button key={card.id} type="button" onClick={() => setReason(card.id)} className={`rounded-2xl px-3 py-1.5 text-left text-sm font-bold ${reason === card.id ? "bg-[#0F9D7A] text-white" : "btn-chip"}`}>
                  {th ? card.th : card.en}
                </button>
              ))}
              <button type="button" className="btn-primary h-10 text-sm font-bold" disabled={pending} onClick={() => void send("bargain")}>{th ? "ส่งข้อเสนอ" : "Send offer"}</button>
            </div>
          ) : null}
          {error ? <p className="text-sm font-bold text-[#B42318]">{error}</p> : null}
        </div>
        <div className="shrink-0 px-3 pb-2">
          <button type="button" disabled={!stallOpen || pending || room.customerWallet <= 0} onClick={() => void send("save")} className="btn-mint font-display h-11 w-full text-base font-bold">
            {th ? "💰 เดินไปออม" : "💰 Save My Cash"}
          </button>
        </div>
        <CoachChat role="customer" room={room} locked={!isYou} compact />
      </div>
    </section>
  );
}
