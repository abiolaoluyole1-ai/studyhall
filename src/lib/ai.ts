import "server-only";
import { recordUsage } from "@/lib/plans";

const GEN_MODELS = [...new Set([process.env.GEMINI_MODEL, "gemini-3.1-flash-lite", "gemini-3.5-flash", "gemini-flash-lite-latest", "gemini-flash-latest"].filter(Boolean) as string[])];
const EMBED_MODELS = [...new Set([process.env.GEMINI_EMBED_MODEL, "gemini-embedding-001"].filter(Boolean) as string[])];
export const EMBED_DIM = 768;
const API = "https://generativelanguage.googleapis.com/v1beta/models";

function key() {
  const k = process.env.GEMINI_API_KEY;
  if (!k) throw new Error("AI is not configured (GEMINI_API_KEY missing).");
  return k;
}

async function post(url: string, body: unknown, timeoutMs: number) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { method: "POST", signal: ctrl.signal, headers: { "content-type": "application/json", "x-goog-api-key": key() }, body: JSON.stringify(body) });
  } finally {
    clearTimeout(t);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// the model that answered last is tried first next time (per server instance)
let preferred: string | null = null;

type Attempt<T> = { ok: true; value: T; tokens: number | null } | { ok: false; error: string };

async function callModel<T>(model: string, prompt: string, maxTokens: number, timeoutMs: number, signal: AbortSignal): Promise<Attempt<T>> {
  for (const withThinking of [true, false]) {
    if (signal.aborted) return { ok: false, error: `${model}: cancelled` };
    const ctrl = new AbortController();
    const stop = () => ctrl.abort();
    signal.addEventListener("abort", stop);
    const t = setTimeout(stop, timeoutMs);
    try {
      const res = await fetch(`${API}/${model}:generateContent`, {
        method: "POST", signal: ctrl.signal, headers: { "content-type": "application/json", "x-goog-api-key": key() },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.4, maxOutputTokens: maxTokens, ...(withThinking ? { thinkingConfig: { thinkingLevel: "minimal" } } : {}) },
        }),
      });
      if (res.status === 400 && withThinking) {
        const body = await res.text();
        if (/thinking/i.test(body)) continue; // model doesn't support thinkingLevel: retry without it
        return { ok: false, error: `${model}: 400 ${body.slice(0, 100)}` };
      }
      if (!res.ok) return { ok: false, error: `${model}: ${res.status} ${(await res.text()).slice(0, 60)}` };
      const data = await res.json();
      const text: string = data?.candidates?.[0]?.content?.parts?.filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text || "").join("") || "";
      return { ok: true, value: JSON.parse(text.replace(/^```json\s*|\s*```$/g, "")) as T, tokens: data?.usageMetadata?.totalTokenCount ?? null };
    } catch (e) {
      return { ok: false, error: `${model}: ${(e as Error).name === "AbortError" ? "timed out" : (e as Error).message.slice(0, 100)}` };
    } finally {
      clearTimeout(t);
      signal.removeEventListener("abort", stop);
    }
  }
  return { ok: false, error: `${model}: no answer` };
}

/**
 * Asks Gemini for JSON, built for a busy free tier:
 * - starts with the model that last worked;
 * - if it hasn't answered after `hedgeMs`, a second model is asked in parallel and the first good answer wins;
 * - errors (429/500/503) move on to the next model at once, with a second round after a short pause;
 * - everything stops at `budgetMs`, so the server is never cut off mid-request.
 * Every successful call is counted against the workspace's daily AI limit.
 */
export async function generateJSON<T>(prompt: string, opts: { workspaceId: string | null; purpose: string; maxTokens?: number; timeoutMs?: number; budgetMs?: number; hedgeMs?: number }): Promise<T> {
  const deadline = Date.now() + (opts.budgetMs ?? 100000);
  const hedgeMs = opts.hedgeMs ?? 15000;
  const order = preferred && GEN_MODELS.includes(preferred) ? [preferred, ...GEN_MODELS.filter((m) => m !== preferred)] : GEN_MODELS;
  const queue = [...order.map((m) => ({ m, round: 0 })), ...order.map((m) => ({ m, round: 1 }))];
  const errors: string[] = [];
  const all = new AbortController();

  const result = await new Promise<{ model: string; value: T; tokens: number | null; round: number } | null>((resolve) => {
    let finished = false, active = 0, next = 0;
    let hedge: ReturnType<typeof setTimeout> | undefined;
    const finish = (v: { model: string; value: T; tokens: number | null; round: number } | null) => {
      if (finished) return;
      finished = true;
      clearTimeout(hedge);
      clearTimeout(stopAll);
      all.abort();
      resolve(v);
    };
    const stopAll = setTimeout(() => { errors.push("out of time"); finish(null); }, Math.max(1000, deadline - Date.now()));
    const launch = () => {
      if (finished) return;
      clearTimeout(hedge);
      const left = deadline - Date.now();
      if (next >= queue.length || left < 6000) { if (active === 0) finish(null); return; }
      const { m, round } = queue[next++];
      active++;
      (async () => {
        if (round > 0) await sleep(2500);
        return callModel<T>(m, prompt, opts.maxTokens ?? 8192, Math.min(opts.timeoutMs ?? 60000, deadline - Date.now() - 500), all.signal);
      })().then((r) => {
        active--;
        if (finished) return;
        if (r.ok) return finish({ model: m, value: r.value, tokens: r.tokens, round });
        errors.push(`r${round} ${r.error}`);
        launch(); // failed fast: try the next model straight away
      });
      hedge = setTimeout(launch, hedgeMs); // still waiting: ask another model in parallel
    };
    launch();
  });

  if (!result) {
    await recordUsage(opts.workspaceId, "ai_error", 1, { purpose: opts.purpose, errors });
    throw new Error("Google's AI is very busy right now. Please try again in a minute.");
  }
  preferred = result.model;
  await recordUsage(opts.workspaceId, "ai_call", 1, { model: result.model, purpose: opts.purpose, tokens: result.tokens, round: result.round });
  return result.value;
}

function normalize(v: number[]) {
  const n = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / n);
}

/** Embeds texts for semantic search (768 dims). Batches of 50. */
export async function embed(texts: string[], task: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY", workspaceId: string | null): Promise<number[][]> {
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += 50) {
    const batch = texts.slice(i, i + 50);
    let done = false;
    const errors: string[] = [];
    for (const [attempt, model] of [...EMBED_MODELS, ...EMBED_MODELS, ...EMBED_MODELS].entries()) {
      if (attempt > 0) await sleep(2500 * attempt); // busy service: wait a little, then retry
      // newer API shape first, then the older top-level fields
      for (const shape of ["config", "legacy"] as const) {
        const requests = batch.map((text) => ({
          model: `models/${model}`,
          content: { parts: [{ text }] },
          ...(shape === "config" ? { embedContentConfig: { taskType: task, outputDimensionality: EMBED_DIM } } : { taskType: task, outputDimensionality: EMBED_DIM }),
        }));
        const res = await post(`${API}/${model}:batchEmbedContents`, { requests }, 45000).catch((e) => { errors.push(String(e)); return null; });
        if (!res) continue;
        if (!res.ok) { errors.push(`${model}/${shape}: ${res.status} ${(await res.text()).slice(0, 120)}`); continue; }
        const data = await res.json();
        const vecs: number[][] = (data.embeddings || []).map((e: { values: number[] }) => e.values);
        if (vecs.length !== batch.length) { errors.push(`${model}: wrong count`); continue; }
        // Gemini embeddings can be shortened safely (Matryoshka); re-normalise after cutting
        out.push(...vecs.map((v) => (v.length === EMBED_DIM ? v : normalize(v.slice(0, EMBED_DIM)))));
        done = true;
        break;
      }
      if (done) break;
    }
    if (!done) {
      await recordUsage(workspaceId, "ai_error", 1, { purpose: "embed", errors });
      throw new Error("Couldn't index this lesson for search. Please try again.");
    }
  }
  await recordUsage(workspaceId, "embedding", texts.length);
  return out;
}
