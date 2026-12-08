/**
 * Offline mode for screenshots and UI work: when WEBDOC_MOCK_FILE points at a JSON fixture,
 * the Supabase clients are replaced by this tiny in-memory query builder. Never set in production.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { readFileSync } from "node:fs";

type Row = Record<string, any>;
interface Fixture { viewer: { id: string; email: string } | null; tables: Record<string, Row[]>; rpc: Record<string, any> }

let cache: Fixture | null = null;
export const mockEnabled = () => !!process.env.WEBDOC_MOCK_FILE;
function fixture(): Fixture {
  if (!cache) cache = JSON.parse(readFileSync(process.env.WEBDOC_MOCK_FILE!, "utf8"));
  if (process.env.WEBDOC_MOCK_SIGNED_OUT) cache!.viewer = null;
  return cache!;
}

class Query {
  private filters: ((r: Row) => boolean)[] = [];
  private sortBy?: { col: string; asc: boolean };
  private max?: number;
  private mode: "many" | "single" | "maybe" = "many";
  private head = false;
  private countMode = false;
  private write = false;
  constructor(private table: string) {}
  select(_cols?: string, opts?: { count?: string; head?: boolean }) { if (opts?.head) this.head = true; if (opts?.count) this.countMode = true; return this; }
  insert(v: Row | Row[]) { this.write = true; this.inserted = Array.isArray(v) ? v : [v]; return this; }
  private inserted: Row[] = [];
  update() { this.write = true; return this; }
  delete() { this.write = true; return this; }
  eq(c: string, v: any) { this.filters.push((r) => r[c] === v); return this; }
  neq(c: string, v: any) { this.filters.push((r) => r[c] !== v); return this; }
  ilike(c: string, v: any) { this.filters.push((r) => String(r[c] ?? "").toLowerCase() === String(v).toLowerCase()); return this; }
  in(c: string, vs: any[]) { this.filters.push((r) => vs.includes(r[c])); return this; }
  gte(c: string, v: any) { this.filters.push((r) => r[c] >= v); return this; }
  lt(c: string, v: any) { this.filters.push((r) => r[c] < v); return this; }
  is(c: string, v: any) { this.filters.push((r) => (r[c] ?? null) === v); return this; }
  not(c: string, _op: string, v: any) { this.filters.push((r) => (r[c] ?? null) !== v); return this; }
  or() { return this; }
  order(col: string, o?: { ascending?: boolean }) { this.sortBy = { col, asc: o?.ascending ?? true }; return this; }
  limit(n: number) { this.max = n; return this; }
  single() { this.mode = "single"; return this; }
  maybeSingle() { this.mode = "maybe"; return this; }
  private run() {
    if (this.write) {
      const row = { id: crypto.randomUUID(), ...(this.inserted[0] || {}) };
      return { data: this.mode === "many" ? [row] : row, error: null };
    }
    let rows = (fixture().tables[this.table] || []).filter((r) => this.filters.every((f) => f(r)));
    if (this.sortBy) {
      const { col, asc } = this.sortBy;
      rows = [...rows].sort((a, b) => (a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0) * (asc ? 1 : -1));
    }
    if (this.max != null) rows = rows.slice(0, this.max);
    if (this.head) return { data: null, count: rows.length, error: null };
    if (this.mode !== "many") return { data: rows[0] ?? null, error: rows[0] || this.mode === "maybe" ? null : { message: "not found" } };
    return { data: rows, count: this.countMode ? rows.length : null, error: null };
  }
  then(ok?: (v: any) => any, err?: (e: any) => any) { return Promise.resolve(this.run()).then(ok, err); }
}

export function mockClient(): any {
  const fx = fixture();
  return {
    from: (t: string) => new Query(t),
    rpc: async (name: string) => ({ data: fx.rpc[name] ?? null, error: null }),
    auth: {
      getUser: async () => ({ data: { user: fx.viewer ? { id: fx.viewer.id, email: fx.viewer.email, user_metadata: {} } : null }, error: null }),
      signOut: async () => ({ error: null }),
      exchangeCodeForSession: async () => ({ error: null }),
    },
  };
}
