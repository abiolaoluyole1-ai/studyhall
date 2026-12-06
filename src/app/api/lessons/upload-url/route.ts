import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getTeacher } from "@/lib/auth";
import { LESSON_BUCKET } from "@/lib/lessons/process";
import { getPlan } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";

const TYPES: Record<string, "pdf" | "docx" | "text"> = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "text/plain": "text",
  "text/markdown": "text",
};

/** Returns a one-time signed URL so the browser uploads straight to private storage (no size limit on our server). */
export async function POST(req: Request) {
  const t = await getTeacher();
  if (!t) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (t.isBlocked) return NextResponse.json({ error: "This account is blocked." }, { status: 403 });
  const { type, size } = await req.json().catch(() => ({}));
  const kind = TYPES[type as string];
  if (!kind) return NextResponse.json({ error: "Upload a PDF, Word (.docx) or text file." }, { status: 400 });
  const plan = await getPlan(t.workspace.id);
  if (!size || size > plan.limits.max_file_mb * 1024 * 1024) return NextResponse.json({ error: `Files can be up to ${plan.limits.max_file_mb} MB.` }, { status: 400 });
  const path = `${t.workspace.id}/${randomUUID()}.${kind === "text" ? "txt" : kind}`;
  const { data, error } = await createAdminClient().storage.from(LESSON_BUCKET).createSignedUploadUrl(path);
  if (error || !data) return NextResponse.json({ error: "Couldn't prepare the upload." }, { status: 500 });
  return NextResponse.json({ path: data.path, token: data.token, fileType: kind });
}
