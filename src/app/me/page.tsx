import { CheckCircle2, ChevronRight, ClipboardCheck, KeyRound, LogOut, Plus } from "lucide-react";
import Link from "next/link";
import { getStudent } from "@/lib/student";
import { createAdminClient } from "@/lib/supabase/admin";
import ResumeForm from "./ResumeForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "My classes" };

export default async function StudentHome() {
  const student = await getStudent();
  if (!student) {
    return (
      <section className="glow-hero min-h-[75vh]"><div className="mx-auto max-w-md px-5 py-14"><ResumeForm /></div></section>
    );
  }
  const db = createAdminClient();
  const { data: enrollments } = await db.from("sh_enrollments").select("joined_at, sh_classes(id,name,subject,sh_workspaces(name))").eq("student_id", student.id).order("joined_at", { ascending: false });
  type E = { joined_at: string; sh_classes: { id: string; name: string; subject: string | null; sh_workspaces: { name: string } } };
  const rows = (enrollments || []) as unknown as E[];
  await db.from("sh_students").update({ last_seen_at: new Date().toISOString() }).eq("id", student.id);
  const classIds = rows.map((r) => r.sh_classes.id);
  const [{ data: qz }, { data: att }] = await Promise.all([
    classIds.length ? db.from("sh_quizzes").select("id,title,class_id,status,due_at,settings,published_at,sh_questions(count)").in("class_id", classIds).in("status", ["published", "closed"]).order("published_at", { ascending: false }).limit(200) : Promise.resolve({ data: [] }),
    db.from("sh_attempts").select("quiz_id,submitted_at,score,max_score").eq("student_id", student.id),
  ]);
  type Qz = { id: string; title: string; class_id: string; status: string; due_at: string | null; settings: { time_limit_min?: number }; sh_questions: { count: number }[] };
  const quizzes = (qz || []) as unknown as Qz[];
  const attempts = new Map((att || []).map((x) => [x.quiz_id, x]));
  const className = new Map(rows.map((r) => [r.sh_classes.id, r.sh_classes.name]));
  const now = Date.now();
  const todo = quizzes.filter((z) => z.status === "published" && !attempts.get(z.id)?.submitted_at && !(z.due_at && new Date(z.due_at).getTime() < now))
    .sort((x, y) => (x.due_at ? new Date(x.due_at).getTime() : Infinity) - (y.due_at ? new Date(y.due_at).getTime() : Infinity));
  const done = quizzes.filter((z) => attempts.get(z.id)?.submitted_at);
  const missed = quizzes.filter((z) => !attempts.get(z.id)?.submitted_at && !todo.includes(z));
  const perClass = (id: string) => ({ todo: todo.filter((z) => z.class_id === id).length, done: done.filter((z) => z.class_id === id).length });

  return (
    <div>
      <section className="glow-hero">
        <div className="mx-auto max-w-5xl px-5 pt-8 pb-8 rise">
          <p className="text-sm font-semibold text-muted">Hi,</p>
          <h1 className="h-display text-4xl sm:text-5xl mt-1">{student.display_name.split(" ")[0]}</h1>
          <div className="mt-5 inline-flex flex-wrap items-center gap-3 rounded-2xl bg-white border border-line px-4 py-3 shadow-soft">
            <KeyRound size={18} className="text-[#9a6200]" />
            <span className="text-sm text-muted">Your student code</span>
            <span className="font-mono font-extrabold tracking-[0.15em]">{student.student_code}</span>
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-5xl px-5">
        {rows.length > 0 && (
          <section className="mt-8">
            <h2 className="h-section text-2xl flex items-center gap-2">To do {todo.length > 0 && <span className="badge badge-sun !text-sm">{todo.length}</span>}</h2>
            {todo.length === 0 ? (
              <div className="card mt-4 p-5 flex items-center gap-3 text-sm"><span className="grid place-items-center w-10 h-10 rounded-2xl bg-ok-bg text-ok"><CheckCircle2 size={20} /></span><span><span className="font-bold block">You&apos;re all caught up</span><span className="text-muted">New quizzes from your teachers will show up here.</span></span></div>
            ) : (
              <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {todo.map((z) => {
                  const started = attempts.has(z.id);
                  const dueSoon = z.due_at && new Date(z.due_at).getTime() - now < 86400000;
                  return (
                    <li key={z.id}>
                      <Link href={`/q/${z.id}`} className="card p-5 flex items-center gap-4 hover:-translate-y-0.5 hover:shadow-md transition">
                        <span className="grid place-items-center w-12 h-12 shrink-0 rounded-2xl bg-navy text-sun"><ClipboardCheck size={22} /></span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-xs font-semibold text-muted truncate">{className.get(z.class_id)}</span>
                          <span className="block font-extrabold leading-snug truncate">{z.title}</span>
                          <span className="block text-xs text-muted mt-0.5">{z.sh_questions?.[0]?.count ?? 0} questions{z.settings?.time_limit_min ? ` · ${z.settings.time_limit_min} min` : ""}{z.due_at ? <> · <span className={dueSoon ? "text-crit font-bold" : ""}>due {new Date(z.due_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span></> : null}</span>
                        </span>
                        <span className={`btn btn-sm shrink-0 ${started ? "btn-soft" : "btn-brand"}`}>{started ? "Continue" : "Start"}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        {done.length > 0 && (
          <section className="mt-10">
            <h2 className="h-section text-2xl">My results</h2>
            <ul className="mt-4 card divide-y divide-line">
              {done.map((z) => {
                const a = attempts.get(z.id)!;
                const pct = Math.round(((a.score ?? 0) / (a.max_score || 1)) * 100);
                return (
                  <li key={z.id}>
                    <Link href={`/q/${z.id}/result`} className="flex items-center gap-3 px-5 py-4 hover:bg-brand-50/40">
                      <span className={`grid place-items-center w-12 h-12 shrink-0 rounded-2xl text-sm font-extrabold tnum ${pct >= 70 ? "bg-ok-bg text-ok" : pct >= 40 ? "bg-sun-bg text-[#9a6200]" : "bg-crit-bg text-crit"}`}>{pct}%</span>
                      <span className="flex-1 min-w-0"><span className="block font-bold truncate">{z.title}</span><span className="block text-xs text-muted truncate">{className.get(z.class_id)} · {a.score}/{a.max_score}</span></span>
                      <ChevronRight size={18} className="text-muted" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {missed.length > 0 && <p className="mt-4 text-sm text-muted">{missed.length} quiz{missed.length === 1 ? " has" : "zes have"} closed without an attempt.</p>}

        <div className="mt-10 flex items-end justify-between gap-3">
          <h2 className="h-section text-2xl">My classes</h2>
          <Link href="/join" className="btn btn-soft btn-sm"><Plus size={15} /> Join another</Link>
        </div>
        {rows.length === 0 ? (
          <div className="card-lg mt-4 p-8 text-center">
            <p className="font-bold">You haven&apos;t joined a class yet</p>
            <Link href="/join" className="btn btn-primary mt-4">Join with a class code</Link>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {rows.map(({ sh_classes: c }) => { const n = perClass(c.id); return (
              <Link key={c.id} href={`/me/class/${c.id}`} className="card-lg p-6 block hover:-translate-y-0.5 hover:shadow-md transition">
                <span className="grid place-items-center w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-400 to-navy text-white font-extrabold">{c.name.slice(0, 1).toUpperCase()}</span>
                <p className="mt-4 text-lg font-extrabold tracking-tight">{c.name}</p>
                <p className="text-sm text-muted">{c.subject || "Class"} · {c.sh_workspaces?.name}</p>
                <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                  <span className="rounded-2xl bg-brand-50/70 px-3 py-2.5 font-semibold inline-flex items-center gap-2"><ClipboardCheck size={16} className="text-brand-500" /> {n.todo} to do</span>
                  <span className="rounded-2xl bg-brand-50/70 px-3 py-2.5 font-semibold inline-flex items-center gap-2"><CheckCircle2 size={16} className="text-ok" /> {n.done} done</span>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-brand-600">Lessons and Ask the lesson <ChevronRight size={16} /></span>
              </Link>
            ); })}
          </div>
        )}
        <form action="/api/student/signout" method="post" className="mt-10">
          <button className="btn btn-ghost btn-sm"><LogOut size={15} /> Not you? Sign out of this device</button>
        </form>
      </div>
    </div>
  );
}
