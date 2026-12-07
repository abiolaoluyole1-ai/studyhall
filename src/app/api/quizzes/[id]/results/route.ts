import { NextResponse } from "next/server";
import { getTeacher } from "@/lib/auth";
import { quizResults } from "@/lib/quizzes/results";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const t = await getTeacher();
  if (!t) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const r = await quizResults((await ctx.params).id, t.workspace.id);
  if (!r) return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  return NextResponse.json(r, { headers: { "cache-control": "no-store" } });
}
