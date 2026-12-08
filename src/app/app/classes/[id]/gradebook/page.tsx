import { ArrowLeft, BookMarked } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTeacher } from "@/lib/auth";
import { classStudents, classSubjects, currentTerm, teacherClass } from "@/lib/grades";
import { createAdminClient } from "@/lib/supabase/admin";
import Gradebook from "./Gradebook";

export const dynamic = "force-dynamic";
export const metadata = { title: "Gradebook" };

export default async function GradebookPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ subject?: string }> }) {
  const { id } = await params;
  const t = await getTeacher();
  if (!t) redirect(`/login?next=/app/classes/${id}/gradebook`);
  const cls = await teacherClass(id, t.workspace.id);
  if (!cls) notFound();
  const [term, subjects, students] = await Promise.all([currentTerm(t.workspace.id), classSubjects(cls), classStudents(id)]);
  const want = (await searchParams).subject;
  const subject = subjects.find((s) => s.toLowerCase() === (want || "").toLowerCase()) || subjects[0] || null;
  const db = createAdminClient();
  const [{ data: scores }, { data: exams }] = await Promise.all([
    subject ? db.from("sh_scores").select("student_id,component,score,source").eq("class_id", id).eq("term_id", term.id).ilike("subject", subject) : Promise.resolve({ data: [] }),
    db.from("sh_quizzes").select("id,title,subject,sh_attempts(count)").eq("class_id", id).in("status", ["published", "closed"]).order("published_at", { ascending: false }),
  ]);
  const initial: Record<string, Record<string, { score: number | null; source: string }>> = {};
  for (const s of scores || []) {
    initial[s.student_id] ||= {};
    initial[s.student_id][s.component] = { score: s.score === null ? null : Number(s.score), source: s.source };
  }
  type E = { id: string; title: string; subject: string | null; sh_attempts: { count: number }[] };
  return (
    <div className="pb-14">
      <section className="glow-hero">
        <div className="mx-auto max-w-6xl px-5 pt-6 pb-6 rise">
          <Link href={`/app/results`} className="flex w-fit items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} /> Results</Link>
          <p className="eyebrow mt-5"><BookMarked size={15} /> Gradebook · {term.name}</p>
          <h1 className="h-display text-3xl sm:text-5xl mt-2">{cls.name}</h1>
          <p className="text-sm text-muted mt-1 font-semibold">{term.components.map((c) => `${c.name} ${c.max}`).join(" + ")} = 100</p>
          <p className="text-muted mt-2">CA and exam scores for each subject. Type paper scores, or fill a column from a Studyhall exam. Totals and grades work themselves out.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/app/classes/${id}/reports`} className="btn btn-brand btn-sm">Report cards</Link>
            <Link href="/app/results/term" className="btn btn-ghost btn-sm">Term settings</Link>
          </div>
        </div>
      </section>
      <Gradebook
        key={`${subject}-${term.id}`}
        classId={id} termId={term.id} subject={subject} subjects={subjects}
        components={term.components} grading={term.grading}
        students={students.map((s) => ({ id: s.id, name: s.display_name, code: s.student_code }))}
        initial={initial}
        exams={((exams || []) as unknown as E[]).map((e) => ({ id: e.id, title: e.title, subject: e.subject, attempts: e.sh_attempts?.[0]?.count ?? 0 }))}
      />
    </div>
  );
}
