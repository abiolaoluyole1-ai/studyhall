import { NextResponse } from "next/server";
import { normalizeCode } from "@/lib/codes";
import { setStudentSession } from "@/lib/student";
import { createAdminClient } from "@/lib/supabase/admin";

/** "I already have a student code": sign this device in as that student. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const code = normalizeCode(String(body.code || ""));
  if (!/^[A-Z0-9]{3}-[A-Z0-9]{3}$/.test(code)) return NextResponse.json({ error: "Student codes look like K7P-Q2M." }, { status: 400 });
  const { data } = await createAdminClient().from("sh_students").select("id").eq("student_code", code).maybeSingle();
  if (!data) return NextResponse.json({ error: "That code doesn't match any student." }, { status: 404 });
  await setStudentSession(data.id);
  return NextResponse.json({ ok: true });
}
