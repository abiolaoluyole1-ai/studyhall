import { ArrowLeft, BookOpen, ClipboardCheck, Users } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTeacher } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import AddStudents from "./AddStudents";
import AskToggle from "./AskToggle";
import ShareCode from "./ShareCode";

export const dynamic = "force-dynamic";
export const metadata = { title: "Class" };

const ago = (iso: string | null) => {
  if (!iso) return "never";
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  return s < 3600 ? `${Math.max(1, Math.round(s / 60))} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago` : `${Math.round(s / 86400)} d ago`;
};

export default async function ClassPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getTeacher();
  if (!t) redirect(`/login?next=/app/classes/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = createAdminClient();
  const { data: cls } = await db.from("sh_classes").select("*").eq("id", id).maybeSingle();
  if (!cls || cls.workspace_id !== t.workspace.id) notFound();
  const [{ data: enr }, { data: lessons }, { data: quizzes }] = await Promise.all([
    db.from("sh_enrollments").select("joined_at, sh_students(id,display_name,student_code,last_seen_at)").eq("class_id", id).order("joined_at", { ascending: false }),
    db.from("sh_lessons").select("id,title,status,created_at").eq("class_id", id).order("created_at", { ascending: false }),
    db.from("sh_quizzes").select("id,title,status,due_at").eq("class_id", id).order("created_at", { ascending: false }),
  ]);
  type S = { joined_at: string; sh_students: { id: string; display_name: string; student_code: string; last_seen_at: string | null } };
  const students = ((enr || []) as unknown as S[]).filter((e) => e.sh_students);

  return (
    <div>
      <section className="glow-hero">
        <div className="mx-auto max-w-6xl px-5 pt-6 pb-8 rise">
          <Link href="/app/classes" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} /> Classes</Link>
          <div className="mt-4 grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-6 items-center">
            <div>
              <p className="eyebrow">{cls.subject || "Class"}</p>
              <h1 className="h-display text-4xl sm:text-5xl mt-2">{cls.name}</h1>
              <div className="mt-5 flex flex-wrap gap-2">
                <span className="badge badge-brand !text-sm !px-3 !py-1.5"><Users size={14} /> {students.length} students</span>
                <span className="badge badge-brand !text-sm !px-3 !py-1.5"><BookOpen size={14} /> {lessons?.length ?? 0} lessons</span>
                <span className="badge badge-brand !text-sm !px-3 !py-1.5"><ClipboardCheck size={14} /> {quizzes?.length ?? 0} exams</span>
              </div>
            </div>
            <div>
              <ShareCode code={cls.join_code} className={cls.name} school={t.workspace.name} />
              <AskToggle classId={cls.id} initial={cls.allow_ask} />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-6 mt-8">
        <section>
          <div className="flex items-end justify-between">
            <h2 className="h-section text-2xl">Lesson notes</h2>
            <Link href={`/app/lessons/new?class=${cls.id}`} className="btn btn-primary btn-sm">Add a lesson</Link>
          </div>
          {!lessons?.length ? (
            <div className="card-lg mt-4 p-8 text-center">
              <span className="inline-grid place-items-center w-14 h-14 rounded-2xl bg-brand-50 text-brand-500"><BookOpen size={24} /></span>
              <p className="mt-4 font-bold">Add your first lesson</p>
              <p className="text-sm text-muted mt-1 max-w-sm mx-auto">Upload your notes (PDF, Word or text) or use a sample lesson. Studyhall drafts a quiz, flashcards and a summary for you to approve.</p>
            </div>
          ) : (
            <ul className="mt-4 card divide-y divide-line">
              {lessons.map((l) => (
                <li key={l.id}><Link href={`/app/lessons/${l.id}`} className="flex items-center gap-3 px-5 py-4 hover:bg-brand-50/40"><BookOpen size={18} className="text-brand-500" /><span className="flex-1 font-semibold">{l.title}</span><span className={`badge ${l.status === "ready" ? "badge-ok" : l.status === "failed" ? "badge-crit" : "badge-sun"}`}>{l.status}</span></Link></li>
              ))}
            </ul>
          )}
          {!!quizzes?.length && (
            <>
              <h3 className="font-extrabold text-lg mt-8">Exams</h3>
              <ul className="mt-3 card divide-y divide-line">
                {quizzes.map((q) => (
                  <li key={q.id}><Link href={`/app/quizzes/${q.id}`} className="flex items-center gap-3 px-5 py-4 hover:bg-brand-50/40"><ClipboardCheck size={18} className="text-brand-500" /><span className="flex-1 min-w-0 font-semibold truncate">{q.title}</span><span className={`badge ${q.status === "published" ? "badge-ok" : q.status === "closed" ? "badge-info" : "badge-sun"}`}>{q.status === "published" ? "Live" : q.status === "closed" ? "Closed" : "Draft"}</span></Link></li>
                ))}
              </ul>
            </>
          )}
        </section>
        <section>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="h-section text-2xl">Students</h2>
            <div className="flex flex-wrap gap-2">
              {students.length > 0 && <Link href={`/app/classes/${cls.id}/reports`} className="btn btn-soft btn-sm">Report cards</Link>}
              {students.length > 0 && <Link href={`/app/classes/${cls.id}/gradebook`} className="btn btn-ghost btn-sm">Scores</Link>}
              {students.length > 0 && <Link href={`/app/classes/${cls.id}/codes`} className="btn btn-ghost btn-sm">Exam numbers</Link>}
              <AddStudents classId={cls.id} />
            </div>
          </div>
          {!students.length ? (
            <div className="card-lg mt-4 p-8 text-center">
              <span className="inline-grid place-items-center w-14 h-14 rounded-2xl bg-sun-bg text-[#9a6200]"><Users size={24} /></span>
              <p className="mt-4 font-bold">No students yet</p>
              <p className="text-sm text-muted mt-1">Add your class list (each student gets an exam number), or share the class code so students join on their phones.</p>
            </div>
          ) : (
            <ul className="mt-4 card divide-y divide-line">
              {students.map(({ sh_students: s }) => (
                <li key={s.id} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="grid place-items-center w-9 h-9 rounded-full bg-brand-50 text-brand-600 text-sm font-bold">{s.display_name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}</span>
                  <span className="flex-1 min-w-0"><span className="block font-semibold truncate">{s.display_name}</span><span className="block text-xs text-muted">Exam no. <span className="font-mono font-bold text-ink">{s.student_code}</span> · last seen {ago(s.last_seen_at)}</span></span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
