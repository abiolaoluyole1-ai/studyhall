import { BookOpen, CalendarClock, ClipboardCheck, Users } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTeacher } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Exams" };

const FILTERS = [["all", "All"], ["draft", "Drafts"], ["published", "Live"], ["closed", "Closed"]] as const;

export default async function QuizzesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const t = await getTeacher();
  if (!t) redirect("/login?next=/app/quizzes");
  const status = (await searchParams).status;
  const filter = FILTERS.some(([k]) => k === status) ? status! : "all";
  const db = createAdminClient();
  let q = db.from("sh_quizzes").select("id,title,status,gen_status,due_at,created_at,settings,sh_classes(name),sh_lessons(title),sh_questions(count),sh_attempts(count)").eq("workspace_id", t.workspace.id).order("created_at", { ascending: false }).limit(200);
  if (filter !== "all") q = q.eq("status", filter);
  const { data } = await q;
  type Row = { id: string; title: string; status: string; gen_status: string | null; due_at: string | null; created_at: string; settings: { time_limit_min?: number }; sh_classes: { name: string } | null; sh_lessons: { title: string } | null; sh_questions: { count: number }[]; sh_attempts: { count: number }[] };
  const quizzes = (data || []) as unknown as Row[];

  return (
    <div>
      <section className="glow-hero">
        <div className="mx-auto max-w-6xl px-5 pt-8 pb-8 rise">
          <p className="eyebrow"><ClipboardCheck size={15} /> Exams &amp; tests</p>
          <h1 className="h-display text-4xl sm:text-5xl mt-2">Your exams</h1>
          <p className="text-muted mt-2 max-w-lg">Set an exam from your own questions or a lesson, publish it to a class, then run it in the exam hall or on students&apos; phones.</p>
          <div className="mt-5 flex flex-wrap gap-2"><Link href="/app/quizzes/new" className="btn btn-brand">Set an exam</Link><Link href="/app/hall" className="btn btn-ghost">Start exam hall</Link></div>
          <nav aria-label="Filter exams" className="mt-6 flex flex-wrap gap-2">
            {FILTERS.map(([k, label]) => (
              <Link key={k} href={k === "all" ? "/app/quizzes" : `/app/quizzes?status=${k}`} data-active={filter === k} aria-current={filter === k ? "page" : undefined} className="chip">{label}</Link>
            ))}
          </nav>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 mt-8">
        {!quizzes.length ? (
          <div className="card-lg p-8 text-center max-w-lg mx-auto">
            <span className="inline-grid place-items-center w-14 h-14 rounded-2xl bg-brand-50 text-brand-500"><ClipboardCheck size={24} /></span>
            <p className="mt-4 font-bold">{filter === "all" ? "No quizzes yet" : "Nothing here"}</p>
            <p className="text-sm text-muted mt-1">Upload your own questions from Word or Excel, type them in, or let the AI draft them from a lesson.</p>
            <Link href="/app/quizzes/new" className="btn btn-brand mt-6"><BookOpen size={16} /> Set an exam</Link>
          </div>
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {quizzes.map((z) => {
              const n = z.sh_questions?.[0]?.count ?? 0;
              const a = z.sh_attempts?.[0]?.count ?? 0;
              return (
                <li key={z.id}>
                  <Link href={`/app/quizzes/${z.id}`} className="card p-5 block h-full hover:shadow-md hover:-translate-y-0.5 transition">
                    <div className="flex items-start justify-between gap-3">
                      {z.gen_status === "generating" ? <span className="badge badge-brand">Drafting…</span> : z.gen_status === "failed" ? <span className="badge badge-crit">Needs retry</span> : <span className={`badge ${z.status === "published" ? "badge-ok" : z.status === "closed" ? "badge-info" : "badge-sun"}`}>{z.status === "published" ? "Live" : z.status === "closed" ? "Closed" : "Draft"}</span>}
                      <span className="text-xs text-muted tnum">{n} Qs{z.settings?.time_limit_min ? ` · ${z.settings.time_limit_min} min` : ""}</span>
                    </div>
                    <p className="mt-3 font-extrabold text-lg leading-snug tracking-tight">{z.title}</p>
                    {z.sh_lessons && <p className="text-sm text-muted mt-1 truncate">From {z.sh_lessons.title}</p>}
                    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-semibold text-ink-2">
                      <span className="inline-flex items-center gap-1.5"><Users size={13} className="text-brand-500" /> {z.sh_classes?.name || "No class yet"}</span>
                      <span className="inline-flex items-center gap-1.5"><ClipboardCheck size={13} className="text-brand-500" /> {a} attempt{a === 1 ? "" : "s"}</span>
                      {z.due_at && <span className="inline-flex items-center gap-1.5"><CalendarClock size={13} className="text-brand-500" /> Due {new Date(z.due_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
