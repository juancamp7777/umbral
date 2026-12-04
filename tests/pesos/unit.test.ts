// Pruebas de las partes puras del cobro en pesos (firmas, verificación de avisos, veredictos, pesos).
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";

import * as W from "@/lib/wompi";
import * as C from "@/lib/cop";
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

test("firma de integridad = ejemplo de la documentación de Wompi", () => {
  assert.equal(
    W.integritySignature("sk8-438k4-xmxm392-sn2m", 2490000, "COP", "prod_integrity_Z5mMke9x0k8gpErbDqwrJXMqsI6SFli6"),
    "37c8407747e595535433ef8f6a811d853cd943046624a0ec04662b17bbf33bf5",
  );
});

const secret = "prod_events_OcHnIzeBl5socpwByQ4hA52Em3USQ93Z";
const event = () => ({
  event: "transaction.updated",
  data: { transaction: { id: "1234-1610641025-49201", status: "APPROVED", amount_in_cents: 4490000, reference: "umbral-x", currency: "COP" } },
  signature: { properties: ["transaction.id", "transaction.status", "transaction.amount_in_cents"], checksum: "" },
  timestamp: 1530291411,
});

test("checksum del aviso: propiedades en orden + timestamp + secreto", () => {
  const expected = sha("1234-1610641025-49201APPROVED44900001530291411" + secret);
  assert.equal(W.eventChecksum(event(), secret), expected);
});

test("verifyEvent acepta la cabecera en mayúsculas y la del cuerpo", () => {
  const e = event();
  const sum = W.eventChecksum(e, secret)!;
  assert.equal(W.verifyEvent(e, sum.toUpperCase(), secret), true);
  e.signature.checksum = sum.toUpperCase();
  assert.equal(W.verifyEvent(e, null, secret), true);
});

test("verifyEvent rechaza un aviso alterado, sin firma o con otro secreto", () => {
  const e = event();
  const sum = W.eventChecksum(e, secret)!;
  e.data.transaction.amount_in_cents = 100;
  assert.equal(W.verifyEvent(e, sum, secret), false);
  assert.equal(W.verifyEvent(event(), "", secret), false);
  assert.equal(W.verifyEvent(event(), "no-es-hex", secret), false);
  assert.equal(W.verifyEvent(event(), sum, "otro_secreto"), false);
  const sinProps: any = event();
  delete sinProps.signature.properties;
  assert.equal(W.verifyEvent(sinProps, sum, secret), false);
});

test("veredictos de una transacción", () => {
  const exp = { reference: "umbral-1", amountInCents: 10150000 };
  const tx = (o: any) => ({ id: "t1", reference: "umbral-1", amount_in_cents: 10150000, currency: "COP", status: "APPROVED", ...o });
  assert.equal(W.txVerdict(tx({}), exp), "paid");
  assert.equal(W.txVerdict(tx({ status: "DECLINED" }), exp), "declined");
  assert.equal(W.txVerdict(tx({ status: "VOIDED" }), exp), "voided");
  assert.equal(W.txVerdict(tx({ status: "ERROR" }), exp), "error");
  assert.equal(W.txVerdict(tx({ status: "PENDING" }), exp), "pending");
  assert.equal(W.txVerdict(tx({ reference: "umbral-2" }), exp), "foreign");
  assert.equal(W.txVerdict(tx({ amount_in_cents: 100 }), exp), "mismatch");
  assert.equal(W.txVerdict(tx({ currency: "USD" }), exp), "mismatch");
  assert.equal(W.txVerdict(null, exp), "pending");
});

function withKeys(keys: Record<string, string>, fn: () => void) {
  const names = ["WOMPI_PUBLIC_KEY", "WOMPI_PRIVATE_KEY", "WOMPI_EVENTS_SECRET", "WOMPI_INTEGRITY_SECRET"];
  const old = names.map((n) => process.env[n]);
  names.forEach((n) => delete process.env[n]);
  Object.assign(process.env, keys);
  try {
    fn();
  } finally {
    names.forEach((n, i) => (old[i] === undefined ? delete process.env[n] : (process.env[n] = old[i])));
  }
}
const test4 = { WOMPI_PUBLIC_KEY: "pub_test_a", WOMPI_PRIVATE_KEY: "prv_test_b", WOMPI_EVENTS_SECRET: "test_events_c", WOMPI_INTEGRITY_SECRET: "test_integrity_d" };

test("llaves: completas de prueba → sandbox; mezcladas, raras o incompletas → nada", () => {
  withKeys(test4, () => assert.equal(W.wompiKeys()?.sandbox, true));
  withKeys({ ...test4, WOMPI_PUBLIC_KEY: "pub_prod_a", WOMPI_PRIVATE_KEY: "prv_prod_b" }, () => assert.equal(W.wompiKeys()?.sandbox, false));
  withKeys({ ...test4, WOMPI_PRIVATE_KEY: "prv_prod_b" }, () => {
    assert.equal(W.wompiKeys(), null);
    assert.equal(W.wompiKeyStatus().mixed, true);
  });
  withKeys({ ...test4, WOMPI_PUBLIC_KEY: "prv_test_cruzada" }, () => {
    assert.equal(W.wompiKeys(), null);
    assert.equal(W.wompiKeyStatus().badFormat, true);
  });
  const { WOMPI_EVENTS_SECRET, ...sinEventos } = test4;
  withKeys(sinEventos, () => assert.equal(W.wompiKeys(), null));
});

test("enlace al checkout: firmado, en pesos y con regreso", () => {
  withKeys(test4, () => {
    const keys = W.wompiKeys()!;
    const url = new URL(W.checkoutUrl(keys, { reference: "umbral-1", amountInCents: 10150000, redirectUrl: "https://umbral.network/payment-success?pesos=1" }));
    assert.equal(url.origin + url.pathname, "https://checkout.wompi.co/p/");
    assert.equal(url.searchParams.get("public-key"), "pub_test_a");
    assert.equal(url.searchParams.get("currency"), "COP");
    assert.equal(url.searchParams.get("amount-in-cents"), "10150000");
    assert.equal(url.searchParams.get("reference"), "umbral-1");
    assert.equal(url.searchParams.get("signature:integrity"), W.integritySignature("umbral-1", 10150000, "COP", "test_integrity_d"));
    assert.equal(url.searchParams.get("redirect-url"), "https://umbral.network/payment-success?pesos=1");
    assert.ok(!url.toString().includes("prv_test_b") && !url.toString().includes("test_integrity_d"), "no filtra secretos");
  });
});

test("pesos: redondeo hacia arriba a la centena", () => {
  assert.equal(C.copFromUsd(29, 3500), 101500);
  assert.equal(C.copFromUsd(9, 3500), 31500);
  assert.equal(C.copFromUsd(99, 3500), 346500);
  assert.equal(C.copFromUsd(49, 3500), 171500);
  assert.equal(C.copFromUsd(0.37, 3500), 1300);
  assert.equal(C.copFromUsd(12.34, 3497), 43200);
  assert.equal(C.copFromUsd(0, 3500), 0);
  assert.equal(C.copFromUsd(29, 0), 0);
  assert.equal(C.formatCop(101500), "$101.500 COP");
});
