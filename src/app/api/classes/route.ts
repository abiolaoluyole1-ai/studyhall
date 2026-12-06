import { NextResponse } from "next/server";
import { getTeacher } from "@/lib/auth";
import { joinCodeFor } from "@/lib/codes";
import { assertWithinLimit, LimitError } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: Request) {
  const t = await getTeacher();
  if (!t) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (t.isBlocked) return NextResponse.json({ error: "This account is blocked." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || "").trim().slice(0, 80);
  const subject = String(body.subject || "").trim().slice(0, 60) || null;
  if (name.length < 2) return NextResponse.json({ error: "Give the class a name." }, { status: 400 });
  try {
    await assertWithinLimit(t.workspace.id, "classes");
  } catch (e) {
    if (e instanceof LimitError) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
  const db = createAdminClient();
  for (let i = 0; i < 5; i++) {
    const { data, error } = await db.from("sh_classes")
      .insert({ workspace_id: t.workspace.id, name, subject, join_code: joinCodeFor(name), created_by: t.id })
      .select("id").single();
    if (data) return NextResponse.json({ id: data.id });
    if (error && !/duplicate/i.test(error.message)) break; // retry only on a rare code clash
  }
  return NextResponse.json({ error: "Couldn't create the class. Try again." }, { status: 500 });
}
