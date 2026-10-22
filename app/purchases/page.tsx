"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { tL } from "@/lib/languages";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import { useWallet } from "@/context/WalletContext";
import { supabase } from "@/lib/supabaseClient";
import { authJsonHeaders } from "@/lib/auth-fetch";

/**
 * 🧾 Mis compras — todo lo que la persona pagó en Umbral, en un solo lugar:
 * productos, membresías y suscripciones, con su estado, fecha y referencia de pago.
 * Solo lee los datos de quien inició sesión (las reglas de la base de datos lo garantizan).
 */

type Row = {
  key: string;
  kind: "product" | "membership" | "subscription" | "crypto";
  title: string;
  community?: { title: string; slug: string } | null;
  amount: number | null;
  status: string;
  date: string;
  until?: string | null;
  ref?: string | null;
  /** Cobro con cripto (para "Revisar pago" mientras espera). */
  cryptoId?: string;
};

const PAID = ["completed", "paid", "active", "approved", "succeeded"];
const PENDING = ["pending", "created", "processing"];

export default function PurchasesPage() {
  const { lang } = useLang();
  const { user, isLoading, hasPredator } = useAuth() as any;
  const wallet = useWallet() as any;
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [checking, setChecking] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const [pp, pu, su, cc] = await Promise.all([
          supabase.from("purchases_products").select("id, product_id, community_id, price, status, created_at, paypal_order_id, paypal_capture_id").eq("user_id", user.id).order("created_at", { ascending: false }).limit(100),
          supabase.from("purchases").select("id, community_id, product_id, type, status, amount, price, created_at, expires_at, paypal_subscription_id").eq("user_id", user.id).order("created_at", { ascending: false }).limit(100),
          supabase.from("subscriptions").select("id, community_slug, status, provider, started_at, ends_at").eq("user_id", user.id).order("started_at", { ascending: false }).limit(50),
          supabase.from("crypto_charges").select("id, product, amount_usd, status, created_at, expires_at, tx_signature").eq("user_id", user.id).in("status", ["pending", "paid", "review"]).order("created_at", { ascending: false }).limit(50),
        ]);
        if (pp.error && pu.error && su.error) throw new Error("load");
        const prods = pp.data || [];
        const buys = pu.data || [];
        const subs = su.data || [];
        // Cobros con cripto: los que esperan pago (sin vencer), los pagados y los que están en revisión.
        const cryptos = (cc.data || []).filter((r: any) => r.status !== "pending" || Date.parse(r.expires_at) > Date.now());
        const cryptoTitle: Record<string, string> = {
          PREDATOR: tL(lang, "MarketPredator (30 días)", "MarketPredator (30 days)"),
          IA_ENERGY: tL(lang, "Créditos de IA", "AI credits"),
          WHITELABEL: tL(lang, "Marca blanca (30 días)", "White label (30 days)"),
          COMMISSION: tL(lang, "Comisión con Umbral", "Fee with Umbral"),
        };

        const cids = Array.from(new Set([...prods, ...buys].map((r: any) => r.community_id).filter(Boolean)));
        const slugs = Array.from(new Set(subs.map((s: any) => s.community_slug).filter(Boolean)));
        const pids = Array.from(new Set([...prods, ...buys].map((r: any) => r.product_id).filter(Boolean)));
        const [cs, cs2, ps] = await Promise.all([
          cids.length ? supabase.from("communities").select("id, title, slug").in("id", cids) : Promise.resolve({ data: [] as any[] }),
          slugs.length ? supabase.from("communities").select("id, title, slug").in("slug", slugs) : Promise.resolve({ data: [] as any[] }),
          pids.length ? supabase.from("community_products").select("id, name").in("id", pids) : Promise.resolve({ data: [] as any[] }),
        ]);
        const byId = new Map((cs.data || []).map((c: any) => [c.id, c]));
        const bySlug = new Map((cs2.data || []).map((c: any) => [c.slug, c]));
        const pName = new Map((ps.data || []).map((p: any) => [p.id, p.name]));

        const list: Row[] = [
          ...prods.map((r: any) => ({
            key: `pp-${r.id}`,
            kind: "product" as const,
            title: pName.get(r.product_id) || tL(lang, "Producto", "Product"),
            community: byId.get(r.community_id) || null,
            amount: r.price != null ? Number(r.price) : null,
            status: String(r.status || "").toLowerCase(),
            date: r.created_at,
            ref: r.paypal_capture_id || r.paypal_order_id || null,
          })),
          ...buys.map((r: any) => ({
            key: `pu-${r.id}`,
            kind: "membership" as const,
            title: r.product_id && pName.get(r.product_id) ? pName.get(r.product_id) : r.type === "subscription" || r.paypal_subscription_id ? tL(lang, "Membresía", "Membership") : tL(lang, "Pago", "Payment"),
            community: byId.get(r.community_id) || null,
            amount: r.amount != null ? Number(r.amount) : r.price != null ? Number(r.price) : null,
            status: String(r.status || "").toLowerCase(),
            date: r.created_at,
            until: r.expires_at,
            ref: r.paypal_subscription_id || null,
          })),
          ...cryptos.map((r: any) => ({
            key: `cc-${r.id}`,
            kind: "crypto" as const,
            title: `${cryptoTitle[r.product] || tL(lang, "Pago", "Payment")} · ${tL(lang, "cripto", "crypto")}`,
            community: null,
            amount: Number(r.amount_usd),
            status: String(r.status || ""),
            date: r.created_at,
            ref: r.tx_signature || null,
            cryptoId: r.id,
          })),
          ...subs.map((s: any) => ({
            key: `su-${s.id}`,
            kind: "subscription" as const,
            title: tL(lang, "Suscripción", "Subscription"),
            community: bySlug.get(s.community_slug) || (s.community_slug ? { title: s.community_slug, slug: s.community_slug } : null),
            amount: null,
            status: String(s.status || "").toLowerCase(),
            date: s.started_at,
            until: s.ends_at,
            ref: s.provider ? String(s.provider).toUpperCase() : null,
          })),
        ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setRows(list);
      } catch {
        setFailed(true);
        setRows([]);
      }
    })();
  }, [user, lang, reload]);

  // "Ya pagué": el servidor le pregunta a Helio por ese cobro y, si está pagado, lo entrega.
  const checkCrypto = async (id: string) => {
    setChecking(id);
    try {
      await fetch("/api/crypto/status", { method: "POST", headers: await authJsonHeaders(), body: JSON.stringify({ id }) });
    } catch {
      /* se ve igual al recargar */
    }
    setChecking(null);
    setReload((n) => n + 1);
  };

  const fmtDate = (v?: string | null) => {
    if (!v) return "";
    try {
      return new Date(v).toLocaleDateString(lang === "en" ? "en-US" : "es-CO", { day: "numeric", month: "short", year: "numeric" });
    } catch {
      return v.slice(0, 10);
    }
  };

  const statusChip = (s: string) =>
    s === "review" ? (
      <span className="px-2.5 py-1 rounded-full text-[12px] font-bold bg-amber-400/15 text-amber-200">{tL(lang, "En revisión", "Under review")}</span>
    ) : PAID.includes(s) ? (
      <span className="px-2.5 py-1 rounded-full text-[12px] font-bold bg-emerald-400/15 text-emerald-200">{tL(lang, "Pagado", "Paid")}</span>
    ) : PENDING.includes(s) ? (
      <span className="px-2.5 py-1 rounded-full text-[12px] font-bold bg-amber-400/15 text-amber-200">{tL(lang, "Pendiente", "Pending")}</span>
    ) : (
      <span className="px-2.5 py-1 rounded-full text-[12px] font-bold bg-white/10 text-white/70">{tL(lang, "No completado", "Not completed")}</span>
    );

  const copy = async (ref: string) => {
    try {
      await navigator.clipboard.writeText(ref);
      setCopied(ref);
      setTimeout(() => setCopied(null), 1500);
    } catch {}
  };

  if (!isLoading && !user) {
    return (
      <main className="min-h-screen grid place-items-center px-4 text-center text-white">
        <div>
          <h1 className="font-display text-2xl font-bold mb-2">{tL(lang, "Mis compras", "My purchases")}</h1>
          <p className="text-white/60 mb-5">{tL(lang, "Inicia sesión para ver lo que has comprado.", "Log in to see what you've bought.")}</p>
          <Link href="/login" className="px-5 py-2.5 rounded-full bg-[var(--brand,#7c3aed)] font-bold">
            {tL(lang, "Iniciar sesión", "Log in")}
          </Link>
        </div>
      </main>
    );
  }

  const paidTotal = (rows || []).filter((r) => PAID.includes(r.status) && r.amount).reduce((a, r) => a + (r.amount || 0), 0);

  return (
    <main className="min-h-screen pt-20 pb-16 px-4 text-white">
      <div className="max-w-3xl mx-auto">
        <h1 className="font-display text-3xl font-bold">{tL(lang, "Mis compras", "My purchases")}</h1>
        <p className="text-white/55 text-sm mt-1">{tL(lang, "Todo lo que pagaste en Umbral, con su estado y su referencia de pago.", "Everything you paid for on Umbral, with its status and payment reference.")}</p>

        <div className="grid grid-cols-3 gap-3 mt-6">
          <div className="rounded-2xl border border-white/10 bg-[#0b0a12] p-4">
            <p className="text-[12px] text-white/50">{tL(lang, "Total pagado", "Total paid")}</p>
            <p className="font-display text-2xl font-bold mt-1">US${paidTotal.toFixed(2)}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0b0a12] p-4">
            <p className="text-[12px] text-white/50">{tL(lang, "Créditos de IA", "AI credits")}</p>
            <p className="font-display text-2xl font-bold mt-1">{Number(wallet?.aiCredits ?? 0)}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0b0a12] p-4">
            <p className="text-[12px] text-white/50">MarketPredator</p>
            <p className="font-display text-lg font-bold mt-1.5">{hasPredator ? tL(lang, "Activo", "Active") : tL(lang, "No activo", "Not active")}</p>
          </div>
        </div>

        <section className="mt-6 rounded-3xl border border-white/10 bg-[#0b0a12] overflow-hidden">
          {rows === null ? (
            <p className="p-6 text-white/40 text-sm">{tL(lang, "Cargando…", "Loading…")}</p>
          ) : failed ? (
            <p className="p-6 text-red-300 text-sm">{tL(lang, "No se pudieron cargar tus compras. Recarga la página.", "Couldn't load your purchases. Reload the page.")}</p>
          ) : rows.length === 0 ? (
            <div className="p-8 text-center">
              <p className="font-bold">{tL(lang, "Todavía no tienes compras", "You don't have any purchases yet")}</p>
              <p className="text-white/55 text-sm mt-1 mb-5">{tL(lang, "Cuando compres un curso, una clase o una membresía, aparecerá aquí.", "When you buy a course, a class or a membership, it will show up here.")}</p>
              <Link href="/explore" className="px-5 py-2.5 rounded-full bg-[var(--brand,#7c3aed)] font-bold text-sm">
                {tL(lang, "Explorar comunidades", "Explore communities")}
              </Link>
            </div>
          ) : (
            <ul>
              {rows.map((r) => (
                <li key={r.key} className="px-5 py-4 border-b border-white/5 last:border-0 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold truncate">{r.title}</p>
                    <p className="text-[13px] text-white/50">
                      {r.community ? (
                        <Link href={`/${r.community.slug}`} className="underline decoration-white/20 hover:text-white">
                          {r.community.title}
                        </Link>
                      ) : (
                        "Umbral"
                      )}
                      {" · "}
                      {fmtDate(r.date)}
                      {r.until ? ` · ${tL(lang, "hasta", "until")} ${fmtDate(r.until)}` : ""}
                    </p>
                    {r.ref && (
                      <button type="button" onClick={() => copy(r.ref!)} className="mt-1 text-[12px] text-white/40 hover:text-white/80" title={tL(lang, "Copiar referencia", "Copy reference")}>
                        {copied === r.ref ? tL(lang, "Copiado ✓", "Copied ✓") : `${tL(lang, "Ref.", "Ref.")} ${r.ref}`}
                      </button>
                    )}
                  </div>
                  {r.amount != null && <p className="font-display font-bold text-lg">US${r.amount.toFixed(2)}</p>}
                  {r.kind === "crypto" && r.status === "pending" && r.cryptoId && (
                    <button
                      type="button"
                      onClick={() => checkCrypto(r.cryptoId!)}
                      disabled={checking === r.cryptoId}
                      className="px-3 py-1.5 rounded-full border border-white/15 text-[12px] font-bold hover:bg-white/5 disabled:opacity-50"
                    >
                      {checking === r.cryptoId ? tL(lang, "Revisando…", "Checking…") : tL(lang, "Ya pagué: revisar", "I paid: check")}
                    </button>
                  )}
                  {r.kind === "subscription" ? (
                    r.status === "active" ? (
                      <span className="px-2.5 py-1 rounded-full text-[12px] font-bold bg-emerald-400/15 text-emerald-200">{tL(lang, "Activa", "Active")}</span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full text-[12px] font-bold bg-white/10 text-white/70">{tL(lang, "Terminada", "Ended")}</span>
                    )
                  ) : (
                    statusChip(r.status)
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <p className="text-[13px] text-white/50 mt-4">
          {tL(lang, "¿Falta un pago? Abre el chat de UBRL y mándale la captura del comprobante: la revisa al momento.", "Missing a payment? Open the UBRL chat and send it a screenshot of the receipt: it checks it right away.")}
        </p>
      </div>
    </main>
  );
}
