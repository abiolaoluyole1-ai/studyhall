import { notFound, redirect } from "next/navigation";
import { getTeacher } from "@/lib/auth";
import { loadTeacherQuiz } from "@/lib/quizzes/load";
import { createAdminClient } from "@/lib/supabase/admin";
import Drafting from "./Drafting";
import QuizEditor from "./QuizEditor";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit quiz" };

export default async function QuizPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string; imported?: string; skipped?: string; ai?: string }> }) {
  const { id } = await params;
  const t = await getTeacher();
  if (!t) redirect(`/login?next=/app/quizzes/${id}`);
  const sp = await searchParams;
  const quiz = await loadTeacherQuiz(id, t.workspace.id);
  if (!quiz) notFound();
  const db = createAdminClient();
  const [{ data: classes }, { data: lesson }] = await Promise.all([
    db.from("sh_classes").select("id,name").eq("workspace_id", t.workspace.id).eq("archived", false).order("created_at", { ascending: false }),
    quiz.lesson_id ? db.from("sh_lessons").select("id,title").eq("id", quiz.lesson_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  if (quiz.gen_status) {
    return <Drafting id={quiz.id} failed={quiz.gen_status === "failed"} error={quiz.gen_error} lesson={lesson} />;
  }
  return (
    <div className="pb-10">
      <QuizEditor key={quiz.id} quiz={quiz} classes={classes || []} lesson={lesson} isNew={sp.new === "1"} imported={sp.imported !== undefined ? { count: Number(sp.imported) || 0, skipped: (sp.skipped || "").split(",").filter(Boolean), ai: sp.ai === "1" } : null} />
    </div>
  );
}
