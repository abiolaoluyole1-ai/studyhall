import { NextResponse } from "next/server";
import { getTeacher } from "@/lib/auth";
import { LESSON_BUCKET } from "@/lib/lessons/process";
import { createAdminClient } from "@/lib/supabase/admin";

async function owned(id: string) {
  const t = await getTeacher();
  if (!t || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await createAdminClient().from("sh_lessons").select("id,workspace_id,status,error,storage_path").eq("id", id).maybeSingle();
  return data && data.workspace_id === t.workspace.id ? { lesson: data, teacher: t } : null;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await owned((await params).id);
  if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ status: r.lesson.status, error: r.lesson.error }, { headers: { "cache-control": "no-store" } });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await owned((await params).id);
  if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (r.teacher.isDemo) return NextResponse.json({ error: "The demo classroom can't delete lessons." }, { status: 403 });
  const db = createAdminClient();
  if (r.lesson.storage_path) await db.storage.from(LESSON_BUCKET).remove([r.lesson.storage_path]);
  await db.from("sh_lessons").delete().eq("id", r.lesson.id);
  return NextResponse.json({ ok: true });
}
