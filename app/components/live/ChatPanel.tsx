"use client";
import React, { useEffect, useRef, useState } from "react";
import { Crown, Download, FileText, Image as ImageIcon, Languages, Paperclip, SendHorizontal } from "lucide-react";
import { tL } from "@/lib/languages";
import { type ChatItem, MAX_FILE_BYTES, isInlineImage, linkify } from "./useLiveChat";
import { Avatar, formatBytes } from "./ui";

function Linkified({ text }: { text: string }) {
  return (
    <>
      {linkify(text).map((part, i) =>
        part.href ? (
          <a
            key={i}
            href={part.href}
            target="_blank"
            rel="noopener noreferrer nofollow ugc"
            className="break-all text-blue-300 underline decoration-blue-300/40 underline-offset-2 hover:text-blue-200"
          >
            {part.text}
          </a>
        ) : (
          <React.Fragment key={i}>{part.text}</React.Fragment>
        ),
      )}
    </>
  );
}

function Message({ m, listen, lang, host }: { m: ChatItem; listen: string; lang: string; host: boolean }) {
  const [orig, setOrig] = useState(false);
  const translated = m.kind === "chat" && m.lang !== listen && !!m.tr?.[listen];
  const shown = translated && !orig ? m.tr[listen] : m.text;
  const time = new Date(m.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return (
    <div className={`group flex gap-2.5 ${m.status === "sending" ? "opacity-60" : ""}`}>
      <Avatar id={m.who} name={m.name} size={28} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-1.5">
          <span className={`truncate text-[13px] font-semibold ${m.self ? "text-blue-200" : "text-white"}`}>
            {m.self ? tL(lang, "Tú", "You") : m.name}
          </span>
          {host && <Crown size={11} className="shrink-0 text-amber-300" />}
          <span className="shrink-0 text-[11px] text-white/30">{time}</span>
        </div>
        {m.kind === "chat" ? (
          <p className="whitespace-pre-wrap break-words text-[14px] leading-relaxed text-white/85">
            <Linkified text={shown} />
          </p>
        ) : (
          m.file && (
            <div className="mt-1">
              {isInlineImage(m.file.mime) && m.file.url ? (
                <a href={m.file.url} target="_blank" rel="noopener noreferrer" className="block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.file.url} alt={m.file.name} className="max-h-56 w-auto max-w-full rounded-xl object-contain ring-1 ring-white/10" />
                </a>
              ) : (
                <div className="flex items-center gap-3 rounded-xl bg-white/[0.05] p-3 ring-1 ring-white/[0.08]">
                  {isInlineImage(m.file.mime) ? <ImageIcon size={18} className="text-white/60" /> : <FileText size={18} className="text-white/60" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-white">{m.file.name}</p>
                    <p className="text-[11px] text-white/40">
                      {formatBytes(m.file.size)}
                      {m.file.url ? "" : ` (${Math.round((m.file.progress || 0) * 100)}%)`}
                    </p>
                  </div>
                  {m.file.url && (
                    <a
                      href={m.file.url}
                      download={m.file.name}
                      className="rounded-lg bg-white/10 p-2 text-white hover:bg-white/20"
                      aria-label={tL(lang, "Descargar", "Download")}
                      title={tL(lang, "Descargar", "Download")}
                    >
                      <Download size={15} />
                    </a>
                  )}
                </div>
              )}
              {m.self && m.status === "sending" && (
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-blue-400 transition-[width]" style={{ width: `${Math.round((m.file.progress || 0) * 100)}%` }} />
                </div>
              )}
            </div>
          )
        )}
        <div className="mt-0.5 flex items-center gap-2">
          {translated && (
            <button
              type="button"
              onClick={() => setOrig((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] text-white/35 hover:text-white/70"
            >
              <Languages size={11} />
              {orig ? tL(lang, "Ver traducción", "Show translation") : tL(lang, "Ver original", "Show original")}
            </button>
          )}
          {m.status === "failed" && <span className="text-[11px] text-red-300">{tL(lang, "No se envió. Revisa tu conexión.", "Not sent. Check your connection.")}</span>}
        </div>
      </div>
    </div>
  );
}

export function ChatPanel({
  items,
  listen,
  lang,
  hostIds,
  onSend,
  onSendFile,
  notify,
}: {
  items: ChatItem[];
  listen: string;
  lang: string;
  hostIds: Set<string>;
  onSend: (text: string) => Promise<boolean>;
  onSendFile: (file: File) => Promise<string>;
  notify: (text: string) => void;
}) {
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const stick = useRef(true);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [items]);

  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "0px";
    ta.style.height = `${Math.min(120, ta.scrollHeight)}px`;
  }, [text]);

  const submit = async () => {
    const v = text.trim();
    if (!v) return;
    setText("");
    stick.current = true;
    await onSend(v);
  };

  const pickFile = async (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    if (f.size > MAX_FILE_BYTES) {
      notify(tL(lang, "El archivo pesa más de 25 MB.", "The file is larger than 25 MB."));
      return;
    }
    stick.current = true;
    const r = await onSendFile(f);
    if (r === "FAILED") notify(tL(lang, "No se pudo enviar el archivo.", "The file couldn't be sent."));
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        ref={listRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4"
      >
        {items.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <p className="text-[14px] font-medium text-white/80">{tL(lang, "Escribe en tu idioma", "Write in your language")}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-white/40">
              {tL(lang, "Cada persona lee tus mensajes traducidos al suyo. También puedes pasar enlaces, imágenes y archivos.", "Everyone reads your messages translated into theirs. You can also share links, images and files.")}
            </p>
          </div>
        )}
        {items.map((m) => (
          <Message key={m.key} m={m} listen={listen} lang={lang} host={hostIds.has(m.who)} />
        ))}
      </div>
      <div className="border-t border-white/[0.06] p-3">
        <div className="flex items-end gap-2 rounded-2xl bg-white/[0.05] p-1.5 ring-1 ring-white/[0.08] focus-within:ring-blue-400/50">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="rounded-xl p-2.5 text-white/50 hover:bg-white/[0.06] hover:text-white"
            aria-label={tL(lang, "Enviar archivo o imagen", "Send file or image")}
            title={tL(lang, "Enviar archivo o imagen", "Send file or image")}
          >
            <Paperclip size={18} />
          </button>
          <input
            ref={fileRef}
            type="file"
            className="hidden"
            onChange={(e) => {
              pickFile(e.target.files);
              e.target.value = "";
            }}
          />
          <textarea
            ref={taRef}
            rows={1}
            value={text}
            maxLength={1000}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            onPaste={(e) => {
              const f = e.clipboardData?.files;
              if (f && f.length) {
                e.preventDefault();
                pickFile(f);
              }
            }}
            placeholder={tL(lang, "Mensaje para la sala…", "Message the room…")}
            className="max-h-[120px] min-h-[40px] flex-1 resize-none bg-transparent px-1 py-2.5 text-[14px] text-white placeholder:text-white/30 focus:outline-none"
          />
          <button
            type="button"
            onClick={submit}
            disabled={!text.trim()}
            className="rounded-xl bg-blue-500 p-2.5 text-white transition-colors hover:bg-blue-400 disabled:bg-white/[0.06] disabled:text-white/30"
            aria-label={tL(lang, "Enviar", "Send")}
            title={tL(lang, "Enviar", "Send")}
          >
            <SendHorizontal size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
