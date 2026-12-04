import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeSupabase } from "../stubs/fake-supabase";
import { calls, control } from "../stubs/grants";
import { settleCryptoCharge, priceCrypto } from "@/lib/crypto-payments";

const row = (product: string, extra: any = {}) => ({
  id: "55555555-5555-4555-8555-555555555555",
  user_id: "22222222-2222-4222-8222-222222222222",
  product,
  target_id: product === "WHITELABEL" ? "66666666-6666-4666-8666-666666666666" : null,
  amount_usd: product === "COMMISSION" ? 12.5 : 29,
  status: "paid",
  granted_at: null,
  ...extra,
});

test("cripto: la entrega sigue igual después de pasarla a la función compartida", async () => {
  for (const p of ["PREDATOR", "WHITELABEL", "COMMISSION"]) {
    calls.length = 0;
    const r = row(p);
    const db = fakeSupabase({ tables: { crypto_charges: [{ ...r }] } });
    assert.deepEqual(await settleCryptoCharge(db, { ...r } as any), { status: "paid", delivered: true });
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0], {
      product: p,
      userId: r.user_id,
      targetId: r.target_id,
      amountUsd: r.amount_usd,
      ref: `HELIO_TX: ${r.id}`,
      ledgerRef: `helio-commission:${r.id}`,
      via: "Cripto",
    });
    assert.ok(db.tables.crypto_charges[0].granted_at);
  }
});

test("cripto: si la entrega falla, suelta el candado", async () => {
  calls.length = 0;
  control.fail = true;
  const r = row("PREDATOR");
  const db = fakeSupabase({ tables: { crypto_charges: [{ ...r }] } });
  assert.deepEqual(await settleCryptoCharge(db, { ...r } as any), { status: "paid", delivered: false });
  assert.equal(db.tables.crypto_charges[0].granted_at, null);
  control.fail = false;
});

test("cripto: el precio sale de la tabla compartida", async () => {
  const db = fakeSupabase();
  assert.deepEqual(await priceCrypto(db, "u", { product: "PREDATOR" }), { amount: 29, targetId: null });
  assert.deepEqual(await priceCrypto(db, "u", { product: "IA_ENERGY", tier: 99 }), { amount: 99, targetId: null });
  assert.deepEqual(await priceCrypto(db, "u", { product: "IA_ENERGY", tier: 10 }), { error: "TRAMO_INVALIDO" });
  assert.deepEqual(await priceCrypto(db, "u", { product: "NADA" }), { error: "PRODUCTO_INVALIDO" });
});
