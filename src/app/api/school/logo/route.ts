import { NextResponse } from "next/server";
import { canManageSchool, getTeacher } from "@/lib/auth";
import { LOGO_BUCKET, logoUrl } from "@/lib/school";
import { createAdminClient } from "@/lib/supabase/admin";

/** Upload the school logo (PNG or JPG, up to 1 MB). */
export async function POST(req: Request) {
  const t = await getTeacher();
  if (!t) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!canManageSchool(t)) return NextResponse.json({ error: "Only the principal or school admin can change the logo." }, { status: 403 });
  if (t.isDemo) return NextResponse.json({ error: "The demo school's logo can't be changed." }, { status: 403 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || !file.size) return NextResponse.json({ error: "Choose an image." }, { status: 400 });
  if (file.size > 1024 * 1024) return NextResponse.json({ error: "The logo must be under 1 MB." }, { status: 400 });
  const buf = new Uint8Array(await file.arrayBuffer());
  const png = buf[0] === 0x89 && buf[1] === 0x50, jpg = buf[0] === 0xff && buf[1] === 0xd8;
  if (!png && !jpg) return NextResponse.json({ error: "Use a PNG or JPG image." }, { status: 400 });
  const path = `${t.workspace.id}/logo-${Date.now()}.${png ? "png" : "jpg"}`;
  const db = createAdminClient();
  const { error } = await db.storage.from(LOGO_BUCKET).upload(path, buf, { contentType: png ? "image/png" : "image/jpeg", upsert: true });
  if (error) return NextResponse.json({ error: "Upload failed. Try again." }, { status: 500 });
  const { data: old } = await db.from("sh_workspaces").select("logo_path").eq("id", t.workspace.id).single();
  await db.from("sh_workspaces").update({ logo_path: path }).eq("id", t.workspace.id);
  if (old?.logo_path) await db.storage.from(LOGO_BUCKET).remove([old.logo_path]);
  return NextResponse.json({ ok: true, url: logoUrl(path) });
}
