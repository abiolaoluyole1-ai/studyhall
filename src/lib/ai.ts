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

/**
 * Asks Gemini for JSON. Tries fast models first with minimal "thinking"; falls back on errors.
 * When Google is overloaded (429/500/503) it moves to the next model, then does a second
 * round after a short wait, always within `budgetMs` so the server never gets cut off.
 * Every call is counted against the workspace's daily AI limit.
 */
export async function generateJSON<T>(prompt: string, opts: { workspaceId: string | null; purpose: string; maxTokens?: number; timeoutMs?: number; budgetMs?: number }): Promise<T> {
  const errors: string[] = [];
  const deadline = Date.now() + (opts.budgetMs ?? 100000);
  const perCall = opts.timeoutMs ?? 55000;
  const noThinking = new Set<string>();
  for (let round = 0; round < 3; round++) {
    if (round > 0) {
      const wait = round * 4000;
      if (Date.now() + wait + 8000 > deadline) break;
      await sleep(wait);
    }
    for (const model of GEN_MODELS) {
      const left = deadline - Date.now();
      if (left < 8000) break;
      for (const withThinking of noThinking.has(model) ? [false] : [true, false]) {
        try {
          const res = await post(`${API}/${model}:generateContent`, {
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.4,
              maxOutputTokens: opts.maxTokens ?? 8192,
              ...(withThinking ? { thinkingConfig: { thinkingLevel: "minimal" } } : {}),
            },
          }, Math.min(perCall, deadline - Date.now() - 1000));
          if (res.status === 400 && withThinking) {
            const body = await res.text();
            if (/thinking/i.test(body)) { noThinking.add(model); continue; } // model doesn't support thinkingLevel
            errors.push(`${model}: 400 ${body.slice(0, 120)}`);
            break;
          }
          if (!res.ok) { errors.push(`r${round} ${model}: ${res.status} ${(await res.text()).slice(0, 80)}`); break; }
          const data = await res.json();
          const text: string = data?.candidates?.[0]?.content?.parts?.filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text || "").join("") || "";
          const parsed = JSON.parse(text.replace(/^```json\s*|\s*```$/g, "")) as T;
          await recordUsage(opts.workspaceId, "ai_call", 1, { model, purpose: opts.purpose, tokens: data?.usageMetadata?.totalTokenCount ?? null, round });
          return parsed;
        } catch (e) {
          errors.push(`r${round} ${model}: ${(e as Error).name === "AbortError" ? "timed out" : (e as Error).message.slice(0, 120)}`);
          break;
        }
      }
    }
  }
  await recordUsage(opts.workspaceId, "ai_error", 1, { purpose: opts.purpose, errors });
  throw new Error("Google's AI is very busy right now. Please try again in a minute.");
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
