import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** The class, if this student is enrolled in it. */
export async function studentClass(classId: string, studentId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(classId)) return null;
  const db = createAdminClient();
  const { data: enr } = await db.from("sh_enrollments").select("student_id").eq("class_id", classId).eq("student_id", studentId).maybeSingle();
  if (!enr) return null;
  const { data: cls } = await db.from("sh_classes").select("id,name,subject,allow_ask,archived,workspace_id,sh_workspaces(name)").eq("id", classId).maybeSingle();
  return cls ? { ...cls, workspaceName: (cls.sh_workspaces as unknown as { name: string } | null)?.name || "" } : null;
}

export const askSuggestions = (terms: { term: string }[], fallback: string) => {
  const s = terms.slice(0, 3).map((t) => `What is ${t.term.replace(/[.?]+$/, "")}?`);
  s.push(`Explain ${fallback} in simple words`);
  return s;
};
