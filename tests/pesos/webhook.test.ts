import assert from "node:assert/strict";
import { test, beforeEach } from "node:test";
import { createHash } from "node:crypto";
import { fakeSupabase } from "../stubs/fake-supabase";
import { calls } from "../stubs/grants";
import { box } from "../stubs/live-server";
import { POST } from "@/api/webhooks/wompi/route";

const KEYS = { WOMPI_PUBLIC_KEY: "pub_prod_a", WOMPI_PRIVATE_KEY: "prv_prod_b", WOMPI_EVENTS_SECRET: "prod_events_c", WOMPI_INTEGRITY_SECRET: "prod_integrity_d" };
Object.assign(process.env, KEYS);
const fetched: string[] = [];
const apiTx: Record<string, any> = {};
globalThis.fetch = (async (url: any) => {
  fetched.push(String(url));
  const id = String(url).split("/transactions/")[1];
  if (id && apiTx[id]) return new Response(JSON.stringify({ data: apiTx[id] }), { status: 200 });
  return new Response("{}", { status: 404 });
}) as any;

const ROW = {
  id: "44444444-4444-4444-8444-444444444444",
  user_id: "22222222-2222-4222-8222-222222222222",
  product: "PREDATOR",
  target_id: null,
  amount_usd: 29,
  cop_per_usd: 3500,
  amount_cop: 101500,
  reference: "umbral-44444444-4444-4444-8444-444444444444",
  environment: "production",
  status: "pending",
  wompi_tx_id: null,
  payment_method: null,
  paid_at: null,
  granted_at: null,
};
function eventFor(tx: any, secret = KEYS.WOMPI_EVENTS_SECRET) {
  const props = ["transaction.id", "transaction.status", "transaction.amount_in_cents"];
  const timestamp = 1765000000;
  const checksum = createHash("sha256").update(`${tx.id}${tx.status}${tx.amount_in_cents}${timestamp}${secret}`).digest("hex").toUpperCase();
  return { event: "transaction.updated", data: { transaction: tx }, environment: "prod", signature: { properties: props, checksum }, timestamp, sent_at: new Date().toISOString() };
}
const post = (body: any, headers: Record<string, string> = {}) =>
  POST(new Request("https://umbral.network/api/webhooks/wompi", { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json", ...headers } }) as any);
const approved = { id: "15113-1765000000-12345", reference: ROW.reference, amount_in_cents: 10150000, currency: "COP", status: "APPROVED", payment_method_type: "CARD" };

beforeEach(() => {
  calls.length = 0;
  fetched.length = 0;
  for (const k of Object.keys(apiTx)) delete apiTx[k];
  box.db = fakeSupabase({ tables: { wompi_charges: [{ ...ROW }], platform_settings: [], profiles: [] } });
});

test("aviso firmado y aprobado: entrega sin consultar a Wompi", async () => {
  const res = await post(eventFor(approved));
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, "paid");
  assert.equal(calls.length, 1);
  assert.equal(fetched.length, 0);
});

test("aviso con firma falsa que dice aprobado: se consulta a Wompi y no entrega si Wompi no lo confirma", async () => {
  const fake = eventFor(approved, "secreto_falso");
  const res = await post(fake);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, "pending");
  assert.equal(calls.length, 0);
  assert.deepEqual(fetched, ["https://production.wompi.co/v1/transactions/15113-1765000000-12345"]);
});

test("aviso con firma falsa pero la transacción sí está aprobada en Wompi: entrega", async () => {
  apiTx[approved.id] = approved;
  const res = await post(eventFor(approved, "secreto_falso"));
  assert.equal((await res.json()).status, "paid");
  assert.equal(calls.length, 1);
});

test("aviso firmado que inventa el monto: no entrega", async () => {
  const res = await post(eventFor({ ...approved, amount_in_cents: 100 }));
  assert.equal((await res.json()).status, "review");
  assert.equal(calls.length, 0);
});

test("referencias ajenas, otros eventos y JSON roto", async () => {
  assert.deepEqual(await (await post(eventFor({ ...approved, reference: "pedido-123" }))).json(), { received: true });
  assert.deepEqual(await (await post({ event: "nequi_token.updated" })).json(), { received: true });
  const bad = await POST(new Request("https://umbral.network/api/webhooks/wompi", { method: "POST", body: "{no" }) as any);
  assert.equal(bad.status, 400);
  assert.equal(calls.length, 0);
});

test("sin llaves no hace nada", async () => {
  delete process.env.WOMPI_EVENTS_SECRET;
  const res = await post(eventFor(approved));
  assert.equal(res.status, 503);
  process.env.WOMPI_EVENTS_SECRET = KEYS.WOMPI_EVENTS_SECRET;
});
