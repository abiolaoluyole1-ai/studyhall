import { BarChart3, BookOpen, ChevronRight, ClipboardCheck, FilePlus2, GraduationCap, Monitor, Users } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTeacher } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Home" };

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Africa/Lagos" }).format(new Date()));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

const ACTIONS = [
  { href: "/app/quizzes/new", title: "Set an exam", sub: "Upload, paste or type questions", Icon: FilePlus2, tone: "bg-navy text-white", icon: "bg-sun text-navy" },
  { href: "/app/hall", title: "Start exam hall", sub: "Run a CBT exam in the lab", Icon: Monitor, tone: "bg-white", icon: "bg-brand-50 text-brand-500" },
  { href: "/app/lessons/new", title: "Add a lesson", sub: "AI makes notes, flashcards, exams", Icon: BookOpen, tone: "bg-white", icon: "bg-brand-50 text-brand-500" },
  { href: "/app/classes?new=1", title: "New class", sub: "Then add your class list", Icon: GraduationCap, tone: "bg-white", icon: "bg-brand-50 text-brand-500" },
];

export default async function TeacherHome() {
  const t = await getTeacher();
  if (!t) redirect("/login?next=/app");
  const db = createAdminClient();
  const ws = t.workspace.id;
  const [{ data: live }, { data: drafts }, { count: classCount }, { data: enr }] = await Promise.all([
    db.from("sh_quizzes").select("id,title,subject,sh_classes(name),sh_attempts(submitted_at)").eq("workspace_id", ws).eq("status", "published").order("published_at", { ascending: false }).limit(8),
    db.from("sh_quizzes").select("id,title,gen_status,sh_questions(count)").eq("workspace_id", ws).eq("status", "draft").order("created_at", { ascending: false }).limit(4),
    db.from("sh_classes").select("id", { count: "exact", head: true }).eq("workspace_id", ws).eq("archived", false),
    db.from("sh_classes").select("sh_enrollments(count)").eq("workspace_id", ws).eq("archived", false),
    db.from("sh_profiles").update({ last_active_at: new Date().toISOString() }).eq("id", t.id),
  ]);
  type Live = { id: string; title: string; subject: string | null; sh_classes: { name: string } | null; sh_attempts: { submitted_at: string | null }[] };
  type Draft = { id: string; title: string; gen_status: string | null; sh_questions: { count: number }[] };
  const students = ((enr || []) as unknown as { sh_enrollments: { count: number }[] }[]).reduce((n, c) => n + (c.sh_enrollments?.[0]?.count ?? 0), 0);
  const first = t.name?.split(" ")[0] || t.email?.split("@")[0];

  return (
    <div className="pb-10">
      <section className="glow-hero">
        <div className="mx-auto max-w-6xl px-5 pt-7 pb-7 rise">
          <p className="text-sm font-semibold text-muted">{greeting()},</p>
          <h1 className="h-display text-4xl sm:text-5xl mt-1 capitalize">{first}</h1>
          <p className="text-sm text-muted mt-1">{t.workspace.name} · {classCount ?? 0} classes · {students} students</p>
          <h2 className="sr-only">What do you want to do?</h2>
          <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
            {ACTIONS.map(({ href, title, sub, Icon, tone, icon }) => (
              <Link key={href} href={href} className={`rounded-[24px] border border-line p-4 sm:p-5 shadow-sm hover:-translate-y-0.5 hover:shadow-card transition ${tone}`}>
                <span className={`grid place-items-center w-11 h-11 rounded-2xl ${icon}`}><Icon size={21} /></span>
                <span className="block mt-3 font-extrabold leading-tight">{title}</span>
                <span className={`block text-xs mt-1 ${tone.includes("navy") ? "text-white/65" : "text-muted"}`}>{sub}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 mt-8 grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-8">
        <section>
          <div className="flex items-center justify-between"><h2 className="h-section text-2xl">Live exams</h2><Link href="/app/quizzes" className="text-sm font-bold text-brand-600">All exams</Link></div>
          {!live?.length ? (
            <div className="card mt-4 p-6 text-sm text-muted">No live exams. <Link href="/app/quizzes/new" className="font-bold text-brand-600">Set one</Link> and publish it to a class, and results appear here.</div>
          ) : (
            <ul className="mt-4 card divide-y divide-line">
              {(live as unknown as Live[]).map((q) => {
                const done = q.sh_attempts.filter((a) => a.submitted_at).length;
                const writing = q.sh_attempts.length - done;
                return (
                  <li key={q.id}>
                    <Link href={`/app/quizzes/${q.id}/results`} className="flex items-center gap-3 px-5 py-4 hover:bg-brand-50/40">
                      <span className="grid place-items-center w-10 h-10 rounded-2xl bg-ok-bg text-ok shrink-0"><BarChart3 size={18} /></span>
                      <span className="flex-1 min-w-0"><span className="block font-bold truncate">{q.title}</span><span className="block text-xs text-muted truncate">{[q.subject, q.sh_classes?.name].filter(Boolean).join(" · ")}</span></span>
                      <span className="text-right shrink-0"><span className="block text-sm font-extrabold tnum">{done} done</span>{writing > 0 && <span className="block text-[11px] font-bold text-brand-500">{writing} writing</span>}</span>
                      <ChevronRight size={18} className="text-muted" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <section>
          <h2 className="h-section text-2xl">Drafts</h2>
          {!drafts?.length ? <p className="card mt-4 p-6 text-sm text-muted">Nothing waiting. Exams you haven&apos;t published yet show up here.</p> : (
            <ul className="mt-4 card divide-y divide-line">
              {(drafts as unknown as Draft[]).map((q) => (
                <li key={q.id}><Link href={`/app/quizzes/${q.id}`} className="flex items-center gap-3 px-5 py-4 hover:bg-brand-50/40">
                  <ClipboardCheck size={18} className="text-brand-500 shrink-0" />
                  <span className="flex-1 min-w-0 font-semibold truncate">{q.title}</span>
                  <span className="badge badge-sun">{q.gen_status === "generating" ? "Drafting…" : `${q.sh_questions?.[0]?.count ?? 0} Qs`}</span>
                </Link></li>
              ))}
            </ul>
          )}
          <Link href="/app/classes" className="mt-4 card p-5 flex items-center gap-3 hover:bg-brand-50/40"><Users size={18} className="text-brand-500" /><span className="flex-1 font-bold">Classes and students</span><ChevronRight size={18} className="text-muted" /></Link>
        </section>
      </div>
    </div>
  );
}
