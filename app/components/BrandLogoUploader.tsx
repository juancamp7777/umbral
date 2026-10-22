"use client";

import { useRef, useState } from "react";
import { tL } from "@/lib/languages";
import { authJsonHeaders } from "@/lib/auth-fetch";

/**
 * 🏷️ Subir el logo de la marca blanca: PNG, JPG, WEBP o SVG (máx. 1 MB).
 * Se ve sobre fondo oscuro y claro antes de guardar, y se guarda al instante.
 */
export default function BrandLogoUploader({
  lang,
  logoUrl,
  name,
  color,
  onChange,
}: {
  lang: string;
  logoUrl: string | null;
  name: string;
  color: string;
  onChange: (tenant: any) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [over, setOver] = useState(false);

  const errors: Record<string, string> = {
    FORMAT: tL(lang, "Ese archivo no es una imagen válida. Usa PNG, JPG, WEBP o SVG.", "That file isn't a valid image. Use PNG, JPG, WEBP or SVG."),
    TOO_BIG: tL(lang, "El logo pesa más de 1 MB. Prueba con uno más liviano.", "The logo is over 1 MB. Try a lighter one."),
    UNSAFE_SVG: tL(lang, "Ese SVG trae código o enlaces externos. Expórtalo de nuevo como SVG simple o súbelo en PNG.", "That SVG contains code or external links. Export it again as a plain SVG or upload a PNG."),
    RATE_LIMIT: tL(lang, "Subiste muchos logos seguidos. Espera unos minutos.", "You uploaded many logos in a row. Wait a few minutes."),
  };

  const upload = async (file?: File | null) => {
    if (!file) return;
    setMsg(null);
    if (file.size > 1024 * 1024) return setMsg({ ok: false, text: errors.TOO_BIG });
    setBusy(true);
    try {
      const data = await new Promise<string>((ok, bad) => {
        const r = new FileReader();
        r.onload = () => ok(String(r.result));
        r.onerror = bad;
        r.readAsDataURL(file);
      });
      const res = await fetch("/api/tenant/logo", { method: "POST", headers: await authJsonHeaders(), body: JSON.stringify({ data }) });
      const out = await res.json();
      if (!res.ok) throw new Error(out?.error || "ERROR");
      onChange(out.tenant);
      setMsg({ ok: true, text: tL(lang, "Logo guardado.", "Logo saved.") });
    } catch (e: any) {
      setMsg({ ok: false, text: errors[e?.message] || tL(lang, "No se pudo subir el logo. Inténtalo de nuevo.", "Couldn't upload the logo. Try again.") });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/tenant/logo", { method: "DELETE", headers: await authJsonHeaders() });
      const out = await res.json();
      if (!res.ok) throw new Error();
      onChange(out.tenant);
      setMsg({ ok: true, text: tL(lang, "Logo quitado.", "Logo removed.") });
    } catch {
      setMsg({ ok: false, text: tL(lang, "No se pudo quitar el logo.", "Couldn't remove the logo.") });
    } finally {
      setBusy(false);
    }
  };

  const Preview = ({ bg, label }: { bg: string; label: string }) => (
    <div className="flex-1 min-w-0">
      <div className="h-20 rounded-2xl grid place-items-center px-4 border border-white/10" style={{ background: bg }}>
        {logoUrl ? (
          <img src={logoUrl} alt={tL(lang, "Tu logo", "Your logo")} className="max-h-12 max-w-full object-contain" />
        ) : (
          <span className="h-10 w-10 rounded-xl grid place-items-center text-white font-black" style={{ background: color }}>
            {(name || "U").charAt(0).toUpperCase()}
          </span>
        )}
      </div>
      <p className="text-[11px] text-gray-500 mt-1 text-center">{label}</p>
    </div>
  );

  return (
    <div>
      <div className="flex gap-3">
        <Preview bg="#050505" label={tL(lang, "Sobre fondo oscuro", "On dark background")} />
        <Preview bg="#f4f4f5" label={tL(lang, "Sobre fondo claro", "On light background")} />
      </div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          upload(e.dataTransfer.files?.[0]);
        }}
        className={`mt-3 rounded-2xl border border-dashed p-4 text-center transition-colors ${over ? "border-emerald-400 bg-emerald-500/5" : "border-white/15"}`}
      >
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml,.svg"
          className="hidden"
          onChange={(e) => {
            upload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <button type="button" onClick={() => input.current?.click()} disabled={busy} className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-sm font-bold text-white disabled:opacity-50">
          {busy ? tL(lang, "Subiendo…", "Uploading…") : logoUrl ? tL(lang, "Cambiar logo", "Change logo") : tL(lang, "Subir logo", "Upload logo")}
        </button>
        <p className="text-[12px] text-gray-500 mt-2">{tL(lang, "PNG, JPG, WEBP o SVG, máximo 1 MB. También puedes arrastrarlo aquí. Mejor con fondo transparente.", "PNG, JPG, WEBP or SVG, up to 1 MB. You can also drag it here. Best with a transparent background.")}</p>
        {logoUrl && (
          <button type="button" onClick={remove} disabled={busy} className="mt-2 text-[12px] font-bold text-red-300 underline">
            {tL(lang, "Quitar logo", "Remove logo")}
          </button>
        )}
      </div>
      {msg && <p className={`mt-2 text-[12px] font-bold ${msg.ok ? "text-emerald-300" : "text-red-300"}`} role="status">{msg.text}</p>}
    </div>
  );
}
