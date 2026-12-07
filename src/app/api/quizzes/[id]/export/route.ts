import { getTeacher } from "@/lib/auth";
import { quizResults } from "@/lib/quizzes/results";

/** Spreadsheet-friendly CSV: one row per student, one column per question. Opens in Excel and Google Sheets. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const t = await getTeacher();
  if (!t) return new Response("Sign in first.", { status: 401 });
  const r = await quizResults((await ctx.params).id, t.workspace.id);
  if (!r) return new Response("Not found", { status: 404 });
  // quote every cell; neutralise spreadsheet formulas
  const cell = (v: unknown) => {
    let s = v === null || v === undefined ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const head = ["Student", "Student code", "Status", "Score", "Out of", "Percent", "Time (min)", "Left quiz screen", "Submitted at (UTC)", ...r.questions.map((q) => `Q${q.n}`)];
  const lines = [head.map(cell).join(",")];
  for (const s of r.students) {
    lines.push([
      s.name, s.code, s.status === "submitted" ? "Submitted" : s.status === "in_progress" ? "In progress" : "Not started",
      s.score ?? "", s.max ?? "", s.pct ?? "", s.durationS ? (s.durationS / 60).toFixed(1) : "", s.tabSwitches || "",
      s.submittedAt ? new Date(s.submittedAt).toISOString().replace("T", " ").slice(0, 16) : "",
      ...r.questions.map((q) => (s.status !== "submitted" ? "" : s.results[q.id] ? 1 : 0)),
    ].map(cell).join(","));
  }
  lines.push("");
  lines.push([cell("Class average %"), cell(r.stats.avgPct ?? "")].join(","));
  lines.push([cell("% correct per question"), ...Array(8).fill('""'), ...r.questions.map((q) => cell(q.pct ?? ""))].join(","));
  const name = r.quiz.title.replace(/[^A-Za-z0-9 _-]/g, "").trim().replace(/\s+/g, "-").slice(0, 60) || "quiz";
  return new Response("﻿" + lines.join("\r\n"), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${name}-results.csv"`, "cache-control": "no-store" },
  });
}
