"use client";

import { useEffect, useRef } from "react";
import { customerWins, formatBaht, ownerWins, type ItemId } from "@/lib/gameEngine";
import type { Doc } from "../../convex/_generated/dataModel";
import { playBoing, playChaChing, playClink, playFanfare } from "@/lib/soundFx";
import { useI18n } from "./LanguageProvider";

type Room = Doc<"rooms">;
export type StageMode = "wallet" | "approach" | "buying" | "skip";

type TouristState = "walk" | "love" | "frown" | "away";
type Tourist = {
  x: number;
  shirt: string;
  state: TouristState;
  timer: number;
  reacted: boolean;
  bob: number;
};
type Bit = { x: number; y: number; vx: number; vy: number; life: number; spark: boolean };
type Arc = { kind: "sale" | "save"; p: number };

const SHIRTS = ["#F2A3C7", "#8FD0C5", "#F6C56B", "#9BB6F2", "#E7A0E0"];

function priceTier(prices: Room["prices"]): "bargain" | "fair" | "trap" {
  const score =
    (prices.cotton_tee - 60) / 60 +
    (prices.classic_elephant_pants - 80) / 80 +
    (prices.tiedye_elephant_pants - 100) / 100;
  if (score < 0.55) return "bargain";
  if (score < 2) return "fair";
  return "trap";
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawBubble(ctx: CanvasRenderingContext2D, x: number, y: number, text: string) {
  ctx.save();
  ctx.font = '700 15px Fredoka, "Noto Sans Thai", sans-serif';
  const width = Math.min(220, ctx.measureText(text).width + 22);
  const height = 30;
  roundRect(ctx, x - width / 2, y - height / 2, width, height, 14);
  ctx.fillStyle = "rgba(255,250,244,0.96)";
  ctx.fill();
  ctx.strokeStyle = "rgba(124,105,196,0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#3A3158";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 1, width - 12);
  ctx.restore();
}

function drawCoin(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const glow = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2);
  glow.addColorStop(0, "rgba(255, 214, 102, 0.9)");
  glow.addColorStop(1, "rgba(255, 214, 102, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#F6C445";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#C9891A";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#FFF8DE";
  ctx.font = `700 ${Math.max(10, r)}px Fredoka, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("฿", x, y + 1);
}

export function MarketGameCanvas({ room, mode }: { room: Room; mode: StageMode }) {
  const { lang, t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const roomRef = useRef(room);
  const modeRef = useRef(mode);
  const langRef = useRef(lang);
  const copyRef = useRef(t);
  roomRef.current = room;
  modeRef.current = mode;
  langRef.current = lang;
  copyRef.current = t;

  const wonRef = useRef(false);
  useEffect(() => {
    const won = ownerWins(room.ownerProfit) || customerWins(room.owned as ItemId[], room.customerSavings);
    if (won && !wonRef.current) playFanfare();
    wonRef.current = won;
  }, [room.ownerProfit, room.customerSavings, room.owned]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stars = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.48,
      phase: Math.random() * Math.PI * 2,
      r: 0.7 + Math.random() * 1.5,
    }));
    const tourists: Tourist[] = [];
    const bits: Bit[] = [];
    const arcs: Arc[] = [];
    let spawn = 0.4;
    let piggy = 0;
    let last = performance.now();
    let prevMode: StageMode | "" = "";
    let raf = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, parent.clientWidth);
      const height = Math.max(1, parent.clientHeight);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const frame = (now: number) => {
      const dt = reduce ? 0.016 : Math.min(0.05, (now - last) / 1000);
      last = now;
      const time = reduce ? 0 : now / 1000;
      const live = roomRef.current;
      const liveMode = modeRef.current;
      const copy = copyRef.current;
      const width = parent.clientWidth;
      const height = parent.clientHeight;

      if (liveMode !== prevMode) {
        if (liveMode === "buying") {
          arcs.push({ kind: "sale", p: 0 });
          playChaChing();
        }
        if (liveMode === "skip") {
          arcs.push({ kind: "save", p: 0 });
          piggy = 1;
          playClink();
        }
        prevMode = liveMode;
      }

      const open = live.status === "playing" && live.phase === "shopping";
      const tier = priceTier(live.prices);
      spawn += dt;
      if (!reduce && spawn >= 1.5 && tourists.length < 7) {
        spawn = 0;
        tourists.push({
          x: -0.12,
          shirt: SHIRTS[tourists.length % SHIRTS.length] ?? "#F2A3C7",
          state: "walk",
          timer: 0,
          reacted: false,
          bob: Math.random() * Math.PI * 2,
        });
      }

      for (const tourist of tourists) {
        tourist.bob += dt * 8;
        if (tourist.state === "walk") {
          tourist.x += dt * 0.15;
          if (open && !tourist.reacted && tourist.x >= 0.42) {
            tourist.reacted = true;
            if (tier === "trap") {
              tourist.state = "frown";
              tourist.timer = 0.75;
              playBoing();
            } else {
              tourist.state = "love";
              tourist.timer = 0.85;
              playChaChing();
              for (let i = 0; i < 6; i += 1) {
                bits.push({
                  x: 0.5 + (Math.random() - 0.5) * 0.06,
                  y: 0.5,
                  vx: (Math.random() - 0.5) * 0.04,
                  vy: -0.12 - Math.random() * 0.08,
                  life: 1,
                  spark: false,
                });
              }
            }
          }
        } else if (tourist.state === "love" || tourist.state === "frown") {
          tourist.timer -= dt;
          if (tourist.timer <= 0) tourist.state = tourist.state === "frown" ? "away" : "walk";
        } else {
          tourist.x -= dt * 0.18;
        }
      }
      for (let i = tourists.length - 1; i >= 0; i -= 1) {
        const tourist = tourists[i];
        if (!tourist) continue;
        if (tourist.x > 1.2 || tourist.x < -0.2) tourists.splice(i, 1);
      }

      for (const bit of bits) {
        bit.x += bit.vx * dt;
        bit.y += bit.vy * dt;
        bit.vy += dt * 0.05;
        bit.life -= dt * 0.65;
      }
      for (let i = bits.length - 1; i >= 0; i -= 1) {
        if ((bits[i]?.life ?? 0) <= 0) bits.splice(i, 1);
      }

      for (const arc of arcs) arc.p += dt / 0.72;
      for (let i = arcs.length - 1; i >= 0; i -= 1) {
        const arc = arcs[i];
        if (!arc || arc.p < 1) continue;
        const end = arc.kind === "save" ? { x: 0.56, y: 0.78 } : { x: 0.5, y: 0.46 };
        for (let n = 0; n < 8; n += 1) {
          bits.push({
            x: end.x,
            y: end.y,
            vx: Math.cos((n / 8) * Math.PI * 2) * 0.08,
            vy: Math.sin((n / 8) * Math.PI * 2) * 0.08,
            life: 0.7,
            spark: true,
          });
        }
        arcs.splice(i, 1);
      }
      if (piggy > 0) piggy = Math.max(0, piggy - dt * 0.7);

      paint(ctx, width, height, time, {
        stars,
        tourists,
        bits,
        arcs,
        piggy,
        room: live,
        mode: liveMode,
        bubble:
          (liveMode === "buying" || liveMode === "skip") && live.lastRound
            ? `${live.lastRound.profitDelta < 0 ? "" : "+"}${formatBaht(live.lastRound.profitDelta)}!`
            : live.phase === "shopping"
              ? copy.openBubble
              : copy.pricingBubble,
        love: copy.loveIt,
        frown: copy.walkAway,
      });
      raf = requestAnimationFrame(frame);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(parent);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, []);

  const result = mode === "buying" || mode === "skip";
  const step = result ? 3 : room.phase === "shopping" ? 2 : 1;
  const banner = step === 3 ? t.turnResult : step === 2 ? t.turnCustomer : t.turnOwner;
  const pct = Math.round((room.twist.demandMultiplier - 1) * 100);
  const traffic = pct === 0 ? t.steadyCrowd : `${pct > 0 ? "+" : ""}${pct}% ${t.touristsWord}`;
  const headline = room.news?.title ?? (lang === "th" ? room.twist.titleTh : room.twist.titleEn);
  const night = result ? room.lastRound : null;
  const bannerTone =
    step === 2 ? "border-[#3dbe9a]" : step === 3 ? "border-[#F6C445]" : "border-[#C4B5FD]";

  return (
    <section className="soft-card relative h-full min-h-0 overflow-hidden" aria-label={lang === "th" ? "ตลาดกลางคืนเชียงใหม่" : "Chiang Mai night market"}>
      <canvas ref={canvasRef} className="block h-full w-full" />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-center gap-2 px-3 pt-3">
        <p
          role="status"
          aria-live="polite"
          className={`w-full rounded-2xl border-2 bg-[#1B1433]/82 px-3 py-2 text-center text-base font-bold leading-snug text-white shadow-[0_8px_24px_rgba(20,12,40,0.28)] backdrop-blur-md sm:text-lg ${bannerTone} ${lang === "th" ? "font-sans" : "font-display"}`}
        >
          {banner}
        </p>
        {night ? (
          <p className="w-full rounded-2xl bg-[#1B1433]/75 px-3 py-1.5 text-center text-sm font-bold leading-snug text-[#F6C445] backdrop-blur-md sm:text-base">
            {formatBaht(night.revenue)} − {formatBaht(night.stockingCost)} = {formatBaht(night.profitDelta)}
            {" · "}
            {t.walletWord} {formatBaht(night.customerWallet)} · {t.jarWord} {formatBaht(night.customerSavings)}
          </p>
        ) : null}
        <div className="pointer-events-auto flex w-full max-w-full items-center gap-2 rounded-full bg-[#1B1433]/78 px-3 py-1.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(20,12,40,0.25)] backdrop-blur-md">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${room.news ? "bg-[#3dbe9a]" : "bg-[#F6C445]"}`} aria-hidden />
          <span className="shrink-0">{t.newsLive}</span>
          <span className="min-w-0 truncate">{headline}</span>
          <span className="shrink-0 text-[#F6C445]">{traffic}</span>
          {room.news ? (
            <a href={room.news.url} target="_blank" rel="noopener noreferrer" className="shrink-0 underline">
              {t.source} ↗
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function paint(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  scene: {
    stars: { x: number; y: number; phase: number; r: number }[];
    tourists: Tourist[];
    bits: Bit[];
    arcs: Arc[];
    piggy: number;
    room: Room;
    mode: StageMode;
    bubble: string;
    love: string;
    frown: string;
  },
) {
  ctx.clearRect(0, 0, w, h);
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, "#231B4A");
  sky.addColorStop(0.55, "#493B85");
  sky.addColorStop(1, "#F4B982");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  for (const star of scene.stars) {
    const alpha = 0.35 + Math.sin(time * 2.2 + star.phase) * 0.35;
    ctx.fillStyle = `rgba(255, 244, 220, ${alpha})`;
    ctx.beginPath();
    ctx.arc(star.x * w, star.y * h, star.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const sway = Math.sin(time * 1.15) * 10;
  ctx.strokeStyle = "rgba(255, 214, 140, 0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.04, h * 0.16);
  ctx.quadraticCurveTo(w * 0.5, h * 0.1 + sway * 0.15, w * 0.96, h * 0.16);
  ctx.stroke();
  for (let i = 0; i < 7; i += 1) {
    const lx = w * (0.12 + i * 0.12);
    const ly = h * 0.2 + Math.sin(time * 1.4 + i) * 6 + sway * (i % 2 === 0 ? 0.4 : -0.2);
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 28);
    glow.addColorStop(0, "rgba(255, 196, 90, 0.85)");
    glow.addColorStop(1, "rgba(255, 196, 90, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i % 2 === 0 ? "#F6C445" : "#F08A3A";
    ctx.beginPath();
    ctx.ellipse(lx, ly, 11, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 248, 220, 0.8)";
    ctx.beginPath();
    ctx.ellipse(lx - 3, ly - 4, 3, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const streetTop = h * 0.58;
  const street = ctx.createLinearGradient(0, streetTop, 0, h);
  street.addColorStop(0, "#6B5344");
  street.addColorStop(1, "#3E2C38");
  ctx.fillStyle = street;
  ctx.fillRect(0, streetTop, w, h - streetTop);
  ctx.fillStyle = "rgba(255, 214, 170, 0.16)";
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 14; col += 1) {
      const cx = ((col + (row % 2) * 0.5) / 14) * w;
      const cy = streetTop + 18 + row * ((h - streetTop) / 5.4);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const stallX = w * 0.28;
  const stallW = w * 0.44;
  const stallY = h * 0.3;
  ctx.fillStyle = "#8A5A32";
  ctx.fillRect(stallX, stallY + h * 0.08, 14, h * 0.28);
  ctx.fillRect(stallX + stallW - 14, stallY + h * 0.08, 14, h * 0.28);
  for (let i = 0; i < 8; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? "#E25B4A" : "#F6E7A8";
    const stripeW = stallW / 8;
    ctx.beginPath();
    ctx.moveTo(stallX + i * stripeW, stallY + 18);
    ctx.lineTo(stallX + (i + 1) * stripeW, stallY + 18);
    ctx.quadraticCurveTo(stallX + (i + 0.5) * stripeW, stallY + 42, stallX + (i + 1) * stripeW, stallY + 18);
    ctx.lineTo(stallX + (i + 1) * stripeW, stallY);
    ctx.lineTo(stallX + i * stripeW, stallY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#C4A574";
  roundRect(ctx, stallX + 8, h * 0.5, stallW - 16, h * 0.08, 10);
  ctx.fill();
  const lamp = ctx.createRadialGradient(w * 0.5, h * 0.46, 4, w * 0.5, h * 0.46, w * 0.22);
  lamp.addColorStop(0, "rgba(255, 186, 96, 0.45)");
  lamp.addColorStop(1, "rgba(255, 186, 96, 0)");
  ctx.fillStyle = lamp;
  ctx.fillRect(stallX, stallY, stallW, h * 0.28);

  drawOwner(ctx, w * 0.5, h * 0.44, Math.min(w, h) * 0.07, Math.sin(time * 2) * 2);
  drawBubble(ctx, w * 0.5, h * 0.3, scene.bubble);

  for (const tourist of scene.tourists) {
    const tx = tourist.x * w;
    const ty = h * 0.74 + Math.sin(tourist.bob) * (tourist.state === "walk" || tourist.state === "away" ? 3 : 0);
    drawPerson(ctx, tx, ty, 26, tourist.shirt, tourist.state === "away" ? -1 : 1);
    if (tourist.state === "love") drawBubble(ctx, tx, ty - 62, scene.love);
    if (tourist.state === "frown") drawBubble(ctx, tx, ty - 62, scene.frown);
  }

  const bounce = scene.piggy > 0 ? 1 + Math.sin(scene.piggy * 16) * scene.piggy * 0.14 : 1;
  drawPerson(ctx, w * 0.36, h * 0.78, 30, "#F3C7A5", 1);
  drawPiggy(ctx, w * 0.56, h * 0.8, 34 * bounce);

  for (const arc of scene.arcs) {
    const start = { x: w * 0.36, y: h * 0.7 };
    const end = arc.kind === "save" ? { x: w * 0.56, y: h * 0.76 } : { x: w * 0.5, y: h * 0.46 };
    const control = { x: (start.x + end.x) / 2, y: Math.min(start.y, end.y) - h * 0.16 };
    const p = Math.min(1, arc.p);
    const omt = 1 - p;
    const x = omt * omt * start.x + 2 * omt * p * control.x + p * p * end.x;
    const y = omt * omt * start.y + 2 * omt * p * control.y + p * p * end.y;
    drawCoin(ctx, x, y, 11);
  }

  for (const bit of scene.bits) {
    const alpha = Math.max(0, bit.life);
    ctx.globalAlpha = alpha;
    if (bit.spark) {
      ctx.fillStyle = "#FFF4C4";
      ctx.beginPath();
      ctx.arc(bit.x * w, bit.y * h, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawCoin(ctx, bit.x * w, bit.y * h, 8);
    }
    ctx.globalAlpha = 1;
  }
}

function drawOwner(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, bob: number) {
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = "#D7C4FA";
  ctx.beginPath();
  ctx.ellipse(-s * 0.62, 0, s * 0.38, s * 0.5, -0.5, 0, Math.PI * 2);
  ctx.ellipse(s * 0.62, 0, s * 0.38, s * 0.5, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#C3A6F0";
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.5, s * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#A888E0";
  ctx.lineWidth = s * 0.16;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(s * 0.08, s * 0.16);
  ctx.quadraticCurveTo(s * 0.5, s * 0.62, s * 0.12, s * 0.78);
  ctx.stroke();
  ctx.fillStyle = "#2A2148";
  ctx.beginPath();
  ctx.arc(-s * 0.16, -s * 0.04, s * 0.07, 0, Math.PI * 2);
  ctx.arc(s * 0.14, -s * 0.04, s * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPerson(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, shirt: string, dir: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.fillStyle = shirt;
  roundRect(ctx, -s * 0.42, -s * 0.15, s * 0.84, s * 0.7, s * 0.2);
  ctx.fill();
  ctx.fillStyle = "#F6D3B8";
  ctx.beginPath();
  ctx.arc(0, -s * 0.48, s * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3A3158";
  ctx.fillRect(-s * 0.22, -s * 0.72, s * 0.44, s * 0.16);
  ctx.fillStyle = "#2A2148";
  ctx.beginPath();
  ctx.arc(-s * 0.1, -s * 0.5, s * 0.04, 0, Math.PI * 2);
  ctx.arc(s * 0.1, -s * 0.5, s * 0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#6B4A32";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-s * 0.18, s * 0.55);
  ctx.lineTo(-s * 0.18, s * 0.95);
  ctx.moveTo(s * 0.18, s * 0.55);
  ctx.lineTo(s * 0.18, s * 0.95);
  ctx.stroke();
  ctx.restore();
}

function drawPiggy(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  const glow = ctx.createRadialGradient(0, 0, s * 0.2, 0, 0, s * 1.6);
  glow.addColorStop(0, "rgba(255, 214, 102, 0.55)");
  glow.addColorStop(1, "rgba(255, 214, 102, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, s * 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#F7B7C8";
  roundRect(ctx, -s * 0.7, -s * 0.85, s * 1.4, s * 1.5, s * 0.35);
  ctx.fill();
  ctx.fillStyle = "#E989A4";
  ctx.fillRect(-s * 0.28, -s * 0.95, s * 0.56, s * 0.16);
  ctx.fillStyle = "#FFF4C4";
  ctx.font = `700 ${Math.max(12, s * 0.45)}px Fredoka, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("฿", 0, s * 0.05);
  ctx.restore();
}
