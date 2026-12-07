import { ArrowLeft, FilePlus2 } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTeacher } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import NewExamForm from "./NewExamForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "New exam" };

export default async function NewExamPage({ searchParams }: { searchParams: Promise<{ class?: string; from?: string }> }) {
  const t = await getTeacher();
  if (!t) redirect("/login?next=/app/quizzes/new");
  const sp = await searchParams;
  const db = createAdminClient();
  const [{ data: classes }, { data: lessons }] = await Promise.all([
    db.from("sh_classes").select("id,name,subject").eq("workspace_id", t.workspace.id).eq("archived", false).order("created_at", { ascending: false }),
    db.from("sh_lessons").select("id,title,class_id").eq("workspace_id", t.workspace.id).eq("status", "ready").order("created_at", { ascending: false }).limit(100),
  ]);
  return (
    <div className="pb-12">
      <section className="glow-hero">
        <div className="mx-auto max-w-2xl px-5 pt-6 pb-6 rise">
          <Link href="/app/quizzes" className="flex w-fit items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} /> Exams</Link>
          <p className="eyebrow mt-5"><FilePlus2 size={15} /> New exam or test</p>
          <h1 className="h-display text-3xl sm:text-5xl mt-2">Set an exam</h1>
          <p className="text-muted mt-2">Upload your own questions, paste them, type them in, or let the AI draft them from a lesson.</p>
        </div>
      </section>
      <div className="mx-auto max-w-2xl px-5 mt-6">
        <NewExamForm classes={classes || []} lessons={lessons || []} initialClass={sp.class || ""} initialMode={sp.from === "lesson" ? "lesson" : "file"} />
      </div>
    </div>
  );
}
