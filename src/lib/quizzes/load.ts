import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { QuizQuestion, QuizSettings, sanitizeSettings } from "./types";

export interface TeacherQuiz {
  id: string; workspace_id: string; class_id: string | null; lesson_id: string | null; title: string; subject: string | null;
  status: "draft" | "published" | "closed"; settings: QuizSettings; due_at: string | null; published_at: string | null;
  created_at: string; gen_status: "generating" | "failed" | null; gen_error: string | null; questions: QuizQuestion[]; attemptCount: number; submittedCount: number;
}

/** Loads a quiz with its questions for the teacher of its workspace (null when not theirs). */
export async function loadTeacherQuiz(id: string, workspaceId: string): Promise<TeacherQuiz | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = createAdminClient();
  const { data: quiz } = await db.from("sh_quizzes").select("*").eq("id", id).maybeSingle();
  if (!quiz || quiz.workspace_id !== workspaceId) return null;
  const [{ data: qs }, { count }, { count: submitted }] = await Promise.all([
    db.from("sh_questions").select("id,type,prompt,options,answer,explanation,source_page,concept").eq("quiz_id", id).order("position"),
    db.from("sh_attempts").select("id", { count: "exact", head: true }).eq("quiz_id", id),
    db.from("sh_attempts").select("id", { count: "exact", head: true }).eq("quiz_id", id).not("submitted_at", "is", null),
  ]);
  return {
    ...quiz,
    settings: sanitizeSettings(quiz.settings),
    questions: (qs || []).map((q) => ({ ...q, explanation: q.explanation || "", concept: q.concept || "" })) as QuizQuestion[],
    attemptCount: count || 0,
    submittedCount: submitted || 0,
  };
}
