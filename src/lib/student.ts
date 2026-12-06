import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

/** Students don't have passwords: a signed, httpOnly cookie remembers them on this device. */
const COOKIE = "sh_student";
const secret = () => process.env.STUDENT_SESSION_SECRET || process.env.SUPABASE_SECRET_KEY || "dev-only-secret";
const sign = (id: string) => createHmac("sha256", secret()).update(id).digest("base64url");

export async function setStudentSession(studentId: string) {
  (await cookies()).set(COOKIE, `${studentId}.${sign(studentId)}`, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365,
  });
}

export async function clearStudentSession() {
  (await cookies()).delete(COOKIE);
}

export interface Student { id: string; display_name: string; student_code: string; email: string | null }

export async function getStudent(): Promise<Student | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [id, sig] = raw.split(".");
  if (!id || !sig) return null;
  const good = sign(id);
  if (good.length !== sig.length || !timingSafeEqual(Buffer.from(good), Buffer.from(sig))) return null;
  const { data } = await createAdminClient().from("sh_students").select("id,display_name,student_code,email").eq("id", id).maybeSingle();
  return data ?? null;
}
