import { ArrowLeft, BookOpen, CheckCircle2, Clock, Eye, RotateCcw, XCircle } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getHall } from "@/lib/hall";
import { Answers, loadStudentQuiz } from "@/lib/quizzes/attempt";
import HallDone from "./HallDone";
import { band, correctText, QuizQuestion } from "@/lib/quizzes/types";
import { getStudent } from "@/lib/student";
import { createAdminClient } from "@/lib/supabase/admin";
import SlipButton from "./SlipButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your result" };

function givenText(q: QuizQuestion, v: number | string | undefined) {
  if (v === undefined || v === "") return null;
  if (q.type === "mcq") return q.options[v as number] ?? null;
  if (q.type === "tf") return v === 1 ? "True" : "False";
  return String(v);
}

export default async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const student = await getStudent();
  if (!student) redirect(`/q/${id}`);
  const quiz = await loadStudentQuiz(id, student.id);
  if (!quiz) notFound();
  const { data: a } = await createAdminClient().from("sh_attempts").select("*").eq("quiz_id", quiz.id).eq("student_id", student.id).maybeSingle();
  if (!a?.submitted_at) redirect(`/q/${id}`);

  if (await getHall()) {
    return <HallDone name={student.display_name} title={quiz.title} score={quiz.settings.show_answers ? { score: a.score ?? 0, max: a.max_score ?? 0 } : null} />;
  }
  const answers = (a.answers || {}) as Answers;
  const results = (a.results || {}) as Record<string, boolean>;
  const score = a.score ?? 0;
  const max = a.max_score || quiz.questions.length || 1;
  const pct = Math.round((score / max) * 100);
  const b = band(pct);
  const topics = new Map<string, { right: number; total: number }>();
  for (const q of quiz.questions) {
    const t = q.concept || "General";
    const cur = topics.get(t) || { right: 0, total: 0 };
    cur.total++;
    if (results[q.id]) cur.right++;
    topics.set(t, cur);
  }
  const topicList = [...topics.entries()].sort((x, y) => x[1].right / x[1].total - y[1].right / y[1].total);
  const canRetake = !quiz.settings.one_attempt && quiz.status === "published" && !(quiz.due_at && new Date(quiz.due_at) < new Date());
  const R = 54, C = 2 * Math.PI * R;
  const ringColor = { ok: "var(--ok)", brand: "var(--brand-500)", sun: "var(--sun)", crit: "var(--crit)" }[b.tone];

  return (
    <div className="pb-12">
      <section className="bg-navy text-white relative overflow-hidden">
        <div className="absolute inset-0 dot-grid opacity-[0.07] pointer-events-none" />
        <div className="relative mx-auto max-w-3xl px-5 pt-6 pb-10">
          <Link href="/me" className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/60 hover:text-white"><ArrowLeft size={16} /> My classes</Link>
          <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-6 rise">
            <div className="relative w-40 h-40 shrink-0 mx-auto sm:mx-0">
              <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle cx="64" cy="64" r={R} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="12" />
                <circle cx="64" cy="64" r={R} fill="none" stroke={ringColor} strokeWidth="12" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} />
              </svg>
              <div className="absolute inset-0 grid place-items-center text-center">
                <div><p className="text-4xl font-extrabold tnum leading-none">{score}<span className="text-white/50 text-2xl">/{max}</span></p><p className="text-sm text-white/60 mt-1 tnum">{pct}%</p></div>
              </div>
            </div>
            <div className="text-center sm:text-left">
              <p className="text-sm font-semibold text-sun">{quiz.title}</p>
              <h1 className="h-display text-4xl sm:text-5xl mt-1">{b.label}{b.tone === "ok" ? "!" : ""}</h1>
              <p className="text-white/75 mt-2">{b.note}</p>
              <div className="mt-4 flex flex-wrap justify-center sm:justify-start gap-2 text-xs font-semibold">
                {a.duration_s && <span className="rounded-full bg-white/10 px-3 py-1.5 inline-flex items-center gap-1.5"><Clock size={13} /> {Math.floor(a.duration_s / 60)}m {a.duration_s % 60}s</span>}
                {a.attempt_no > 1 && <span className="rounded-full bg-white/10 px-3 py-1.5">Attempt {a.attempt_no} · best {a.best_score}/{max}</span>}
                {a.tab_switches > 0 && <span className="rounded-full bg-sun/20 text-sun px-3 py-1.5 inline-flex items-center gap-1.5"><Eye size={13} /> Left the quiz {a.tab_switches}×</span>}
              </div>
            </div>
          </div>
          <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <SlipButton attemptId={a.id} />
            {canRetake ? <Link href={`/q/${quiz.id}`} className="btn btn-ghost !bg-white/10 !text-white !border-white/20"><RotateCcw size={16} /> Retake quiz</Link>
              : <Link href="/me" className="btn btn-ghost !bg-white/10 !text-white !border-white/20"><BookOpen size={16} /> Back to my classes</Link>}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-5">
        <section className="card-lg p-6 mt-6">
          <h2 className="font-extrabold text-lg">How you did by topic</h2>
          <ul className="mt-4 space-y-3.5">
            {topicList.map(([t, v]) => {
              const p = Math.round((v.right / v.total) * 100);
              return (
                <li key={t}>
                  <div className="flex items-center justify-between text-sm"><span className="font-semibold">{t}</span><span className="text-muted tnum">{v.right}/{v.total}</span></div>
                  <div className="mt-1.5 h-2.5 rounded-full bg-brand-50 overflow-hidden"><div className={`h-full rounded-full ${p >= 70 ? "bg-ok" : p >= 40 ? "bg-sun" : "bg-crit"}`} style={{ width: `${Math.max(4, p)}%` }} /></div>
                </li>
              );
            })}
          </ul>
        </section>

        {quiz.settings.show_answers ? (
          <section className="mt-8">
            <h2 className="h-section text-2xl">Your answers</h2>
            <ol className="mt-4 space-y-3">
              {quiz.questions.map((q, i) => {
                const ok = !!results[q.id];
                const given = givenText(q, answers[q.id]);
                return (
                  <li key={q.id} className={`card p-5 border-l-4 ${ok ? "!border-l-ok" : "!border-l-crit"}`}>
                    <div className="flex items-start gap-3">
                      {ok ? <CheckCircle2 size={22} className="text-ok shrink-0" /> : <XCircle size={22} className="text-crit shrink-0" />}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-muted">Question {i + 1}{q.concept ? ` · ${q.concept}` : ""}</p>
                        <p className="font-semibold mt-1 leading-snug">{q.prompt}</p>
                        <dl className="mt-3 grid gap-1.5 text-sm">
                          <div className="flex gap-2"><dt className="text-muted w-24 shrink-0">You said</dt><dd className={`font-semibold ${ok ? "text-ok" : "text-crit"}`}>{given ?? <span className="italic">No answer</span>}</dd></div>
                          {!ok && <div className="flex gap-2"><dt className="text-muted w-24 shrink-0">Right answer</dt><dd className="font-semibold text-ok">{correctText(q)}</dd></div>}
                        </dl>
                        {q.explanation && <p className="mt-3 rounded-xl bg-brand-50/70 px-3 py-2.5 text-sm text-ink-2">{q.explanation}{q.source_page ? <span className="text-brand-600 font-semibold"> (See page {q.source_page} of your notes.)</span> : null}</p>}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        ) : (
          <div className="card p-5 mt-6 text-sm text-muted">Your teacher will go through the answers with the class.</div>
        )}
      </div>
    </div>
  );
}
