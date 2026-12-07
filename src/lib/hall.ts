import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Exam hall (CBT lab) mode: a supervisor opens one exam on a lab computer, which then only
 * shows the exam login. A PIN chosen by the supervisor is needed to leave hall mode.
 * Cookie: sh_hall = quizId.pinHash.signature
 */
export const HALL_COOKIE = "sh_hall";
const secret = () => process.env.STUDENT_SESSION_SECRET || process.env.SUPABASE_SECRET_KEY || "dev-only-secret";
const hmac = (s: string) => createHmac("sha256", secret()).update(s).digest("base64url");
const pinHash = (quizId: string, pin: string) => hmac(`pin:${quizId}:${pin}`).slice(0, 22);

export async function openHall(quizId: string, pin: string) {
  const ph = pinHash(quizId, pin);
  (await cookies()).set(HALL_COOKIE, `${quizId}.${ph}.${hmac(`${quizId}.${ph}`)}`, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 14,
  });
}

export async function getHall(): Promise<{ quizId: string; ph: string } | null> {
  const raw = (await cookies()).get(HALL_COOKIE)?.value;
  if (!raw) return null;
  const [quizId, ph, sig] = raw.split(".");
  if (!quizId || !ph || !sig) return null;
  const good = hmac(`${quizId}.${ph}`);
  if (good.length !== sig.length || !timingSafeEqual(Buffer.from(good), Buffer.from(sig))) return null;
  return { quizId, ph };
}

export function pinMatches(hall: { quizId: string; ph: string }, pin: string) {
  return pinHash(hall.quizId, pin) === hall.ph;
}

export async function closeHall() {
  (await cookies()).delete(HALL_COOKIE);
}
