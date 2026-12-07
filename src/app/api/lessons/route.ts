import { after, NextResponse } from "next/server";
import { getTeacher } from "@/lib/auth";
import { processLesson } from "@/lib/lessons/process";
import { sampleById } from "@/lib/lessons/samples";
import { assertWithinLimit, LimitError, recordUsage } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 300;

export async function POST(req: Request) {
  const t = await getTeacher();
  if (!t) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (t.isBlocked) return NextResponse.json({ error: "This account is blocked." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const db = createAdminClient();

  let classId: string | null = null;
  if (b.classId) {
    const { data: cls } = await db.from("sh_classes").select("id,workspace_id").eq("id", b.classId).maybeSingle();
    if (!cls || cls.workspace_id !== t.workspace.id) return NextResponse.json({ error: "Class not found." }, { status: 404 });
    classId = cls.id;
  }

  let input: Parameters<typeof processLesson>[1];
  let title = String(b.title || "").trim().slice(0, 120);
  let sourceType: "pdf" | "docx" | "text" | "sample";
  if (b.source === "sample") {
    const s = sampleById(String(b.sampleId));
    if (!s) return NextResponse.json({ error: "Pick a sample lesson." }, { status: 400 });
    input = { kind: "sample", sampleId: s.id };
    title ||= s.title;
    sourceType = "sample";
  } else if (b.source === "text") {
    const text = String(b.text || "").trim();
    if (text.split(/\s+/).length < 60) return NextResponse.json({ error: "Paste at least a few paragraphs of notes (60+ words)." }, { status: 400 });
    if (text.length > 120000) return NextResponse.json({ error: "That's too long. Paste up to about 20,000 words." }, { status: 400 });
    input = { kind: "text", text };
    sourceType = "text";
  } else if (b.source === "file") {
    const path = String(b.path || "");
    if (!path.startsWith(`${t.workspace.id}/`) || !["pdf", "docx", "text"].includes(b.fileType)) return NextResponse.json({ error: "Upload not found." }, { status: 400 });
    input = { kind: "file", path, fileType: b.fileType };
    sourceType = b.fileType;
  } else {
    return NextResponse.json({ error: "Choose how to add the lesson." }, { status: 400 });
  }
  if (title.length < 2) return NextResponse.json({ error: "Give the lesson a title." }, { status: 400 });

  try {
    await assertWithinLimit(t.workspace.id, "lessons");
    await assertWithinLimit(t.workspace.id, "ai_calls_per_day");
  } catch (e) {
    if (e instanceof LimitError) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }

  const { data: lesson, error } = await db.from("sh_lessons").insert({
    workspace_id: t.workspace.id, class_id: classId, title, source_type: sourceType,
    storage_path: input.kind === "file" ? input.path : null, created_by: t.id,
  }).select("id").single();
  if (error || !lesson) return NextResponse.json({ error: "Couldn't save the lesson." }, { status: 500 });
  await recordUsage(t.workspace.id, "lesson_created", 1, { source: sourceType });
  after(() => processLesson(lesson.id, input));
  return NextResponse.json({ id: lesson.id });
}
