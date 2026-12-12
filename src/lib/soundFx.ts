type Listener = () => void;

let ctx: AudioContext | null = null;
let muted = false;
const listeners = new Set<Listener>();

export function isMuted(): boolean {
  return muted;
}

export function setMuted(next: boolean): void {
  muted = next;
  try {
    localStorage.setItem("skillbridge-muted", next ? "1" : "0");
  } catch {
    /* private mode */
  }
  listeners.forEach((fn) => fn());
}

export function hydrateMute(): void {
  try {
    muted = localStorage.getItem("skillbridge-muted") === "1";
  } catch {
    muted = false;
  }
  listeners.forEach((fn) => fn());
}

export function subscribeMute(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function audio(): AudioContext | null {
  if (muted || typeof window === "undefined") return null;
  const AC = window.AudioContext;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(
  freq: number,
  start: number,
  dur: number,
  type: OscillatorType,
  gain: number,
  slideTo?: number,
): void {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t0 = ac.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo && slideTo > 0) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.02, dur * 0.3));
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp);
  amp.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

export function playPop(): void {
  tone(640, 0, 0.07, "sine", 0.06, 920);
}

export function playChaChing(): void {
  tone(880, 0, 0.1, "triangle", 0.07);
  tone(1320, 0.07, 0.16, "triangle", 0.06);
}

export function playClink(): void {
  tone(1480, 0, 0.07, "sine", 0.05, 1960);
  tone(2340, 0.05, 0.12, "sine", 0.035);
}

export function playBoing(): void {
  tone(240, 0, 0.26, "square", 0.04, 80);
}

export function playFanfare(): void {
  tone(523, 0, 0.14, "triangle", 0.06);
  tone(659, 0.12, 0.14, "triangle", 0.06);
  tone(784, 0.24, 0.26, "triangle", 0.07);
}

export function bindButtonPops(): () => void {
  if (typeof document === "undefined") return () => {};
  const onPointer = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest("button")) playPop();
  };
  document.addEventListener("pointerdown", onPointer);
  return () => document.removeEventListener("pointerdown", onPointer);
}
