import "server-only";
import { embed, generateJSON } from "@/lib/ai";
import { createAdminClient } from "@/lib/supabase/admin";

export interface AskSource { lessonId: string; title: string; page: number | null }
export interface AskAnswer { covered: boolean; answer: string; sources: AskSource[] }
export type AskTurn = { role: "student" | "notes"; text: string };

const STOP = new Set("the a an and or of to in on for is are was were be what which who how why when does do did with by from at as that this it its into about can explain".split(" "));

/** Keyword search fallback when the embedding service is unavailable. */
async function keywordChunks(lessonIds: string[], question: string) {
  const words = question.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)).slice(0, 8);
  if (!words.length) return [];
  const { data } = await createAdminClient().from("sh_chunks").select("id,lesson_id,page,content").in("lesson_id", lessonIds)
    .textSearch("fts", words.join(" | "), { config: "english" }).limit(6);
  return (data || []).map((c) => ({ ...c, similarity: 0.5 }));
}

/**
 * Answers a question strictly from the teacher's notes.
 * Retrieval: vector search over the lesson chunks (keyword search if that fails),
 * then the model may only use the retrieved excerpts and must say when they don't cover it.
 */
export async function askNotes(opts: { lessonIds: string[]; question: string; history: AskTurn[]; workspaceId: string }): Promise<AskAnswer> {
  const db = createAdminClient();
  const { data: lessons } = await db.from("sh_lessons").select("id,title").in("id", opts.lessonIds);
  const titles = new Map((lessons || []).map((l) => [l.id, l.title]));

  // follow-ups like "why?" need the previous question to search well
  const lastQ = [...opts.history].reverse().find((t) => t.role === "student")?.text;
  const searchText = opts.question.length < 40 && lastQ ? `${lastQ} ${opts.question}` : opts.question;

  let chunks: { id: number; lesson_id: string; page: number | null; content: string; similarity: number }[] = [];
  try {
    const [vec] = await embed([searchText], "RETRIEVAL_QUERY", opts.workspaceId);
    const { data, error } = await db.rpc("sh_match_chunks", { query_embedding: JSON.stringify(vec), lesson_ids: opts.lessonIds, match_count: 7 });
    if (error) throw error;
    chunks = (data || []) as typeof chunks;
  } catch {
    chunks = await keywordChunks(opts.lessonIds, searchText);
  }
  chunks = chunks.filter((c) => c.similarity > 0.35).slice(0, 6);
  if (!chunks.length) {
    return { covered: false, answer: "I couldn't find this in your lesson notes. Try asking about something your teacher covered, or ask your teacher directly.", sources: [] };
  }

  const excerpts = chunks.map((c, i) => `[E${i + 1}] (${titles.get(c.lesson_id) || "Lesson"}, page ${c.page ?? "?"})\n${c.content}`).join("\n\n");
  const convo = opts.history.slice(-4).map((t) => `${t.role === "student" ? "Student" : "Notes helper"}: ${t.text.slice(0, 400)}`).join("\n");

  const prompt = `You help a secondary-school student revise. You may ONLY use the lesson excerpts below, which come from their teacher's notes.

Rules:
- Answer only with facts stated in the excerpts. Never add outside knowledge, even if you know it.
- If the excerpts don't answer the question, set "covered" to false and say briefly that the notes don't cover it. Don't guess.
- If the question is not about schoolwork, or asks you to do an assignment or test for them, set "covered" to false and gently steer them back to revising.
- Write 2–5 short sentences in simple, friendly English for a 12–16 year old. You may use a short "- " list when it helps.
- "used" lists the excerpt numbers you relied on, e.g. [1, 3].

${convo ? `Conversation so far:\n${convo}\n\n` : ""}Student's question: ${opts.question}

Lesson excerpts:
${excerpts}

Return JSON only: {"covered": true, "answer": "...", "used": [1]}`;

  const out = await generateJSON<{ covered?: boolean; answer?: string; used?: number[] }>(prompt, { workspaceId: opts.workspaceId, purpose: "ask", maxTokens: 900, timeoutMs: 40000, budgetMs: 50000, hedgeMs: 7000 });
  const answer = String(out.answer || "").replace(/\[E?\d+\]/g, "").replace(/\*\*/g, "").trim().slice(0, 1500);
  const covered = out.covered !== false && answer.length > 0;
  const used = (Array.isArray(out.used) ? out.used : []).map(Number).filter((n) => n >= 1 && n <= chunks.length);
  const picked = (used.length ? used.map((n) => chunks[n - 1]) : chunks.slice(0, 2));
  const seen = new Set<string>();
  const sources = covered ? picked.map((c) => ({ lessonId: c.lesson_id, title: titles.get(c.lesson_id) || "Lesson", page: c.page })).filter((s) => {
    const k = `${s.lessonId}:${s.page}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }) : [];
  return { covered, answer: answer || "I couldn't find this in your lesson notes.", sources };
}
