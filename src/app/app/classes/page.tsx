import { ClipboardCheck, GraduationCap, Users } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTeacher } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import CreateClass from "../CreateClass";

export const dynamic = "force-dynamic";
export const metadata = { title: "Classes" };

export default async function ClassesPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const autoOpen = (await searchParams).new === "1";
  const t = await getTeacher();
  if (!t) redirect("/login?next=/app/classes");
  const db = createAdminClient();
  const ws = t.workspace.id;
  const [{ data: classes }] = await Promise.all([
    db.from("sh_classes").select("id,name,subject,join_code,created_at,sh_enrollments(count),sh_quizzes(count)").eq("workspace_id", ws).eq("archived", false).order("created_at", { ascending: false }),
    db.from("sh_profiles").update({ last_active_at: new Date().toISOString() }).eq("id", t.id),
  ]);
  type Row = { id: string; name: string; subject: string | null; join_code: string; sh_enrollments: { count: number }[]; sh_quizzes: { count: number }[] };
  const rows = (classes || []) as unknown as Row[];
  const students = rows.reduce((n, c) => n + (c.sh_enrollments?.[0]?.count ?? 0), 0);

  return (
    <div>
      <section className="glow-hero">
        <div className="mx-auto max-w-6xl px-5 pt-8 pb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 rise">
          <div>
            <p className="eyebrow"><GraduationCap size={15} /> Classes</p>
            <h1 className="h-display text-4xl sm:text-5xl mt-2">Your classes</h1>
            <p className="text-muted mt-2">{rows.length} classes · {students} students</p>
          </div>
          <CreateClass autoOpen={autoOpen} />
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-5 mt-8">
        {rows.length === 0 ? (
          <div className="card-lg p-10 text-center">
            <span className="inline-grid place-items-center w-16 h-16 rounded-3xl bg-brand-50 text-brand-500"><GraduationCap size={28} /></span>
            <p className="mt-5 text-xl font-extrabold tracking-tight">Create your first class</p>
            <p className="mt-1 text-muted max-w-sm mx-auto">Then add your class list. Each student gets an exam number, or they can join on their phones with the class code.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {rows.map((c) => (
              <Link key={c.id} href={`/app/classes/${c.id}`} className="card-lg p-6 hover:-translate-y-0.5 transition block">
                <div className="flex items-start justify-between gap-3">
                  <span className="grid place-items-center w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-400 to-navy text-white font-extrabold">{c.name.slice(0, 1).toUpperCase()}</span>
                  <span className="badge badge-sun font-mono tracking-wider">{c.join_code}</span>
                </div>
                <p className="mt-4 text-lg font-extrabold tracking-tight">{c.name}</p>
                <p className="text-sm text-muted">{c.subject || "No subject"}</p>
                <div className="mt-4 flex gap-4 text-sm font-semibold text-ink-2">
                  <span className="inline-flex items-center gap-1.5"><Users size={15} className="text-brand-500" /> {c.sh_enrollments?.[0]?.count ?? 0} students</span>
                  <span className="inline-flex items-center gap-1.5"><ClipboardCheck size={15} className="text-brand-500" /> {c.sh_quizzes?.[0]?.count ?? 0} exams</span>
                </div>
              </Link>
            ))}
            <CreateClass variant="card" />
          </div>
        )}
      </div>
    </div>
  );
}
