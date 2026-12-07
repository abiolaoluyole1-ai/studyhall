import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadTeacherQuiz, TeacherQuiz } from "./load";
import { correctText, QuizQuestion } from "./types";

export interface StudentRow {
  id: string; name: string; code: string;
  status: "not_started" | "in_progress" | "submitted";
  answered: number; score: number | null; max: number | null; pct: number | null;
  durationS: number | null; tabSwitches: number; startedAt: string | null; submittedAt: string | null;
  attemptId: string | null; attemptNo: number; results: Record<string, boolean>;
}
export interface QuestionStat { id: string; n: number; prompt: string; concept: string; correctText: string; answered: number; right: number; pct: number | null; topWrong: { text: string; count: number } | null }
export interface TopicStat { topic: string; right: number; total: number; pct: number }
export interface QuizResults {
  quiz: Pick<TeacherQuiz, "id" | "title" | "status" | "class_id" | "settings" | "due_at">;
  className: string | null;
  students: StudentRow[];
  questions: QuestionStat[];
  topics: TopicStat[];
  stats: { enrolled: number; started: number; submitted: number; avgPct: number | null; high: number | null; low: number | null; avgDurationS: number | null; flagged: number };
  updatedAt: string;
}

function answerText(q: QuizQuestion, v: unknown) {
  if (v === undefined || v === "" || v === null) return null;
  if (q.type === "mcq") return q.options[v as number] ?? null;
  if (q.type === "tf") return v === 1 ? "True" : "False";
  return String(v).trim().toLowerCase();
}

/** Everything the teacher's live results screen needs, computed on the server. */
export async function quizResults(quizId: string, workspaceId: string): Promise<QuizResults | null> {
  const quiz = await loadTeacherQuiz(quizId, workspaceId);
  if (!quiz) return null;
  const db = createAdminClient();
  const [{ data: enr }, { data: atts }, { data: cls }] = await Promise.all([
    quiz.class_id ? db.from("sh_enrollments").select("sh_students(id,display_name,student_code)").eq("class_id", quiz.class_id) : Promise.resolve({ data: [] }),
    db.from("sh_attempts").select("id,student_id,started_at,submitted_at,score,max_score,answers,results,tab_switches,duration_s,attempt_no,sh_students(id,display_name,student_code)").eq("quiz_id", quiz.id),
    quiz.class_id ? db.from("sh_classes").select("name").eq("id", quiz.class_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  type S = { id: string; display_name: string; student_code: string };
  const people = new Map<string, S>();
  for (const e of (enr || []) as unknown as { sh_students: S }[]) if (e.sh_students) people.set(e.sh_students.id, e.sh_students);
  const byStudent = new Map<string, NonNullable<typeof atts>[number]>();
  for (const a of atts || []) {
    byStudent.set(a.student_id, a);
    const s = a.sh_students as unknown as S | null;
    if (s && !people.has(s.id)) people.set(s.id, s); // left the class but has an attempt
  }

  const qIds = new Set(quiz.questions.map((q) => q.id));
  const students: StudentRow[] = [...people.values()].map((s): StudentRow => {
    const a = byStudent.get(s.id);
    const answers = (a?.answers || {}) as Record<string, unknown>;
    const answered = Object.entries(answers).filter(([k, v]) => qIds.has(k) && v !== "" && v !== null && v !== undefined).length;
    const submitted = !!a?.submitted_at;
    const pct = submitted && a?.max_score ? Math.round(((a.score ?? 0) / a.max_score) * 100) : null;
    return {
      id: s.id, name: s.display_name, code: s.student_code,
      status: submitted ? "submitted" : a ? "in_progress" : "not_started",
      answered, score: submitted ? a!.score : null, max: submitted ? a!.max_score : null, pct,
      durationS: submitted ? a!.duration_s : null, tabSwitches: a?.tab_switches || 0,
      startedAt: a?.started_at || null, submittedAt: a?.submitted_at || null, attemptId: a?.id || null, attemptNo: a?.attempt_no || 0,
      results: submitted ? ((a!.results || {}) as Record<string, boolean>) : {},
    };
  }).sort((x, y) => {
    const rank = { submitted: 0, in_progress: 1, not_started: 2 };
    return rank[x.status] - rank[y.status] || (y.pct ?? -1) - (x.pct ?? -1) || x.name.localeCompare(y.name);
  });

  const done = (atts || []).filter((a) => a.submitted_at);
  const questions: QuestionStat[] = quiz.questions.map((q, i) => {
    let right = 0, answered = 0;
    const wrong = new Map<string, number>();
    for (const a of done) {
      const res = (a.results || {}) as Record<string, boolean>;
      if (!(q.id in res)) continue;
      answered++;
      if (res[q.id]) right++;
      else {
        const t = answerText(q, (a.answers as Record<string, unknown>)?.[q.id]) ?? "(left blank)";
        wrong.set(t, (wrong.get(t) || 0) + 1);
      }
    }
    const top = [...wrong.entries()].sort((x, y) => y[1] - x[1])[0];
    return {
      id: q.id, n: i + 1, prompt: q.prompt, concept: q.concept || "General", correctText: correctText(q), answered, right,
      pct: answered ? Math.round((right / answered) * 100) : null, topWrong: top ? { text: top[0], count: top[1] } : null,
    };
  });

  const tmap = new Map<string, { right: number; total: number }>();
  for (const q of questions) {
    const t = tmap.get(q.concept) || { right: 0, total: 0 };
    t.right += q.right; t.total += q.answered;
    tmap.set(q.concept, t);
  }
  const topics = [...tmap.entries()].filter(([, v]) => v.total > 0).map(([topic, v]) => ({ topic, ...v, pct: Math.round((v.right / v.total) * 100) })).sort((a, b) => a.pct - b.pct);

  const pcts = students.filter((s) => s.pct !== null).map((s) => s.pct!);
  const durs = students.filter((s) => s.durationS).map((s) => s.durationS!);
  return {
    quiz: { id: quiz.id, title: quiz.title, status: quiz.status, class_id: quiz.class_id, settings: quiz.settings, due_at: quiz.due_at },
    className: cls?.name ?? null,
    students, questions, topics,
    stats: {
      enrolled: people.size, started: students.filter((s) => s.status !== "not_started").length, submitted: pcts.length,
      avgPct: pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null,
      high: pcts.length ? Math.max(...pcts) : null, low: pcts.length ? Math.min(...pcts) : null,
      avgDurationS: durs.length ? Math.round(durs.reduce((a, b) => a + b, 0) / durs.length) : null,
      flagged: students.filter((s) => s.tabSwitches > 0).length,
    },
    updatedAt: new Date().toISOString(),
  };
}
