import assert from "node:assert/strict";
import { test, beforeEach } from "node:test";
import { fakeSupabase } from "../stubs/fake-supabase";
import { calls, control } from "../stubs/grants";
import { messages } from "../stubs/notify";
import { startPesosCharge, settlePesosCharge, pesosReady } from "@/lib/pesos-payments";

const ADMIN = "11111111-1111-4111-8111-111111111111";
const USER = "22222222-2222-4222-8222-222222222222";
const SANDBOX = { WOMPI_PUBLIC_KEY: "pub_test_a", WOMPI_PRIVATE_KEY: "prv_test_b", WOMPI_EVENTS_SECRET: "test_events_c", WOMPI_INTEGRITY_SECRET: "test_integrity_d" };
const PROD = { WOMPI_PUBLIC_KEY: "pub_prod_a", WOMPI_PRIVATE_KEY: "prv_prod_b", WOMPI_EVENTS_SECRET: "prod_events_c", WOMPI_INTEGRITY_SECRET: "prod_integrity_d" };

function setKeys(k: Record<string, string>) {
  for (const n of Object.keys(SANDBOX)) delete process.env[n];
  Object.assign(process.env, k);
}
function db(env: "sandbox" | "production", extra: any = {}) {
  return fakeSupabase({
    tables: {
      platform_settings: [{ key: "wompi", value: { enabled: true, copPerUsd: 3500, environment: env } }],
      profiles: [{ id: ADMIN, role: "admin" }, { id: USER, role: "member" }],
    },
    ...extra,
  });
}

// Wompi de mentira: responde la transacción que tengamos guardada.
const wompiTx: Record<string, any> = {};
const fetched: { url: string; auth: string | null }[] = [];
globalThis.fetch = (async (url: any, init: any) => {
  const u = String(url);
  fetched.push({ url: u, auth: init?.headers?.Authorization || null });
  const m = u.match(/\/transactions\/([^/?]+)$/);
  if (m && wompiTx[m[1]]) return new Response(JSON.stringify({ data: wompiTx[m[1]] }), { status: 200 });
  return new Response(JSON.stringify({ error: { type: "NOT_FOUND_ERROR" } }), { status: 404 });
}) as any;

beforeEach(() => {
  calls.length = 0;
  messages.length = 0;
  fetched.length = 0;
  control.fail = false;
  for (const k of Object.keys(wompiTx)) delete wompiTx[k];
});

const tx = (row: any, o: any = {}) => ({ id: "tx-1-aprobada", reference: row.reference, amount_in_cents: row.amount_cop * 100, currency: "COP", status: "APPROVED", payment_method_type: "NEQUI", ...o });

test("en pruebas solo el admin puede crear cobros", async () => {
  setKeys(SANDBOX);
  const s = db("sandbox");
  assert.deepEqual(await startPesosCharge(s, USER, { product: "PREDATOR" }, "https://umbral.network"), { error: "PESOS_EN_PRUEBA" });
  const r: any = await startPesosCharge(s, ADMIN, { product: "PREDATOR" }, "https://umbral.network");
  assert.equal(r.amountCop, 101500);
  assert.equal(r.sandbox, true);
  const row = s.tables.wompi_charges[0];
  assert.equal(row.reference, `umbral-${r.id}`);
  assert.equal(row.environment, "sandbox");
  assert.equal(Number(row.amount_usd), 29);
  const url = new URL(r.checkoutUrl);
  assert.equal(url.searchParams.get("amount-in-cents"), "10150000");
  assert.equal(url.searchParams.get("redirect-url"), `https://umbral.network/payment-success?pesos=${r.id}`);
});

test("con llaves reales cualquiera paga; si cambiaron las llaves sin reactivar, queda apagado", async () => {
  setKeys(PROD);
  assert.ok(!("error" in (await startPesosCharge(db("production"), USER, { product: "IA_ENERGY", tier: 29 }, "https://x"))));
  assert.equal(await pesosReady(db("sandbox")), null);
  assert.deepEqual(await startPesosCharge(db("sandbox"), USER, { product: "PREDATOR" }, "https://x"), { error: "PESOS_APAGADO" });
});

test("aprobado: entrega una sola vez aunque el aviso llegue repetido", async () => {
  setKeys(PROD);
  const s = db("production");
  const r: any = await startPesosCharge(s, USER, { product: "PREDATOR" }, "https://x");
  const row = s.tables.wompi_charges[0];
  const first = await settlePesosCharge(s, { ...row }, { tx: tx(row) });
  assert.deepEqual(first, { status: "paid", delivered: true });
  const again = await settlePesosCharge(s, { ...s.tables.wompi_charges[0] }, { tx: tx(row) });
  assert.deepEqual(again, { status: "paid", delivered: true });
  const byId = await settlePesosCharge(s, r.id);
  assert.equal(byId.status, "paid");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].product, "PREDATOR");
  assert.equal(calls[0].amountUsd, 29);
  assert.equal(calls[0].ref, "WOMPI_TX: tx-1-aprobada");
  assert.match(calls[0].via, /Nequi · \$101\.500 COP/);
  assert.equal(s.tables.wompi_charges[0].payment_method, "NEQUI");
  assert.ok(s.tables.wompi_charges[0].granted_at);
});

test("id sin verificar: se le pregunta a Wompi con la llave privada", async () => {
  setKeys(SANDBOX);
  const s = db("sandbox");
  await startPesosCharge(s, ADMIN, { product: "WHITELABEL", tenantId: "33333333-3333-4333-8333-333333333333" }, "https://x").catch(() => null);
  // la marca no existe en este Supabase de mentira: se prueba con MarketPredator
  const r: any = await startPesosCharge(s, ADMIN, { product: "PREDATOR" }, "https://x");
  const row = s.tables.wompi_charges.find((x: any) => x.id === r.id);
  wompiTx["15113-1765000000-99999"] = tx(row, { id: "15113-1765000000-99999", payment_method_type: "PSE" });
  const out = await settlePesosCharge(s, { ...row }, { txId: "15113-1765000000-99999" });
  assert.deepEqual(out, { status: "paid", delivered: true });
  const call = fetched.find((f) => f.url.endsWith("/transactions/15113-1765000000-99999"))!;
  assert.equal(call.url, "https://sandbox.wompi.co/v1/transactions/15113-1765000000-99999");
  assert.equal(call.auth, "Bearer prv_test_b");
  assert.match(calls[0].via, /PSE .* · PRUEBA$/);
});

test("rechazado y luego aprobado con la misma referencia: entrega", async () => {
  setKeys(PROD);
  const s = db("production");
  await startPesosCharge(s, USER, { product: "PREDATOR" }, "https://x");
  const row = s.tables.wompi_charges[0];
  assert.deepEqual(await settlePesosCharge(s, { ...row }, { tx: tx(row, { id: "tx-a", status: "DECLINED" }) }), { status: "declined" });
  assert.equal(calls.length, 0);
  const out = await settlePesosCharge(s, { ...s.tables.wompi_charges[0] }, { tx: tx(row, { id: "tx-b" }) });
  assert.deepEqual(out, { status: "paid", delivered: true });
  assert.equal(s.tables.wompi_charges[0].wompi_tx_id, "tx-b");
  assert.equal(calls.length, 1);
});

test("monto distinto: queda para revisar, avisa y nunca entrega", async () => {
  setKeys(PROD);
  const s = db("production");
  await startPesosCharge(s, USER, { product: "PREDATOR" }, "https://x");
  const row = s.tables.wompi_charges[0];
  assert.deepEqual(await settlePesosCharge(s, { ...row }, { tx: tx(row, { amount_in_cents: 100 }) }), { status: "review" });
  assert.ok(messages.some((m) => m.includes("PARA REVISAR")));
  const later = await settlePesosCharge(s, { ...s.tables.wompi_charges[0] }, { tx: tx(row) });
  assert.equal(later.status, "review");
  assert.equal(calls.length, 0);
});

test("transacción de otra referencia: no toca el cobro", async () => {
  setKeys(PROD);
  const s = db("production");
  await startPesosCharge(s, USER, { product: "PREDATOR" }, "https://x");
  const row = s.tables.wompi_charges[0];
  assert.deepEqual(await settlePesosCharge(s, { ...row }, { tx: tx(row, { reference: "umbral-otra" }) }), { status: "pending" });
  assert.equal(s.tables.wompi_charges[0].wompi_tx_id, null);
});

test("si la entrega falla, suelta el candado, avisa y la reintenta después", async () => {
  setKeys(PROD);
  const s = db("production");
  await startPesosCharge(s, USER, { product: "PREDATOR" }, "https://x");
  const row = s.tables.wompi_charges[0];
  control.fail = true;
  assert.deepEqual(await settlePesosCharge(s, { ...row }, { tx: tx(row) }), { status: "paid", delivered: false });
  assert.equal(s.tables.wompi_charges[0].granted_at, null);
  assert.ok(messages.some((m) => m.includes("SIN ENTREGAR")));
  control.fail = false;
  assert.deepEqual(await settlePesosCharge(s, { ...s.tables.wompi_charges[0] }), { status: "paid", delivered: true });
  assert.equal(calls.length, 2);
});

test("pendiente: guarda el id de Wompi y la siguiente consulta lo usa", async () => {
  setKeys(PROD);
  const s = db("production");
  const r: any = await startPesosCharge(s, USER, { product: "PREDATOR" }, "https://x");
  const row = s.tables.wompi_charges[0];
  assert.deepEqual(await settlePesosCharge(s, { ...row }, { tx: tx(row, { id: "15113-1765000001-11111", status: "PENDING" }) }), { status: "pending" });
  assert.equal(s.tables.wompi_charges[0].wompi_tx_id, "15113-1765000001-11111");
  wompiTx["15113-1765000001-11111"] = tx(row, { id: "15113-1765000001-11111" });
  assert.deepEqual(await settlePesosCharge(s, r.id), { status: "paid", delivered: true });
});

test("comisión muy pequeña: no se cobra en pesos", async () => {
  setKeys(PROD);
  const s = db("production", { rpc: { creator_commission_status: { owed: 0.4, paid: 0, pending: 0.4, blocked: false } } });
  assert.deepEqual(await startPesosCharge(s, USER, { product: "COMMISSION" }, "https://x"), { error: "MONTO_MUY_BAJO" });
  const ok: any = await startPesosCharge(
    db("production", { rpc: { creator_commission_status: { owed: 12.34, paid: 0, pending: 12.34, blocked: false } } }),
    USER,
    { product: "COMMISSION" },
    "https://x",
  );
  assert.equal(ok.amountCop, 43200);
});
