/**
 * Shared quiz shapes (used by server and client).
 * Answer formats:
 *  - mcq:   options = 2–6 strings, answer = { index }
 *  - tf:    options = ["True","False"], answer = { value }
 *  - short: options = [], answer = { accepted: string[] }  (matched case/space-insensitively)
 */
export type QType = "mcq" | "tf" | "short";

export interface QuizQuestion {
  id: string;
  type: QType;
  prompt: string;
  options: string[];
  answer: { index?: number; value?: boolean; accepted?: string[] };
  explanation: string;
  source_page: number | null;
  concept: string;
}

export interface QuizSettings {
  time_limit_min: number; // 0 = no limit
  shuffle: boolean;
  one_attempt: boolean;
  show_answers: boolean;
}

export const DEFAULT_SETTINGS: QuizSettings = { time_limit_min: 15, shuffle: true, one_attempt: true, show_answers: true };

export const TYPE_LABEL: Record<QType, string> = { mcq: "Multiple choice", tf: "True / false", short: "Short answer" };

const clip = (s: unknown, n: number) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);

/** Cleans one question from an untrusted source. Returns null when it can't be made valid. */
export function sanitizeQuestion(q: Partial<QuizQuestion>, fallbackId: string): QuizQuestion | null {
  const type = q.type as QType;
  if (!["mcq", "tf", "short"].includes(type)) return null;
  const prompt = clip(q.prompt, 600);
  if (prompt.length < 3) return null;
  const page = Number(q.source_page);
  const base = {
    id: typeof q.id === "string" && /^[0-9a-f-]{36}$/i.test(q.id) ? q.id : fallbackId,
    type,
    prompt,
    explanation: clip(q.explanation, 800),
    source_page: Number.isInteger(page) && page > 0 && page < 10000 ? page : null,
    concept: clip(q.concept, 60),
  };
  const a = (q.answer || {}) as QuizQuestion["answer"];
  if (type === "mcq") {
    const options = (Array.isArray(q.options) ? q.options : []).map((o) => clip(o, 240)).filter(Boolean).slice(0, 6);
    if (options.length < 2 || new Set(options.map((o) => o.toLowerCase())).size !== options.length) return null;
    const index = Number(a.index);
    if (!Number.isInteger(index) || index < 0 || index >= options.length) return null;
    return { ...base, options, answer: { index } };
  }
  if (type === "tf") {
    if (typeof a.value !== "boolean") return null;
    return { ...base, options: ["True", "False"], answer: { value: a.value } };
  }
  const accepted = [...new Set((Array.isArray(a.accepted) ? a.accepted : []).map((s) => clip(s, 80)).filter(Boolean))].slice(0, 6);
  if (!accepted.length) return null;
  return { ...base, options: [], answer: { accepted } };
}

/** Text form of the correct answer, for display. */
export function correctText(q: QuizQuestion) {
  if (q.type === "mcq") return q.options[q.answer.index ?? 0];
  if (q.type === "tf") return q.answer.value ? "True" : "False";
  return (q.answer.accepted || []).join(" / ");
}

export function sanitizeSettings(s: Partial<QuizSettings> | undefined): QuizSettings {
  const t = Number(s?.time_limit_min);
  return {
    time_limit_min: Number.isFinite(t) ? Math.min(180, Math.max(0, Math.round(t))) : DEFAULT_SETTINGS.time_limit_min,
    shuffle: s?.shuffle ?? DEFAULT_SETTINGS.shuffle,
    one_attempt: s?.one_attempt ?? DEFAULT_SETTINGS.one_attempt,
    show_answers: s?.show_answers ?? DEFAULT_SETTINGS.show_answers,
  };
}

/** Why a quiz can't be published yet, or null when it's ready. */
export function publishProblem(q: { class_id: string | null; questions: QuizQuestion[] }) {
  if (!q.class_id) return "Choose which class gets this quiz.";
  if (!q.questions.length) return "Add at least one question.";
  return null;
}

/** Plain-language grade band for a percentage. */
export function band(pct: number) {
  if (pct >= 80) return { label: "Excellent", note: "Outstanding work. You really know this lesson.", tone: "ok" };
  if (pct >= 60) return { label: "Good", note: "Solid work. Review the ones you missed to lock it in.", tone: "brand" };
  if (pct >= 40) return { label: "Fair", note: "You're getting there. Go over the topics below.", tone: "sun" };
  return { label: "Keep going", note: "This lesson needs another read. Start with the topics below.", tone: "crit" };
}
