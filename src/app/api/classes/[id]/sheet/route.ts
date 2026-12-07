import { getTeacher } from "@/lib/auth";
import { classSheet, ordinal } from "@/lib/quizzes/sheet";

/** Result sheet as CSV (opens in Excel / Google Sheets) for report cards. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const t = await getTeacher();
  if (!t) return new Response("Sign in first.", { status: 401 });
  const s = await classSheet((await ctx.params).id, t.workspace.id);
  if (!s) return new Response("Not found", { status: 404 });
  const cell = (v: unknown) => { let x = v === null || v === undefined ? "" : String(v); if (/^[=+\-@\t\r]/.test(x)) x = `'${x}`; return `"${x.replace(/"/g, '""')}"`; };
  const lines = [
    [cell(`${s.cls.school} - ${s.cls.name} result sheet`)].join(","),
    ["Student", "Exam number", ...s.exams.map((e) => `${e.label} (%)`), "Exams taken", "Average (%)", "Position"].map(cell).join(","),
    ...s.rows.map((r) => [r.name, r.code, ...r.scores.map((x) => x ?? "ABS"), r.taken, r.avg ?? "", r.position ? ordinal(r.position) : ""].map(cell).join(",")),
    ["Class average", "", ...s.examAvg.map((x) => x ?? "")].map(cell).join(","),
  ];
  const name = s.cls.name.replace(/[^A-Za-z0-9 _-]/g, "").trim().replace(/\s+/g, "-") || "class";
  return new Response("﻿" + lines.join("\r\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${name}-result-sheet.csv"`, "cache-control": "no-store" } });
}
