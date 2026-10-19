"use client";
import React, { useState } from "react";
import { Track, type Participant } from "livekit-client";
import { Crown, Download, Hand, Mic, MicOff, MoreHorizontal, Pin, PinOff, ShieldCheck, UserX, VolumeX, Megaphone, X } from "lucide-react";
import { tL } from "@/lib/languages";
import { isHost } from "./bus";
import { liveLang } from "./langs";
import { Avatar, MenuItem, Popover } from "./ui";

export type ModAction = "mute" | "remove" | "allow_speak" | "deny_speak" | "lower_hand" | "spotlight" | "unspotlight";

function micOn(p: Participant) {
  const pub = p.getTrackPublication(Track.Source.Microphone);
  return !!pub && !pub.isMuted;
}

function Row({
  p,
  lang,
  amHost,
  classroom,
  spotlight,
  onAction,
}: {
  p: Participant;
  lang: string;
  amHost: boolean;
  classroom: boolean;
  spotlight: string | null;
  onAction: (a: ModAction, p: Participant) => void;
}) {
  const [menu, setMenu] = useState(false);
  const host = isHost(p);
  const speaks = liveLang(p.attributes?.speak || p.attributes?.lang);
  const hears = liveLang(p.attributes?.lang);
  const hand = !!p.attributes?.hand && p.attributes.hand !== "0";
  const canSpeak = host || p.permissions?.canPublish !== false;
  const name = p.name || tL(lang, "Invitado", "Guest");
  return (
    <div className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/[0.03]">
      <div className="relative">
        <Avatar id={p.identity} name={name} size={34} ring={p.isSpeaking} />
        {hand && (
          <span className="absolute -bottom-1 -right-1 rounded-full bg-amber-400 p-[3px] text-black">
            <Hand size={10} />
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[13px] font-medium text-white">
            {name}
            {p.isLocal ? ` (${tL(lang, "tú", "you")})` : ""}
          </span>
          {host && <Crown size={12} className="shrink-0 text-amber-300" />}
        </div>
        <div className="text-[11px] text-white/40">
          {speaks.code === hears.code
            ? `${speaks.flag} ${speaks.name}`
            : tL(lang, "Habla {a}, escucha {b}", "Speaks {a}, hears {b}").replace("{a}", `${speaks.flag}`).replace("{b}", `${hears.flag}`)}
          {classroom && !host && canSpeak ? `, ${tL(lang, "tiene la palabra", "has the floor")}` : ""}
        </div>
      </div>
      <span className={micOn(p) ? "text-white/70" : "text-white/25"}>{micOn(p) ? <Mic size={15} /> : <MicOff size={15} />}</span>
      {amHost && !p.isLocal && (
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenu((v) => !v)}
            className="rounded-lg p-1.5 text-white/50 hover:bg-white/[0.08] hover:text-white"
            aria-label={tL(lang, "Opciones para {n}", "Options for {n}").replace("{n}", name)}
          >
            <MoreHorizontal size={16} />
          </button>
          <Popover open={menu} onClose={() => setMenu(false)} align="right" className="!bottom-auto top-[calc(100%+6px)] w-60">
            {micOn(p) && (
              <MenuItem icon={<VolumeX size={15} />} onClick={() => (setMenu(false), onAction("mute", p))}>
                {tL(lang, "Silenciar", "Mute")}
              </MenuItem>
            )}
            {hand && (
              <MenuItem icon={<Hand size={15} />} onClick={() => (setMenu(false), onAction("lower_hand", p))}>
                {tL(lang, "Bajar la mano", "Lower hand")}
              </MenuItem>
            )}
            {!host &&
              (canSpeak && classroom ? (
                <MenuItem icon={<MicOff size={15} />} onClick={() => (setMenu(false), onAction("deny_speak", p))}>
                  {tL(lang, "Quitar la palabra", "Take back the floor")}
                </MenuItem>
              ) : (
                !canSpeak && (
                  <MenuItem icon={<Megaphone size={15} />} onClick={() => (setMenu(false), onAction("allow_speak", p))}>
                    {tL(lang, "Dar la palabra", "Give the floor")}
                  </MenuItem>
                )
              ))}
            {spotlight === p.identity ? (
              <MenuItem icon={<PinOff size={15} />} onClick={() => (setMenu(false), onAction("unspotlight", p))}>
                {tL(lang, "Dejar de destacar", "Stop spotlight")}
              </MenuItem>
            ) : (
              <MenuItem icon={<Pin size={15} />} onClick={() => (setMenu(false), onAction("spotlight", p))}>
                {tL(lang, "Destacar para todos", "Spotlight for everyone")}
              </MenuItem>
            )}
            <MenuItem danger icon={<UserX size={15} />} onClick={() => (setMenu(false), onAction("remove", p))}>
              {tL(lang, "Sacar de la sala", "Remove from room")}
            </MenuItem>
          </Popover>
        </div>
      )}
    </div>
  );
}

export function PeoplePanel({
  participants,
  lang,
  amHost,
  classroom,
  spotlight,
  onAction,
  onToggleClassroom,
  onMuteAll,
  onDownloadAttendance,
}: {
  participants: Participant[];
  lang: string;
  amHost: boolean;
  classroom: boolean;
  spotlight: string | null;
  onAction: (a: ModAction, p: Participant) => void;
  onToggleClassroom: () => void;
  onMuteAll: () => void;
  onDownloadAttendance?: () => void;
}) {
  const hands = participants
    .filter((p) => p.attributes?.hand && p.attributes.hand !== "0")
    .sort((a, b) => Number(a.attributes.hand) - Number(b.attributes.hand));
  const sorted = [...participants].sort((a, b) => {
    const ha = isHost(a) ? 1 : 0;
    const hb = isHost(b) ? 1 : 0;
    if (ha !== hb) return hb - ha;
    return (a.name || "").localeCompare(b.name || "");
  });
  return (
    <div className="flex h-full min-h-0 flex-col">
      {amHost && (
        <div className="space-y-2 border-b border-white/[0.06] p-3">
          <button
            type="button"
            onClick={onToggleClassroom}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${classroom ? "bg-blue-500/15 ring-1 ring-blue-400/40" : "bg-white/[0.04] hover:bg-white/[0.07]"}`}
          >
            <ShieldCheck size={18} className={classroom ? "text-blue-300" : "text-white/50"} />
            <span className="flex-1">
              <span className="block text-[13px] font-semibold text-white">{tL(lang, "Modo clase", "Class mode")}</span>
              <span className="block text-[11px] leading-snug text-white/45">
                {classroom
                  ? tL(lang, "Solo hablas tú y a quien le des la palabra.", "Only you and whoever you give the floor can speak.")
                  : tL(lang, "Todos pueden prender micrófono y cámara.", "Everyone can turn on mic and camera.")}
              </span>
            </span>
            <span className={`h-5 w-9 rounded-full p-0.5 transition-colors ${classroom ? "bg-blue-500" : "bg-white/15"}`}>
              <span className={`block h-4 w-4 rounded-full bg-white transition-transform ${classroom ? "translate-x-4" : ""}`} />
            </span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onMuteAll}
              className="flex items-center gap-2 rounded-xl bg-white/[0.04] px-3 py-2.5 text-left text-[13px] font-medium text-white hover:bg-white/[0.07]"
            >
              <VolumeX size={16} className="shrink-0 text-white/50" /> {tL(lang, "Silenciar a todos", "Mute everyone")}
            </button>
            {onDownloadAttendance && (
              <button
                type="button"
                onClick={onDownloadAttendance}
                className="flex items-center gap-2 rounded-xl bg-white/[0.04] px-3 py-2.5 text-left text-[13px] font-medium text-white hover:bg-white/[0.07]"
              >
                <Download size={16} className="shrink-0 text-white/50" /> {tL(lang, "Asistencia", "Attendance")}
              </button>
            )}
          </div>
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {hands.length > 0 && (
          <div className="mb-3">
            <p className="px-2 pb-1 pt-2 text-[12px] font-semibold text-amber-200">
              {tL(lang, "Manos levantadas ({n})", "Raised hands ({n})").replace("{n}", String(hands.length))}
            </p>
            {hands.map((p, i) => (
              <div key={p.identity} className="flex items-center gap-3 rounded-xl bg-amber-400/[0.07] px-2 py-2">
                <span className="w-5 text-center text-[12px] font-bold text-amber-200">{i + 1}</span>
                <Avatar id={p.identity} name={p.name || "?"} size={28} />
                <span className="min-w-0 flex-1 truncate text-[13px] text-white">{p.name}</span>
                {amHost && !p.isLocal && (
                  <>
                    {classroom && p.permissions?.canPublish === false ? (
                      <button
                        type="button"
                        onClick={() => onAction("allow_speak", p)}
                        className="rounded-lg bg-emerald-500 px-2.5 py-1.5 text-[12px] font-semibold text-black hover:bg-emerald-400"
                      >
                        {tL(lang, "Dar la palabra", "Give the floor")}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => onAction("lower_hand", p)}
                      className="rounded-lg bg-white/[0.08] p-1.5 text-white/70 hover:bg-white/[0.14]"
                      aria-label={tL(lang, "Bajar la mano", "Lower hand")}
                      title={tL(lang, "Bajar la mano", "Lower hand")}
                    >
                      <X size={14} />
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
        <p className="px-2 pb-1 pt-2 text-[12px] font-semibold text-white/50">
          {tL(lang, "En la sala ({n})", "In the room ({n})").replace("{n}", String(participants.length))}
        </p>
        {sorted.map((p) => (
          <Row key={p.identity} p={p} lang={lang} amHost={amHost} classroom={classroom} spotlight={spotlight} onAction={onAction} />
        ))}
      </div>
    </div>
  );
}
