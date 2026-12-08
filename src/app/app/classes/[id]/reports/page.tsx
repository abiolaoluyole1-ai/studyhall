import { ArrowLeft, Download, FileText } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTeacher } from "@/lib/auth";
import { classReport, ordinal } from "@/lib/grades";
import ReportList from "./ReportList";

export const dynamic = "force-dynamic";
export const metadata = { title: "Report cards" };

export default async function ReportsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getTeacher();
  if (!t) redirect(`/login?next=/app/classes/${id}/reports`);
  const data = await classReport(id, t.workspace.id);
  if (!data) notFound();
  const sorted = [...data.reports].sort((a, b) => (a.position ?? 999) - (b.position ?? 999) || a.student.name.localeCompare(b.student.name));
  return (
    <div className="pb-14">
      <section className="glow-hero">
        <div className="mx-auto max-w-6xl px-5 pt-6 pb-6 rise">
          <Link href="/app/results" className="flex w-fit items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} /> Results</Link>
          <p className="eyebrow mt-5"><FileText size={15} /> Report cards · {data.term.name}</p>
          <h1 className="h-display text-3xl sm:text-5xl mt-2">{data.cls.name}</h1>
          <p className="text-muted mt-2">{data.total} students · {data.subjects.length} subjects with scores. Add comments, then download each report card or the whole class as one PDF.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={`/api/classes/${id}/report-cards`} className="btn btn-brand"><Download size={16} /> Download all report cards</a>
            <Link href={`/app/classes/${id}/gradebook`} className="btn btn-ghost">Enter scores</Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 mt-6">
        {!data.subjects.length ? (
          <div className="card-lg p-8 text-center"><p className="font-bold">No scores yet for {data.term.name}</p><p className="text-sm text-muted mt-1">Enter CA and exam scores in the gradebook first.</p><Link href={`/app/classes/${id}/gradebook`} className="btn btn-brand mt-5">Open gradebook</Link></div>
        ) : (
          <>
            <ReportList classId={id} termId={data.term.id} reports={sorted.map((r) => ({ id: r.student.id, name: r.student.name, code: r.student.code, position: r.position ? ordinal(r.position) : null, average: r.average, total: r.grandTotal, counted: r.counted, teacher: r.teacherComment, principal: r.principalComment, subjects: r.subjects.map((s) => ({ subject: s.subject, total: s.total, grade: s.grade })) }))} />

            <h2 className="h-section text-2xl mt-10">Broadsheet</h2>
            <p className="text-sm text-muted mt-1">Every subject total for the class, as on a school broadsheet.</p>
            <div className="card mt-4 overflow-x-auto">
              <table className="w-full text-sm border-collapse min-w-[560px]">
                <thead><tr className="bg-navy text-white"><th className="sticky left-0 bg-navy text-left px-4 py-3 z-10">Student</th>{data.subjects.map((s) => <th key={s} className="px-3 py-3 text-center whitespace-nowrap">{s}</th>)}<th className="px-3 py-3 text-center">Total</th><th className="px-3 py-3 text-center">Avg</th><th className="px-3 py-3 text-center">Pos.</th></tr></thead>
                <tbody>
                  {sorted.map((r, i) => (
                    <tr key={r.student.id} className={i % 2 ? "bg-brand-50/40" : "bg-white"}>
                      <td className={`sticky left-0 z-10 px-4 py-2.5 font-bold whitespace-nowrap ${i % 2 ? "bg-[var(--stripe)]" : "bg-white"}`}>{r.student.name}</td>
                      {r.subjects.map((s) => <td key={s.subject} className={`px-3 py-2.5 text-center tnum font-semibold ${s.grade === "F" ? "text-crit" : ""}`}>{s.total ?? "ABS"}</td>)}
                      <td className="px-3 py-2.5 text-center font-extrabold tnum">{r.grandTotal}</td>
                      <td className="px-3 py-2.5 text-center font-extrabold tnum">{r.average ?? "–"}</td>
                      <td className="px-3 py-2.5 text-center font-extrabold">{r.position ? ordinal(r.position) : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
