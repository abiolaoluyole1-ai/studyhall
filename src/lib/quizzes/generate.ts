import "server-only";
import { generateJSON } from "@/lib/ai";
import { createAdminClient } from "@/lib/supabase/admin";
import { QType, QuizQuestion, sanitizeQuestion } from "./types";

export type Difficulty = "easy" | "mixed" | "hard";

/** Rebuilds the lesson as "[Page N]" sections from its search chunks, trimmed to fit the model. */
export async function lessonText(lessonId: string, maxChars = 36000) {
  const { data } = await createAdminClient().from("sh_chunks").select("page,content").eq("lesson_id", lessonId).order("id").limit(400);
  const pages = new Map<number, string[]>();
  for (const c of data || []) {
    const p = c.page ?? 1;
    if (!pages.has(p)) pages.set(p, []);
    pages.get(p)!.push(c.content);
  }
  let sections = [...pages.entries()].sort((a, b) => a[0] - b[0]).map(([p, parts]) => `[Page ${p}]\n${parts.join("\n")}`);
  const total = sections.reduce((s, x) => s + x.length, 0);
  if (total > maxChars) {
    // keep every page represented: trim each page proportionally
    const ratio = maxChars / total;
    sections = sections.map((s) => s.slice(0, Math.max(400, Math.floor(s.length * ratio))));
  }
  return sections.join("\n\n");
}

function shuffleMcq(q: QuizQuestion): QuizQuestion {
  if (q.type !== "mcq") return q;
  const correct = q.options[q.answer.index!];
  const opts = [...q.options];
  for (let i = opts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [opts[i], opts[j]] = [opts[j], opts[i]];
  }
  return { ...q, options: opts, answer: { index: opts.indexOf(correct) } };
}

/** Drafts quiz questions grounded in the lesson. The teacher reviews them before publishing. */
export async function draftQuestions(opts: {
  lessonId: string; title: string; concepts: string[]; count: number; types: QType[]; difficulty: Difficulty; workspaceId: string; avoid?: string[]; budgetMs?: number;
}): Promise<{ title: string; questions: QuizQuestion[] }> {
  const text = await lessonText(opts.lessonId);
  if (text.length < 200) throw new Error("This lesson has too little text to make a quiz.");
  const mix = opts.types.map((t) => ({ mcq: "multiple choice (4 options, one correct)", tf: "true/false", short: "short answer (1–4 word answer)" }[t])).join(", ");
  const level = { easy: "mostly recall and understanding", mixed: "a balance of recall, understanding and application", hard: "mostly application, analysis and tricky distinctions" }[opts.difficulty];

  const prompt = `You are an experienced secondary-school teacher writing a fair quiz from the lesson notes below.

Write exactly ${opts.count} questions. Question types to use: ${mix}. Spread the types sensibly.
Difficulty: ${level}.
Rules:
- Every question must be answerable from the notes alone. Never use outside facts.
- Cover different parts of the lesson; don't ask the same thing twice.
- Plain, clear language a 12–16 year old understands. No "all of the above" / "none of the above".
- Multiple choice: 4 options of similar length and style; wrong options must be plausible misconceptions.
- True/false: avoid trick wording and double negatives. Make roughly half of them false.
- Short answer: list every acceptable spelling or synonym in "accepted" (1–4 words each).
- "explanation": 1–2 sentences on why the answer is right, in a teacher's voice.
- "source_page": the [Page N] the answer comes from.
- "concept": a 1–4 word topic label. Prefer these lesson topics when they fit: ${opts.concepts.slice(0, 20).join("; ") || "(choose your own)"}.
${opts.avoid?.length ? `- Do NOT repeat these existing questions: ${opts.avoid.slice(0, 40).map((a) => `"${a.slice(0, 90)}"`).join("; ")}` : ""}

Return JSON only:
{"title": "short quiz title", "questions": [
  {"type": "mcq", "prompt": "...", "options": ["...","...","...","..."], "correct_index": 0, "explanation": "...", "source_page": 1, "concept": "..."},
  {"type": "tf", "prompt": "...", "correct": true, "explanation": "...", "source_page": 1, "concept": "..."},
  {"type": "short", "prompt": "...", "accepted": ["...", "..."], "explanation": "...", "source_page": 1, "concept": "..."}
]}

LESSON: ${opts.title}
${text}`;

  type Raw = { type: string; prompt: string; options?: string[]; correct_index?: number; correct?: boolean; accepted?: string[]; explanation?: string; source_page?: number; concept?: string };
  const out = await generateJSON<{ title?: string; questions?: Raw[] }>(prompt, { workspaceId: opts.workspaceId, purpose: "quiz", maxTokens: 12000, timeoutMs: 120000, budgetMs: opts.budgetMs ?? 150000, hedgeMs: 25000 });
  const questions = (out.questions || [])
    .filter((r) => opts.types.includes(r.type as QType))
    .map((r) => sanitizeQuestion({
      type: r.type as QType, prompt: r.prompt, options: r.options, explanation: r.explanation, source_page: r.source_page ?? null, concept: r.concept,
      answer: r.type === "mcq" ? { index: r.correct_index } : r.type === "tf" ? { value: r.correct } : { accepted: r.accepted },
    } as QuizQuestion, crypto.randomUUID()))
    .filter((q): q is QuizQuestion => !!q)
    .map(shuffleMcq)
    .slice(0, opts.count);
  if (!questions.length) throw new Error("The AI couldn't write usable questions for this lesson. Please try again.");
  return { title: String(out.title || "").trim().slice(0, 120) || `${opts.title} quiz`, questions };
}
