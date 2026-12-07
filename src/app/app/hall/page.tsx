import { ArrowLeft, Monitor } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTeacher } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import HallSetup from "./HallSetup";

export const dynamic = "force-dynamic";
export const metadata = { title: "Exam hall" };

export default async function HallPage() {
  const t = await getTeacher();
  if (!t) redirect("/login?next=/app/hall");
  const db = createAdminClient();
  const [{ data: classes }, { data: exams }] = await Promise.all([
    db.from("sh_classes").select("id,name").eq("workspace_id", t.workspace.id).eq("archived", false).order("name"),
    db.from("sh_quizzes").select("id,title,subject,class_id,settings,sh_questions(count),sh_attempts(count)").eq("workspace_id", t.workspace.id).eq("status", "published").order("created_at", { ascending: false }),
  ]);
  type E = { id: string; title: string; subject: string | null; class_id: string; settings: { time_limit_min?: number }; sh_questions: { count: number }[]; sh_attempts: { count: number }[] };
  const list = ((exams || []) as unknown as E[]).map((e) => ({ id: e.id, title: e.title, subject: e.subject, classId: e.class_id, minutes: e.settings?.time_limit_min || 0, questions: e.sh_questions?.[0]?.count ?? 0, attempts: e.sh_attempts?.[0]?.count ?? 0 }));
  return (
    <div className="pb-12">
      <section className="bg-navy text-white">
        <div className="mx-auto max-w-3xl px-5 pt-6 pb-8">
          <Link href="/app" className="flex w-fit items-center gap-1.5 text-sm font-semibold text-white/60 hover:text-white"><ArrowLeft size={16} /> Home</Link>
          <p className="mt-6 text-sm font-bold text-sun flex items-center gap-2"><Monitor size={16} /> EXAM HALL (CBT)</p>
          <h1 className="h-display text-4xl sm:text-5xl mt-2">Start an exam on a computer</h1>
          <p className="text-white/70 mt-2 max-w-xl">For the computer lab: pick the class and the exam, then this computer only shows the exam login. Students type their exam number, write the exam, and the next student logs in.</p>
        </div>
      </section>
      <div className="mx-auto max-w-3xl px-5 mt-6">
        <HallSetup classes={classes || []} exams={list} />
      </div>
    </div>
  );
}
