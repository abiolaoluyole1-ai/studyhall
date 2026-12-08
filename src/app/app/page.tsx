import { ArrowRight, BarChart3, Check, ChevronRight, CircleHelp, FilePlus2, GraduationCap, Monitor, Printer } from "lucide-react";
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

export default async function TeacherHome() {
  const t = await getTeacher();
  if (!t) redirect("/login?next=/app");
  const db = createAdminClient();
  const ws = t.workspace.id;
  const [{ data: classes }, { data: live }, { count: submitted }, { data: terms }] = await Promise.all([
    db.from("sh_classes").select("id,name,sh_enrollments(count)").eq("workspace_id", ws).eq("archived", false).order("created_at", { ascending: false }),
    db.from("sh_quizzes").select("id,title,subject,status,sh_classes(name),sh_attempts(submitted_at)").eq("workspace_id", ws).in("status", ["published"]).order("published_at", { ascending: false }).limit(6),
    db.from("sh_attempts").select("id, sh_quizzes!inner(workspace_id)", { count: "exact", head: true }).eq("sh_quizzes.workspace_id", ws).not("submitted_at", "is", null),
    db.from("sh_terms").select("id").eq("workspace_id", ws),
    db.from("sh_profiles").update({ last_active_at: new Date().toISOString() }).eq("id", t.id),
  ]);
  const { count: scored } = terms?.length ? await db.from("sh_scores").select("student_id", { count: "exact", head: true }).in("term_id", terms.map((x) => x.id)) : { count: 0 };
  type C = { id: string; name: string; sh_enrollments: { count: number }[] };
  type L = { id: string; title: string; subject: string | null; sh_classes: { name: string } | null; sh_attempts: { submitted_at: string | null }[] };
  const cls = (classes || []) as unknown as C[];
  const firstClass = cls[0];
  const withStudents = cls.find((c) => (c.sh_enrollments?.[0]?.count ?? 0) > 0);
  const lives = (live || []) as unknown as L[];

  const steps = [
    {
      n: 1, title: "Add your class", Icon: GraduationCap,
      body: "Create a class, then paste your list of students. Each student gets an exam number.",
      done: !!withStudents,
      cta: !firstClass ? { href: "/app/classes?new=1", label: "Create a class" } : { href: `/app/classes/${(withStudents || firstClass).id}`, label: withStudents ? "View class" : "Add students" },
    },
    {
      n: 2, title: "Set an exam", Icon: FilePlus2,
      body: "Upload your questions from Word or Excel, or type them in. Check them, then publish to the class.",
      done: lives.length > 0 || (submitted ?? 0) > 0,
      cta: { href: "/app/quizzes/new", label: "Set an exam" },
    },
    {
      n: 3, title: "Students write it", Icon: Monitor,
      body: "In the computer lab with exam numbers, or on their own phones. It marks itself the moment they submit.",
      done: (submitted ?? 0) > 0,
      cta: { href: "/app/hall", label: "Start the exam hall" },
    },
    {
      n: 4, title: "Print report cards", Icon: Printer,
      body: "Add CA scores, and Studyhall works out totals, grades and positions. Download report cards as PDF.",
      done: (scored ?? 0) > 0,
      cta: { href: "/app/results", label: "Scores & report cards" },
    },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  const first = t.name?.split(" ")[0] || t.email?.split("@")[0];

  return (
    <div className="pb-12">
      <section className="glow-hero">
        <div className="mx-auto max-w-6xl px-5 pt-8 pb-8 lg:pt-12 lg:pb-12 rise">
          <p className="text-sm lg:text-base font-semibold text-muted">{greeting()}, <span className="capitalize">{first}</span> · {t.workspace.name}</p>
          <h1 className="h-display text-4xl sm:text-5xl lg:text-6xl mt-2">{next ? <>Next: <span className="hl">{next.title.toLowerCase()}</span></> : <>Your school is <span className="hl">all set</span></>}</h1>
          <div className="mt-5 flex items-center gap-3 max-w-md">
            <div className="flex-1 h-2.5 rounded-full bg-[var(--line)] overflow-hidden"><div className="h-full bg-navy rounded-full" style={{ width: `${(doneCount / 4) * 100}%` }} /></div>
            <span className="text-sm font-extrabold tnum">{doneCount} of 4 done</span>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 mt-8">
        <ol className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {steps.map((s) => {
            const isNext = next?.n === s.n;
            return (
              <li key={s.n} className={`card-lg p-5 lg:p-6 flex flex-col ${isNext ? "!border-ink !shadow-[4px_4px_0_var(--sun)]" : ""}`}>
                <div className="flex items-center gap-3">
                  <span className={`grid place-items-center w-10 h-10 rounded-xl font-extrabold text-lg shrink-0 ${s.done ? "bg-ok text-white" : isNext ? "bg-navy text-sun" : "bg-[var(--line)] text-muted"}`} style={{ fontFamily: "var(--font-display)" }}>{s.done ? <Check size={20} strokeWidth={3} /> : s.n}</span>
                  <p className="text-lg lg:text-xl font-extrabold leading-tight" style={{ fontFamily: "var(--font-display)" }}>{s.title}</p>
                </div>
                <p className="mt-3 text-[0.95rem] text-ink-2 leading-relaxed flex-1">{s.body}</p>
                <Link href={s.cta.href} className={`btn mt-5 w-full ${isNext ? "btn-brand" : "btn-ghost"}`}>{s.cta.label} <ArrowRight size={17} /></Link>
              </li>
            );
          })}
        </ol>
        <Link href="/guide" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-brand-600 hover:underline"><CircleHelp size={16} /> New here? Read how Studyhall works (2 minutes)</Link>

        {lives.length > 0 && (
          <section className="mt-10">
            <div className="flex items-center justify-between"><h2 className="h-section text-2xl lg:text-3xl">Exams running now</h2><Link href="/app/quizzes" className="text-sm font-bold text-brand-600">All exams</Link></div>
            <ul className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              {lives.map((q) => {
                const done = q.sh_attempts.filter((a) => a.submitted_at).length;
                return (
                  <li key={q.id}>
                    <Link href={`/app/quizzes/${q.id}/results`} className="card p-4 lg:p-5 flex items-center gap-3 hover:border-ink transition-colors">
                      <span className="grid place-items-center w-11 h-11 rounded-xl bg-ok-bg text-ok shrink-0"><BarChart3 size={20} /></span>
                      <span className="flex-1 min-w-0"><span className="block font-extrabold truncate">{q.title}</span><span className="block text-sm text-muted truncate">{[q.subject, q.sh_classes?.name].filter(Boolean).join(" · ")}</span></span>
                      <span className="text-right shrink-0"><span className="block text-lg font-extrabold tnum">{done}</span><span className="block text-[11px] text-muted">submitted</span></span>
                      <ChevronRight size={18} className="text-muted" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
