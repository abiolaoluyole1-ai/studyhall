import { BookOpen, ClipboardCheck, KeyRound, LogOut, Plus } from "lucide-react";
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
        <div className="mt-8 flex items-end justify-between gap-3">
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
            {rows.map(({ sh_classes: c }) => (
              <div key={c.id} className="card-lg p-6">
                <span className="grid place-items-center w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-400 to-navy text-white font-extrabold">{c.name.slice(0, 1).toUpperCase()}</span>
                <p className="mt-4 text-lg font-extrabold tracking-tight">{c.name}</p>
                <p className="text-sm text-muted">{c.subject || "Class"} · {c.sh_workspaces?.name}</p>
                <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                  <span className="rounded-2xl bg-brand-50/70 px-3 py-2.5 font-semibold inline-flex items-center gap-2"><ClipboardCheck size={16} className="text-brand-500" /> Quizzes soon</span>
                  <span className="rounded-2xl bg-brand-50/70 px-3 py-2.5 font-semibold inline-flex items-center gap-2"><BookOpen size={16} className="text-brand-500" /> Study tools soon</span>
                </div>
              </div>
            ))}
          </div>
        )}
        <form action="/api/student/signout" method="post" className="mt-10">
          <button className="btn btn-ghost btn-sm"><LogOut size={15} /> Not you? Sign out of this device</button>
        </form>
      </div>
    </div>
  );
}
