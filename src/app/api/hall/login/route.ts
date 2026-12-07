import { NextResponse } from "next/server";
import { normalizeCode } from "@/lib/codes";
import { getHall } from "@/lib/hall";
import { setStudentSession } from "@/lib/student";
import { createAdminClient } from "@/lib/supabase/admin";

/** A student signs in at an exam station with their exam number (student code). */
export async function POST(req: Request) {
  const hall = await getHall();
  if (!hall) return NextResponse.json({ error: "This computer isn't set up for an exam." }, { status: 400 });
  const b = await req.json().catch(() => ({}));
  const raw = String(b.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (raw.length < 6) return NextResponse.json({ error: "Type your full exam number, e.g. K7P-Q2M." }, { status: 400 });
  const code = normalizeCode(raw.slice(0, 6));
  const db = createAdminClient();
  const { data: quiz } = await db.from("sh_quizzes").select("id,class_id,status,settings").eq("id", hall.quizId).maybeSingle();
  if (!quiz || quiz.status !== "published") return NextResponse.json({ error: "This exam is closed. Call your supervisor." }, { status: 400 });
  const { data: st } = await db.from("sh_students").select("id,display_name").eq("student_code", code).maybeSingle();
  const { data: enr } = st ? await db.from("sh_enrollments").select("student_id").eq("class_id", quiz.class_id).eq("student_id", st.id).maybeSingle() : { data: null };
  if (!st || !enr) return NextResponse.json({ error: "That exam number isn't in this class. Check it and try again." }, { status: 404 });
  const { data: att } = await db.from("sh_attempts").select("submitted_at").eq("quiz_id", quiz.id).eq("student_id", st.id).maybeSingle();
  if (att?.submitted_at && (quiz.settings as { one_attempt?: boolean })?.one_attempt !== false) {
    return NextResponse.json({ error: `${st.display_name} has already written this exam.` }, { status: 409 });
  }
  await setStudentSession(st.id);
  await db.from("sh_events").insert({ type: "hall_login", meta: { quiz: quiz.id, student: st.id } });
  return NextResponse.json({ ok: true, name: st.display_name, url: `/q/${quiz.id}` });
}
