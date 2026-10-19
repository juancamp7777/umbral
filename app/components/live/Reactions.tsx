"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import type { Bus } from "./bus";

export const REACTIONS: Array<{ code: string; emoji: string }> = [
  { code: "CLAP", emoji: "👏" },
  { code: "HEART", emoji: "❤️" },
  { code: "LAUGH", emoji: "😂" },
  { code: "WOW", emoji: "😮" },
  { code: "LIKE", emoji: "👍" },
  { code: "FIRE", emoji: "🔥" },
  { code: "PARTY", emoji: "🎉" },
  { code: "QUESTION", emoji: "❓" },
];
const LEGACY: Record<string, string> = { POWER_FLAME: "🔥", POWER_ROCKET: "🚀", POWER_BOOK: "📖", EFECTO_RAYO_BUNKER: "⚡" };

export function emojiFor(code: string): string | null {
  return REACTIONS.find((r) => r.code === code)?.emoji || LEGACY[code] || null;
}

type Floating = { id: number; emoji: string; name: string; x: number; drift: number };

/** Emojis que suben por el escenario (los de todos, al mismo tiempo). */
export function useReactions(bus: Bus, myName: string) {
  const [floating, setFloating] = useState<Floating[]>([]);
  const seq = useRef(0);
  const lastSent = useRef(0);

  const spawn = useCallback((code: string, name: string) => {
    const emoji = emojiFor(code);
    if (!emoji) return;
    const id = ++seq.current;
    setFloating((prev) => [...prev.slice(-30), { id, emoji, name, x: 62 + Math.random() * 30, drift: (Math.random() - 0.5) * 60 }]);
    setTimeout(() => setFloating((prev) => prev.filter((f) => f.id !== id)), 2800);
  }, []);

  useEffect(() => {
    return bus.subscribe((msg, from) => {
      if (msg.t === "react" && from && typeof msg.code === "string") spawn(msg.code, from.name || "");
    });
  }, [bus, spawn]);

  const send = useCallback(
    (code: string) => {
      const now = Date.now();
      if (now - lastSent.current < 350) return false;
      lastSent.current = now;
      spawn(code, myName);
      bus.publish({ t: "react", code }, { reliable: false });
      return true;
    },
    [bus, myName, spawn],
  );

  return { floating, send };
}

export function ReactionsLayer({ floating }: { floating: Floating[] }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden>
      {floating.map((f) => (
        <div
          key={f.id}
          className="absolute bottom-6 flex flex-col items-center"
          style={{ left: `${f.x}%`, animation: "lkrise 2.8s cubic-bezier(.2,.7,.3,1) forwards", ["--drift" as any]: `${f.drift}px` }}
        >
          <span className="text-[40px] leading-none drop-shadow-[0_6px_16px_rgba(0,0,0,0.6)]">{f.emoji}</span>
          {f.name && <span className="mt-1 max-w-[120px] truncate rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white/85">{f.name}</span>}
        </div>
      ))}
    </div>
  );
}
