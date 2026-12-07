import { ArrowLeft, BookOpen, CheckCircle2, ChevronRight, ClipboardCheck } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AskPanel from "@/components/lesson/AskPanel";
import { getStudent } from "@/lib/student";
import { askSuggestions, studentClass } from "@/lib/student-access";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Class" };

export default async function StudentClass({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const student = await getStudent();
  if (!student) redirect("/me");
  const cls = await studentClass(id, student.id);
  if (!cls) notFound();
  const db = createAdminClient();
  const [{ data: lessons }, { data: quizzes }, { data: atts }] = await Promise.all([
    db.from("sh_lessons").select("id,title,page_count,key_terms,created_at").eq("class_id", id).eq("status", "ready").order("created_at", { ascending: false }),
    db.from("sh_quizzes").select("id,title,status,due_at").eq("class_id", id).in("status", ["published", "closed"]).order("published_at", { ascending: false }),
    db.from("sh_attempts").select("quiz_id,submitted_at,score,max_score").eq("student_id", student.id),
  ]);
  const att = new Map((atts || []).map((a) => [a.quiz_id, a]));
  const allTerms = (lessons || []).flatMap((l) => (l.key_terms || []) as { term: string }[]);

  return (
    <div className="pb-12">
      <section className="glow-hero">
        <div className="mx-auto max-w-5xl px-5 pt-6 pb-7 rise">
          <Link href="/me" className="flex w-fit items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} /> My classes</Link>
          <p className="eyebrow mt-5">{cls.subject || "Class"} · {cls.workspaceName}</p>
          <h1 className="h-display text-4xl sm:text-5xl mt-2">{cls.name}</h1>
        </div>
      </section>
      <div className="mx-auto max-w-5xl px-5 mt-6 grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6 items-start">
        <div className="space-y-8 min-w-0">
          <section>
            <h2 className="h-section text-2xl">Lessons</h2>
            {!lessons?.length ? <p className="card p-5 mt-4 text-sm text-muted">Your teacher hasn&apos;t shared any lessons yet.</p> : (
              <ul className="mt-4 card divide-y divide-line">
                {lessons.map((l) => (
                  <li key={l.id}><Link href={`/me/lesson/${l.id}`} className="flex items-center gap-3 px-5 py-4 hover:bg-brand-50/40">
                    <span className="grid place-items-center w-10 h-10 rounded-2xl bg-brand-50 text-brand-500 shrink-0"><BookOpen size={18} /></span>
                    <span className="flex-1 min-w-0"><span className="block font-bold truncate">{l.title}</span><span className="block text-xs text-muted">Summary, flashcards and Ask{l.page_count ? ` · ${l.page_count} pages` : ""}</span></span>
                    <ChevronRight size={18} className="text-muted" />
                  </Link></li>
                ))}
              </ul>
            )}
          </section>
          {!!quizzes?.length && (
            <section>
              <h2 className="h-section text-2xl">Exams &amp; tests</h2>
              <ul className="mt-4 card divide-y divide-line">
                {quizzes.map((z) => {
                  const a = att.get(z.id);
                  const done = !!a?.submitted_at;
                  return (
                    <li key={z.id}><Link href={done ? `/q/${z.id}/result` : `/q/${z.id}`} className="flex items-center gap-3 px-5 py-4 hover:bg-brand-50/40">
                      <span className={`grid place-items-center w-10 h-10 rounded-2xl shrink-0 ${done ? "bg-ok-bg text-ok" : "bg-navy text-sun"}`}>{done ? <CheckCircle2 size={18} /> : <ClipboardCheck size={18} />}</span>
                      <span className="flex-1 min-w-0 font-bold truncate">{z.title}</span>
                      {done ? <span className="text-sm font-extrabold tnum">{a!.score}/{a!.max_score}</span> : z.status === "closed" ? <span className="badge badge-info">Closed</span> : <span className="btn btn-brand btn-sm">{a ? "Continue" : "Start"}</span>}
                    </Link></li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
        {!!lessons?.length && (
          <div className="lg:sticky lg:top-24">
            <AskPanel classId={cls.id} scopeLabel={`all ${cls.name} lessons`} showLessonNames suggestions={askSuggestions(allTerms, "the last lesson")} disabled={!cls.allow_ask || cls.archived} />
          </div>
        )}
      </div>
    </div>
  );
}
