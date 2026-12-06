import { NextResponse } from "next/server";
import { normalizeCode, studentCode } from "@/lib/codes";
import { getStudent, setStudentSession } from "@/lib/student";
import { getPlan } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";

/** Student joins a class with its code: no account, just a name. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const code = normalizeCode(String(body.code || ""));
  const db = createAdminClient();
  const { data: cls } = await db.from("sh_classes").select("id,workspace_id,name,archived").eq("join_code", code).maybeSingle();
  if (!cls || cls.archived) return NextResponse.json({ error: "We couldn't find a class with that code. Check it with your teacher." }, { status: 404 });

  const plan = await getPlan(cls.workspace_id);
  const { count } = await db.from("sh_enrollments").select("student_id", { count: "exact", head: true }).eq("class_id", cls.id);
  if ((count || 0) >= plan.limits.students_per_class) return NextResponse.json({ error: "This class is full. Ask your teacher." }, { status: 400 });

  let student = await getStudent();
  let isNew = false;
  if (!student) {
    const name = String(body.name || "").replace(/\s+/g, " ").trim().slice(0, 60);
    if (name.length < 2) return NextResponse.json({ error: "Type your full name so your teacher knows it's you." }, { status: 400 });
    for (let i = 0; i < 5 && !student; i++) {
      const { data } = await db.from("sh_students").insert({ display_name: name, student_code: studentCode() }).select("id,display_name,student_code,email").single();
      if (data) student = data;
    }
    if (!student) return NextResponse.json({ error: "Couldn't join right now. Try again." }, { status: 500 });
    isNew = true;
    await setStudentSession(student.id);
  }
  await db.from("sh_enrollments").upsert({ class_id: cls.id, student_id: student.id }, { onConflict: "class_id,student_id", ignoreDuplicates: true });
  await db.from("sh_students").update({ last_seen_at: new Date().toISOString() }).eq("id", student.id);
  await db.from("sh_events").insert({ type: "student_join", meta: { class_id: cls.id, new: isNew } });
  return NextResponse.json({ ok: true, isNew, studentCode: student.student_code, className: cls.name });
}
