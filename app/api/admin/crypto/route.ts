import { NextRequest, NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { serviceSupabase, userFromRequest } from "@/lib/live-server";
import {
  createCharge,
  createDynamicPaylink,
  createPaylinkWebhook,
  expireCharge,
  getCharge,
  helioKeys,
  listCurrencies,
  listWallets,
  pickRecipientCurrency,
  unitsToUsd,
  usdPricingCurrency,
  type HelioWallet,
} from "@/lib/helio";
import { loadHelioSettings, saveHelioSettings, type HelioSettings } from "@/lib/crypto-payments";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * 🛠️ Activar los cobros con cripto (solo el admin).
 * GET  → estado: llaves puestas, enlace de cobro, billetera, aviso automático.
 * POST { action: "wallets" }            → billeteras de la cuenta de Helio.
 * POST { action: "activate", walletId } → crea el enlace de cobro de Umbral (precio variable),
 *        hace un cobro de prueba de US$1, revisa que Helio tome bien el monto, lo anula,
 *        registra el aviso automático y deja todo activo.
 * POST { action: "disable" }            → apaga los cobros con cripto (el botón deja de verse).
 */

const ADMIN_ID = "889760b5-1c0c-49b2-954d-6e6be364bd0d";

async function requireAdmin(req: NextRequest): Promise<User | null> {
  const admin = serviceSupabase();
  const user = await userFromRequest(req, admin);
  if (!user) return null;
  if (user.id === ADMIN_ID) return user;
  const { data } = await admin.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return data?.role === "admin" ? user : null;
}

function publicView(s: HelioSettings) {
  return {
    enabled: !!s.enabled,
    paylinkId: s.paylinkId || null,
    walletAddress: s.walletAddress || null,
    chain: s.chain || null,
    currency: s.currency || null,
    webhook: !!s.webhookId,
    testedAt: s.testedAt || null,
  };
}

function shortAddress(a: string): string {
  return a && a.length > 12 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a;
}

export async function GET(req: NextRequest) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "SOLO_ADMIN" }, { status: 403 });
  const settings = await loadHelioSettings(serviceSupabase());
  return NextResponse.json({
    keys: { public: !!(process.env.HELIO_API_KEY || "").trim(), secret: !!(process.env.HELIO_API_SECRET || "").trim() },
    settings: publicView(settings),
  });
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "SOLO_ADMIN" }, { status: 403 });
  const admin = serviceSupabase();
  const body = await req.json().catch(() => ({}));
  const action = String(body?.action || "");

  if (action === "disable") {
    const s = await saveHelioSettings(admin, { enabled: false });
    return NextResponse.json({ ok: true, settings: publicView(s) });
  }

  if (!helioKeys()) return NextResponse.json({ error: "FALTAN_LLAVES" }, { status: 400 });

  if (action === "wallets") {
    const w = await listWallets();
    if (!w.ok || !Array.isArray(w.body)) {
      return NextResponse.json({ error: w.status === 401 ? "LLAVES_RECHAZADAS" : "HELIO_NO_RESPONDE", status: w.status }, { status: 502 });
    }
    return NextResponse.json({
      wallets: w.body.map((x: HelioWallet) => ({
        id: x.id,
        name: x.name || null,
        address: shortAddress(x.publicKey || ""),
        engine: x.blockchainEngineType,
        category: x.walletCategory || null,
      })),
    });
  }

  if (action === "activate") {
    const walletId = String(body?.walletId || "");
    const [w, c] = await Promise.all([listWallets(), listCurrencies()]);
    if (!w.ok || !Array.isArray(w.body)) {
      return NextResponse.json({ error: w.status === 401 ? "LLAVES_RECHAZADAS" : "HELIO_NO_RESPONDE", status: w.status }, { status: 502 });
    }
    if (!c.ok || !Array.isArray(c.body)) return NextResponse.json({ error: "HELIO_NO_RESPONDE", status: c.status }, { status: 502 });
    const wallet = w.body.find((x) => x.id === walletId) || (w.body.length === 1 ? w.body[0] : null);
    if (!wallet) return NextResponse.json({ error: "ELIGE_BILLETERA" }, { status: 400 });
    const usd = usdPricingCurrency(c.body);
    const receive = pickRecipientCurrency(wallet, c.body);
    if (!usd || !receive) return NextResponse.json({ error: "SIN_MONEDA_PARA_ESA_BILLETERA" }, { status: 400 });

    const settings = await loadHelioSettings(admin);
    const origin = (process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin).replace(/\/$/, "");

    // 1) Enlace de cobro de Umbral (se reutiliza si ya existe para esa billetera)
    let paylinkId = settings.walletId === wallet.id && settings.paylinkId ? settings.paylinkId : "";
    if (!paylinkId) {
      const p = await createDynamicPaylink({
        walletId: wallet.id,
        recipientCurrencyId: receive.id,
        pricingCurrencyId: usd.id,
        redirectUrl: `${origin}/payment-success`,
      });
      paylinkId = String(p.body?.id || p.body?._id || "");
      if (!p.ok || !paylinkId) {
        return NextResponse.json({ error: "NO_SE_CREO_EL_ENLACE", status: p.status, detail: String(p.body?.message || "").slice(0, 200) }, { status: 502 });
      }
    }

    // 2) Cobro de prueba de US$1: Helio tiene que tomar el monto exacto. Se anula enseguida.
    const test = await createCharge({ paylinkId, amountUsd: 1, ref: `prueba-${Date.now()}`, expiresAt: new Date(Date.now() + 10 * 60_000) });
    if (!test.charge) {
      await saveHelioSettings(admin, { paylinkId, walletId: wallet.id, enabled: false });
      return NextResponse.json({ error: "PRUEBA_FALLO", status: test.status, detail: String(test.body?.message || "").slice(0, 200) }, { status: 502 });
    }
    const read = await getCharge(test.charge.token);
    await expireCharge(test.charge.token).catch(() => null);
    const amount = unitsToUsd(read.body?.pricingCurrencyRequestAmount ?? read.body?.requestAmount);
    if (!read.ok || !(Math.abs(amount - 1) < 0.001)) {
      await saveHelioSettings(admin, { paylinkId, walletId: wallet.id, enabled: false });
      return NextResponse.json({ error: "MONTO_NO_COINCIDE", detail: Number.isFinite(amount) ? `Helio entendió US$${amount}` : "Helio no devolvió el monto" }, { status: 502 });
    }

    // 3) Aviso automático de Helio (si no queda, igual se confirma cuando el comprador vuelve)
    let webhookId = settings.paylinkId === paylinkId ? settings.webhookId || "" : "";
    let webhookToken = settings.paylinkId === paylinkId ? settings.webhookToken || "" : "";
    if (!webhookId) {
      const wh = await createPaylinkWebhook(paylinkId, `${origin}/api/webhooks/helio`);
      if (wh.ok && wh.body?.id) {
        webhookId = String(wh.body.id);
        webhookToken = String(wh.body.sharedToken || "");
      }
    }

    const saved = await saveHelioSettings(admin, {
      enabled: true,
      paylinkId,
      walletId: wallet.id,
      walletAddress: wallet.publicKey,
      chain: String(receive.blockchain?.symbol || ""),
      currency: receive.symbol,
      webhookId: webhookId || undefined,
      webhookToken: webhookToken || undefined,
      testedAt: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true, settings: publicView(saved) });
  }

  return NextResponse.json({ error: "ACCION_INVALIDA" }, { status: 400 });
}
