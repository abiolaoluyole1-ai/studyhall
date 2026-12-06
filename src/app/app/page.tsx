import { BookOpen, ClipboardCheck, GraduationCap, Users } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTeacher } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import CreateClass from "./CreateClass";

export const dynamic = "force-dynamic";
export const metadata = { title: "Classes" };

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Africa/Lagos" }).format(new Date()));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default async function TeacherHome() {
  const t = await getTeacher();
  if (!t) redirect("/login?next=/app");
  const db = createAdminClient();
  const ws = t.workspace.id;
  const [{ data: classes }, { count: lessons }, { count: quizzes }] = await Promise.all([
    db.from("sh_classes").select("id,name,subject,join_code,created_at,sh_enrollments(count),sh_quizzes(count)").eq("workspace_id", ws).eq("archived", false).order("created_at", { ascending: false }),
    db.from("sh_lessons").select("id", { count: "exact", head: true }).eq("workspace_id", ws),
    db.from("sh_quizzes").select("id", { count: "exact", head: true }).eq("workspace_id", ws),
    db.from("sh_profiles").update({ last_active_at: new Date().toISOString() }).eq("id", t.id),
  ]);
  type Row = { id: string; name: string; subject: string | null; join_code: string; sh_enrollments: { count: number }[]; sh_quizzes: { count: number }[] };
  const rows = (classes || []) as unknown as Row[];
  const students = rows.reduce((n, c) => n + (c.sh_enrollments?.[0]?.count ?? 0), 0);
  const first = t.name?.split(" ")[0] || t.email?.split("@")[0];

  return (
    <div>
      <section className="glow-hero">
        <div className="mx-auto max-w-6xl px-5 pt-8 pb-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 rise">
            <div>
              <p className="text-sm font-semibold text-muted">{greeting()},</p>
              <h1 className="h-display text-4xl sm:text-5xl mt-1 capitalize">{first}</h1>
              <p className="text-sm text-muted mt-1">{t.workspace.name}</p>
            </div>
            <CreateClass />
          </div>
          <div className="mt-7 grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { Icon: GraduationCap, label: "Classes", value: rows.length, href: "#classes" },
              { Icon: Users, label: "Students", value: students, href: "#classes" },
              { Icon: BookOpen, label: "Lessons", value: lessons ?? 0, href: "/app/lessons" },
              { Icon: ClipboardCheck, label: "Quizzes", value: quizzes ?? 0, href: "/app/quizzes" },
            ].map(({ Icon, label, value, href }) => (
              <Link key={label} href={href} className="card p-4 sm:p-5 hover:shadow-card transition">
                <span className="flex items-center gap-2 text-sm font-semibold text-muted"><span className="grid place-items-center w-8 h-8 rounded-xl bg-brand-50 text-brand-500"><Icon size={16} /></span>{label}</span>
                <span className="block mt-3 text-3xl font-extrabold tracking-tight tnum">{value}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5" id="classes">
        <h2 className="h-section text-2xl mt-8">Your classes</h2>
        {rows.length === 0 ? (
          <div className="card-lg mt-4 p-10 text-center">
            <span className="inline-grid place-items-center w-16 h-16 rounded-3xl bg-brand-50 text-brand-500"><GraduationCap size={28} /></span>
            <p className="mt-5 text-xl font-extrabold tracking-tight">Create your first class</p>
            <p className="mt-1 text-muted max-w-sm mx-auto">You&apos;ll get a join code. Students type it in with their name, with no sign-up needed.</p>
            <div className="mt-6"><CreateClass /></div>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
                  <span className="inline-flex items-center gap-1.5"><ClipboardCheck size={15} className="text-brand-500" /> {c.sh_quizzes?.[0]?.count ?? 0} quizzes</span>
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
