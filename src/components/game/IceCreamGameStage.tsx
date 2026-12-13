"use client";

import { useEffect, useRef } from "react";
import type { CartLevel } from "@/lib/gameTypes";

export type StageLive = {
  level: CartLevel;
  weather: "sun" | "rain";
  phase: string;
  outcome: "deal" | "walk" | null;
  price: number;
  popup: string;
};

type Sprite = {
  x: number;
  y: number;
  setPosition: (x: number, y: number) => Sprite;
  setScale: (scale: number) => Sprite;
  setFlipX: (flip: boolean) => Sprite;
  setVisible: (visible: boolean) => Sprite;
  setY: (y: number) => Sprite;
};

type Block = {
  setVisible: (visible: boolean) => Block;
  setPosition: (x: number, y: number) => Block;
  setSize: (width: number, height: number) => Block;
  setFillStyle: (color: number, alpha?: number) => Block;
};

type Label = {
  setText: (text: string) => Label;
  setVisible: (visible: boolean) => Label;
  setPosition: (x: number, y: number) => Label;
};

type LiveScene = {
  owner: Sprite;
  customer: Sprite;
  cone: Sprite;
  rain: Block;
  lights: Block;
  neon: Block;
  jars: Block;
  cooler: Block;
  board: Label;
  bubble: Label;
  float: Label;
  customerX: number;
  flip: boolean;
  celebrate: number;
  popupY: number;
};

export function IceCreamGameStage({
  live,
  eventText,
  takeaway,
}: {
  live: StageLive;
  eventText: string | null;
  takeaway: string | null;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef(live);
  liveRef.current = live;

  useEffect(() => {
    const parent = hostRef.current;
    if (!parent) return;
    let destroyed = false;
    let game: { destroy: (removeCanvas: boolean) => void } | null = null;

    void import("phaser").then((mod) => {
      if (destroyed || !hostRef.current) return;
      const loaded = mod as { default?: typeof import("phaser") } & typeof import("phaser");
      const Phaser = loaded.default ?? loaded;
      const scene = {
        create(this: Phaser.Scene) {
          const g = this.add.graphics();
          const paint = (key: string, w: number, h: number, draw: (gfx: Phaser.GameObjects.Graphics) => void) => {
            g.clear();
            draw(g);
            g.generateTexture(key, w, h);
          };
          paint("sky", 8, 32, (gfx) => {
            gfx.fillStyle(0x7ec8f0, 1);
            gfx.fillRect(0, 0, 8, 16);
            gfx.fillStyle(0xf6e27a, 1);
            gfx.fillRect(0, 16, 8, 16);
          });
          paint("owner", 16, 24, (gfx) => {
            gfx.fillStyle(0xf2c14e, 1);
            gfx.fillRect(3, 0, 10, 3);
            gfx.fillStyle(0xf6d3b8, 1);
            gfx.fillRect(4, 3, 8, 7);
            gfx.fillStyle(0x3a3158, 1);
            gfx.fillRect(5, 5, 2, 2);
            gfx.fillRect(9, 5, 2, 2);
            gfx.fillStyle(0x5b8def, 1);
            gfx.fillRect(3, 10, 10, 8);
            gfx.fillStyle(0xfff6ee, 1);
            gfx.fillRect(6, 10, 4, 6);
            gfx.fillStyle(0x3a3158, 1);
            gfx.fillRect(4, 18, 3, 6);
            gfx.fillRect(9, 18, 3, 6);
          });
          paint("customer", 16, 24, (gfx) => {
            gfx.fillStyle(0x3a3158, 1);
            gfx.fillRect(4, 0, 8, 3);
            gfx.fillStyle(0xf6d3b8, 1);
            gfx.fillRect(4, 3, 8, 7);
            gfx.fillStyle(0x3a3158, 1);
            gfx.fillRect(5, 5, 2, 2);
            gfx.fillRect(9, 5, 2, 2);
            gfx.fillStyle(0xf28b9a, 1);
            gfx.fillRect(3, 10, 10, 8);
            gfx.fillStyle(0x3a3158, 1);
            gfx.fillRect(4, 18, 3, 6);
            gfx.fillRect(9, 18, 3, 6);
          });
          paint("cone", 8, 14, (gfx) => {
            gfx.fillStyle(0xfff6ee, 1);
            gfx.fillRect(1, 0, 6, 5);
            gfx.fillStyle(0xf2c14e, 1);
            gfx.fillRect(2, 5, 4, 3);
            gfx.fillRect(3, 8, 2, 6);
          });
          paint("palm", 16, 28, (gfx) => {
            gfx.fillStyle(0x2f6b3a, 1);
            gfx.fillRect(0, 0, 6, 4);
            gfx.fillRect(10, 0, 6, 4);
            gfx.fillRect(4, 3, 8, 5);
            gfx.fillStyle(0x8a5a32, 1);
            gfx.fillRect(7, 8, 2, 20);
          });
          paint("cart", 72, 48, (gfx) => {
            gfx.fillStyle(0xf28b9a, 1);
            gfx.fillRect(4, 0, 8, 8);
            gfx.fillStyle(0xfff6ee, 1);
            gfx.fillRect(12, 0, 8, 8);
            gfx.fillStyle(0xf28b9a, 1);
            gfx.fillRect(20, 0, 8, 8);
            gfx.fillStyle(0xfff6ee, 1);
            gfx.fillRect(28, 0, 8, 8);
            gfx.fillStyle(0xf28b9a, 1);
            gfx.fillRect(36, 0, 8, 8);
            gfx.fillStyle(0xfff6ee, 1);
            gfx.fillRect(44, 0, 8, 8);
            gfx.fillStyle(0xf28b9a, 1);
            gfx.fillRect(52, 0, 8, 8);
            gfx.fillStyle(0xfff6ee, 1);
            gfx.fillRect(60, 0, 8, 8);
            gfx.fillStyle(0xc4844a, 1);
            gfx.fillRect(6, 8, 60, 28);
            gfx.fillStyle(0xd7f4ff, 1);
            gfx.fillRect(12, 14, 48, 14);
            const tubs = [0xffb347, 0xfff8ee, 0xe07a3d, 0x6b3a2a];
            tubs.forEach((color, index) => {
              gfx.fillStyle(color, 1);
              gfx.fillRect(16 + index * 11, 17, 8, 8);
            });
            gfx.fillStyle(0x8a5a32, 1);
            gfx.fillRect(8, 36, 6, 12);
            gfx.fillRect(58, 36, 6, 12);
          });
          g.destroy();

          const sky = this.add.image(0, 0, "sky").setOrigin(0, 0);
          sky.setDisplaySize(this.scale.width, this.scale.height * 0.62);
          const street = this.add.rectangle(0, this.scale.height * 0.62, this.scale.width, this.scale.height * 0.38, 0xc4a574).setOrigin(0, 0);
          const cart = this.add.image(0, 0, "cart").setOrigin(0.5, 1);
          const owner = this.add.image(0, 0, "owner").setOrigin(0.5, 1);
          const customer = this.add.image(0, 0, "customer").setOrigin(0.5, 1);
          const cone = this.add.image(0, 0, "cone").setOrigin(0.5, 1).setVisible(false);
          const palmL = this.add.image(0, 0, "palm").setOrigin(0.5, 1);
          const palmR = this.add.image(0, 0, "palm").setOrigin(0.5, 1);
          const neon = this.add.rectangle(0, 0, 36, 8, 0x7cf4c4).setVisible(false);
          const jars = this.add.rectangle(0, 0, 28, 8, 0xf2c14e).setVisible(false);
          const cooler = this.add.rectangle(0, 0, 18, 16, 0x9ad7f5).setVisible(false);
          const lights = this.add.rectangle(0, 0, 80, 4, 0xfff1a8).setVisible(false);
          const rain = this.add.rectangle(0, 0, 4, 4, 0x7ea7d8, 0.01).setVisible(false);
          const board = this.add.text(0, 0, "", { fontFamily: "Fredoka, sans-serif", fontSize: "16px", color: "#3A3158" }).setOrigin(0.5);
          const bubble = this.add.text(0, 0, "", { fontFamily: "Fredoka, sans-serif", fontSize: "20px", color: "#3A3158", backgroundColor: "#fffaf4" }).setOrigin(0.5).setPadding(6, 4, 6, 4);
          const float = this.add.text(0, 0, "", { fontFamily: "Fredoka, sans-serif", fontSize: "20px", color: "#0F9D7A" }).setOrigin(0.5).setVisible(false);

          const state: LiveScene = {
            owner,
            customer,
            cone,
            rain,
            lights,
            neon,
            jars,
            cooler,
            board,
            bubble,
            float,
            customerX: 0.08,
            flip: false,
            celebrate: 0,
            popupY: 0.42,
          };
          this.registry.set("actors", { sky, street, cart, palmL, palmR, state });
        },
        update(this: Phaser.Scene, time: number) {
          const actors = this.registry.get("actors") as {
            sky: Phaser.GameObjects.Image;
            street: Phaser.GameObjects.Rectangle;
            cart: Phaser.GameObjects.Image;
            palmL: Phaser.GameObjects.Image;
            palmR: Phaser.GameObjects.Image;
            state: LiveScene;
          } | undefined;
          if (!actors) return;
          const w = this.scale.width;
          const h = this.scale.height;
          const liveNow = liveRef.current;
          const s = actors.state;
          actors.sky.setDisplaySize(w, h * 0.62);
          actors.street.setPosition(0, h * 0.62);
          actors.street.setSize(w, h * 0.38);
          actors.palmL.setPosition(w * 0.08, h * 0.66).setScale(3);
          actors.palmR.setPosition(w * 0.92, h * 0.66).setScale(3);
          actors.cart.setPosition(w * 0.5, h * 0.78).setScale(3);
          const bob = Math.sin(time / 280) * 2;
          s.owner.setScale(3);
          s.owner.setPosition(w * 0.5, h * 0.58 + bob);
          const want =
            liveNow.outcome === "deal" ? 0.82 : liveNow.outcome === "walk" ? -0.12 : liveNow.phase === "pricing" || liveNow.phase === "lobby" ? 0.12 : 0.34;
          s.customerX += (want - s.customerX) * 0.04;
          s.flip = want < s.customerX;
          s.customer.setScale(3);
          s.customer.setPosition(w * s.customerX, h * 0.9);
          s.customer.setFlipX(s.flip);
          s.cone.setVisible(liveNow.outcome === "deal" && s.customerX > 0.5);
          s.cone.setScale(3);
          s.cone.setPosition(w * s.customerX + 18, h * 0.78);
          s.neon.setVisible(liveNow.level >= 2).setPosition(w * 0.5, h * 0.46);
          s.jars.setVisible(liveNow.level >= 2).setPosition(w * 0.66, h * 0.7);
          s.lights.setVisible(liveNow.level >= 3).setPosition(w * 0.5, h * 0.42);
          s.cooler.setVisible(liveNow.level >= 3).setPosition(w * 0.32, h * 0.74);
          s.rain.setVisible(liveNow.weather === "rain");
          s.rain.setPosition(w * 0.5, h * 0.3);
          s.rain.setSize(w, h * 0.5);
          s.rain.setFillStyle(0x6f8cae, liveNow.weather === "rain" ? 0.18 : 0);
          s.board.setPosition(w * 0.5, h * 0.64);
          s.board.setText(liveNow.price > 0 ? `฿${liveNow.price}` : "");
          const emote =
            liveNow.outcome === "deal" ? "🍦" : liveNow.outcome === "walk" ? "💸" : liveNow.phase === "bargain" ? "🤝" : liveNow.phase === "shopping" ? "🤔" : "";
          s.bubble.setVisible(emote !== "");
          s.bubble.setText(emote);
          s.bubble.setPosition(w * s.customerX, h * 0.7);
          if (liveNow.popup && liveNow.outcome) {
            s.float.setVisible(true);
            s.float.setText(liveNow.popup);
            s.popupY = Math.max(0.28, s.popupY - 0.002);
            s.float.setPosition(w * 0.5, h * s.popupY);
            if (liveNow.outcome === "deal") s.celebrate = Math.min(1, s.celebrate + 0.02);
          } else {
            s.float.setVisible(false);
            s.popupY = 0.42;
            s.celebrate = 0;
          }
          s.owner.setY(h * 0.58 + bob - s.celebrate * 6);
        },
      };
      game = new Phaser.Game({
        type: Phaser.CANVAS,
        parent: hostRef.current,
        pixelArt: true,
        roundPixels: true,
        backgroundColor: "#7ec8f0",
        scale: { mode: Phaser.Scale.RESIZE, width: parent.clientWidth || 640, height: parent.clientHeight || 480 },
        scene,
      });
    });

    return () => {
      destroyed = true;
      game?.destroy(true);
    };
  }, []);

  return (
    <section className="soft-card relative h-full min-h-0 overflow-hidden" aria-label="Thai ice cream cart">
      <div ref={hostRef} className="absolute inset-0" />
      {eventText ? (
        <p className="pointer-events-none absolute inset-x-3 top-3 z-10 rounded-2xl bg-[#1B1433]/85 px-3 py-2 text-center text-sm font-bold leading-snug text-white backdrop-blur-md sm:text-base">
          {eventText}
        </p>
      ) : null}
      {takeaway ? (
        <p className="pointer-events-none absolute inset-x-3 bottom-3 z-10 rounded-2xl bg-[#1B1433]/85 px-3 py-2 text-center text-sm font-bold leading-snug text-[#F6C445]">
          {takeaway}
        </p>
      ) : null}
    </section>
  );
}
