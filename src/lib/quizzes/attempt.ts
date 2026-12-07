import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { QuizQuestion, QuizSettings, sanitizeSettings } from "./types";

export const GRACE_S = 30; // network slack after the timer ends

export interface StudentQuiz {
  id: string; title: string; status: string; class_id: string; workspace_id: string; due_at: string | null;
  settings: QuizSettings; questions: QuizQuestion[]; className: string;
}

/** A published/closed quiz the student may see (they must be in its class). */
export async function loadStudentQuiz(quizId: string, studentId: string): Promise<StudentQuiz | null> {
  if (!/^[0-9a-f-]{36}$/i.test(quizId)) return null;
  const db = createAdminClient();
  const { data: quiz } = await db.from("sh_quizzes").select("id,title,status,class_id,workspace_id,due_at,settings,sh_classes(name)").eq("id", quizId).maybeSingle();
  if (!quiz || quiz.status === "draft" || !quiz.class_id) return null;
  const { data: enr } = await db.from("sh_enrollments").select("student_id").eq("class_id", quiz.class_id).eq("student_id", studentId).maybeSingle();
  if (!enr) return null;
  const { data: qs } = await db.from("sh_questions").select("id,type,prompt,options,answer,explanation,source_page,concept").eq("quiz_id", quizId).order("position");
  return {
    ...quiz,
    settings: sanitizeSettings(quiz.settings),
    className: (quiz.sh_classes as unknown as { name: string } | null)?.name || "",
    questions: (qs || []).map((q) => ({ ...q, explanation: q.explanation || "", concept: q.concept || "" })) as QuizQuestion[],
  } as StudentQuiz;
}

export type OrderEntry = { q: string; o?: number[] };

function shuffled<T>(a: T[]) {
  const n = [...a];
  for (let i = n.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [n[i], n[j]] = [n[j], n[i]];
  }
  return n;
}

/** Per-student order of questions (and multiple-choice options) when shuffling is on. */
export function buildOrder(questions: QuizQuestion[], shuffle: boolean): OrderEntry[] {
  const list = shuffle ? shuffled(questions) : questions;
  return list.map((q) => (q.type === "mcq" ? { q: q.id, o: shuffle ? shuffled(q.options.map((_, i) => i)) : q.options.map((_, i) => i) } : { q: q.id }));
}

/** Questions as the student sees them: no answers, options keep their original index. */
export function publicQuestions(questions: QuizQuestion[], order: OrderEntry[]) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  return order.map((e) => byId.get(e.q)).filter(Boolean).map((q, i) => {
    const e = order[i];
    return {
      id: q!.id, type: q!.type, prompt: q!.prompt,
      options: q!.type === "mcq" ? (e.o || q!.options.map((_, j) => j)).filter((j) => j < q!.options.length).map((j) => ({ i: j, text: q!.options[j] })) : q!.type === "tf" ? [{ i: 1, text: "True" }, { i: 0, text: "False" }] : [],
    };
  });
}
export type PublicQuestion = ReturnType<typeof publicQuestions>[number];

/** Student answers: mcq → original option index, tf → 1/0, short → text. */
export type Answers = Record<string, number | string>;

export function cleanAnswers(raw: unknown, questions: QuizQuestion[]): Answers {
  const out: Answers = {};
  if (!raw || typeof raw !== "object") return out;
  const byId = new Map(questions.map((q) => [q.id, q]));
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    const q = byId.get(id);
    if (!q) continue;
    if (q.type === "short" && typeof v === "string") out[id] = v.slice(0, 200);
    else if (q.type !== "short" && typeof v === "number" && Number.isInteger(v)) out[id] = v;
  }
  return out;
}

const norm = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\b(a|an|the)\b/g, " ").replace(/\s+/g, " ").trim();

function lev(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** Short answers forgive capitals, punctuation, "the/a", and small typos in longer words. */
export function shortMatches(given: string, accepted: string[]) {
  const g = norm(given);
  if (!g) return false;
  return accepted.some((a) => {
    const n = norm(a);
    if (g === n) return true;
    const allowed = n.length >= 9 ? 2 : n.length >= 5 ? 1 : 0;
    return allowed > 0 && lev(g, n) <= allowed;
  });
}

export function isCorrect(q: QuizQuestion, v: number | string | undefined) {
  if (v === undefined || v === "") return false;
  if (q.type === "mcq") return v === q.answer.index;
  if (q.type === "tf") return (v === 1) === !!q.answer.value;
  return typeof v === "string" && shortMatches(v, q.answer.accepted || []);
}

export function grade(questions: QuizQuestion[], answers: Answers) {
  const results: Record<string, boolean> = {};
  let score = 0;
  for (const q of questions) {
    results[q.id] = isCorrect(q, answers[q.id]);
    if (results[q.id]) score++;
  }
  return { score, max: questions.length, results };
}

export function deadlineOf(startedAt: string, settings: QuizSettings) {
  return settings.time_limit_min ? new Date(new Date(startedAt).getTime() + settings.time_limit_min * 60000) : null;
}

/** Grades and closes an attempt. Safe to call twice (only the first submit counts). */
export async function finalizeAttempt(attempt: { id: string; started_at: string; best_score: number | null; quiz_id: string; student_id: string }, quiz: StudentQuiz, answers: Answers, tabSwitches: number) {
  const g = grade(quiz.questions, answers);
  const now = new Date();
  const deadline = deadlineOf(attempt.started_at, quiz.settings);
  const end = deadline && now > deadline ? deadline : now;
  const db = createAdminClient();
  const { data } = await db.from("sh_attempts").update({
    answers, score: g.score, max_score: g.max, results: g.results, submitted_at: now.toISOString(),
    duration_s: Math.max(1, Math.round((end.getTime() - new Date(attempt.started_at).getTime()) / 1000)),
    tab_switches: Math.max(0, Math.min(999, Math.round(tabSwitches))),
    best_score: Math.max(attempt.best_score ?? 0, g.score),
  }).eq("id", attempt.id).is("submitted_at", null).select("id").maybeSingle();
  if (data) await db.from("sh_events").insert({ type: "quiz_submit", meta: { quiz: quiz.id, attempt: attempt.id, score: g.score, max: g.max } });
  return g;
}
