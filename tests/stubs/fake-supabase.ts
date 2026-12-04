// Supabase de mentira, en memoria, con lo justo que usa lib/pesos-payments.
type Row = Record<string, any>;
export function fakeSupabase(seed: { tables?: Record<string, Row[]>; rpc?: Record<string, any> } = {}) {
  const tables: Record<string, Row[]> = { platform_settings: [], wompi_charges: [], profiles: [], ...(seed.tables || {}) };
  const uniques: Record<string, string[]> = { wompi_charges: ["id", "reference", "wompi_tx_id"], platform_settings: ["key"] };
  class Q {
    filters: ((r: Row) => boolean)[] = [];
    op: "select" | "insert" | "update" | "upsert" = "select";
    payload: any = null;
    wantRows = false;
    mode: "many" | "maybe" | "single" = "many";
    constructor(public table: string) {}
    select() { if (this.op !== "select") this.wantRows = true; return this; }
    insert(p: any) { this.op = "insert"; this.payload = p; return this; }
    update(p: any) { this.op = "update"; this.payload = p; return this; }
    upsert(p: any) { this.op = "upsert"; this.payload = p; return this; }
    eq(c: string, v: any) { this.filters.push((r) => r[c] === v); return this; }
    is(c: string, v: any) { this.filters.push((r) => (r[c] ?? null) === v); return this; }
    in(c: string, vs: any[]) { this.filters.push((r) => vs.includes(r[c])); return this; }
    maybeSingle() { this.mode = "maybe"; return this; }
    single() { this.mode = "single"; return this; }
    run() {
      const rows = (tables[this.table] ||= []);
      const pick = (list: Row[]) => {
        const copy = list.map((r) => ({ ...r }));
        if (this.mode === "many") return { data: copy, error: null };
        if (this.mode === "single" && copy.length !== 1) return { data: null, error: { message: "no single" } };
        return { data: copy[0] ?? null, error: null };
      };
      if (this.op === "select") return pick(rows.filter((r) => this.filters.every((f) => f(r))));
      if (this.op === "insert") {
        const row = { status: "pending", wompi_tx_id: null, payment_method: null, paid_at: null, granted_at: null, created_at: new Date().toISOString(), ...this.payload };
        for (const u of uniques[this.table] || []) {
          if (row[u] != null && rows.some((r) => r[u] === row[u])) return { data: null, error: { code: "23505", message: `dup ${u}` } };
        }
        rows.push(row);
        return this.wantRows ? pick([row]) : { data: null, error: null };
      }
      if (this.op === "update") {
        const hit = rows.filter((r) => this.filters.every((f) => f(r)));
        for (const r of hit) {
          for (const u of uniques[this.table] || []) {
            const v = this.payload[u];
            if (v != null && rows.some((o) => o !== r && o[u] === v)) return { data: null, error: { code: "23505", message: `dup ${u}` } };
          }
          Object.assign(r, this.payload);
        }
        return this.wantRows ? pick(hit) : { data: null, error: null };
      }
      const i = rows.findIndex((r) => r.key === this.payload.key);
      if (i >= 0) rows[i] = { ...this.payload };
      else rows.push({ ...this.payload });
      return { data: null, error: null };
    }
    then(res: any, rej: any) { try { res(this.run()); } catch (e) { rej(e); } }
  }
  return {
    tables,
    from: (t: string) => new Q(t),
    rpc: async (name: string) => ({ data: seed.rpc?.[name] ?? null, error: null }),
  } as any;
}
