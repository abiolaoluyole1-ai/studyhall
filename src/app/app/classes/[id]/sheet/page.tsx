import { ArrowLeft, Download, FileSpreadsheet } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTeacher } from "@/lib/auth";
import { classSheet, ordinal } from "@/lib/quizzes/sheet";
import PrintButton from "../codes/PrintButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Result sheet" };

const tone = (p: number | null) => (p === null ? "text-muted" : p >= 70 ? "text-ok" : p >= 50 ? "text-ink" : p >= 40 ? "text-[#9a6200]" : "text-crit");

export default async function SheetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getTeacher();
  if (!t) redirect(`/login?next=/app/classes/${id}/sheet`);
  const s = await classSheet(id, t.workspace.id);
  if (!s) notFound();
  return (
    <div className="pb-12">
      <section className="glow-hero print:hidden">
        <div className="mx-auto max-w-6xl px-5 pt-6 pb-6 rise">
          <Link href={`/app/classes/${id}`} className="flex w-fit items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} /> {s.cls.name}</Link>
          <p className="eyebrow mt-5"><FileSpreadsheet size={15} /> Result sheet</p>
          <h1 className="h-display text-3xl sm:text-5xl mt-2">{s.cls.name}</h1>
          <p className="text-muted mt-2">Best score per exam, average across exams taken, and class position. ABS means the student didn&apos;t write that exam.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href={`/api/classes/${id}/sheet`} className="btn btn-brand"><Download size={16} /> Download for Excel</a>
            <PrintButton />
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-5 mt-6 print:mt-0 print:px-0">
        <div className="hidden print:block mb-4"><p className="text-sm font-bold">{s.cls.school}</p><h1 className="text-2xl font-extrabold">{s.cls.name}: result sheet</h1></div>
        {!s.exams.length ? <div className="card p-6 text-sm text-muted">No exams published to this class yet. Results appear here once students write them.</div> : (
          <div className="card overflow-x-auto print:shadow-none print:border-0">
            <table className="w-full text-sm border-collapse min-w-[560px]">
              <thead>
                <tr className="bg-navy text-white text-left">
                  <th className="sticky left-0 bg-navy px-4 py-3 font-bold z-10">Student</th>
                  {s.exams.map((e) => <th key={e.id} className="px-3 py-3 font-bold text-center whitespace-nowrap" title={e.title}>{e.label}</th>)}
                  <th className="px-3 py-3 font-bold text-center">Avg %</th>
                  <th className="px-3 py-3 font-bold text-center">Pos.</th>
                </tr>
              </thead>
              <tbody>
                {s.rows.map((r, i) => (
                  <tr key={r.id} className={i % 2 ? "bg-brand-50/40" : "bg-white"}>
                    <td className={`sticky left-0 px-4 py-2.5 z-10 ${i % 2 ? "bg-[var(--stripe)]" : "bg-white"}`}><span className="block font-bold whitespace-nowrap">{r.name}</span><span className="block text-[11px] text-muted font-mono">{r.code}</span></td>
                    {r.scores.map((x, k) => <td key={k} className={`px-3 py-2.5 text-center font-bold tnum ${tone(x)}`} title={r.raw[k] || "Absent"}>{x ?? "ABS"}</td>)}
                    <td className="px-3 py-2.5 text-center font-extrabold tnum">{r.avg ?? "–"}</td>
                    <td className="px-3 py-2.5 text-center font-extrabold">{r.position ? ordinal(r.position) : "–"}</td>
                  </tr>
                ))}
                <tr className="border-t-2 border-navy bg-white">
                  <td className="sticky left-0 bg-white px-4 py-2.5 font-extrabold z-10">Class average</td>
                  {s.examAvg.map((x, k) => <td key={k} className="px-3 py-2.5 text-center font-extrabold tnum">{x ?? "–"}</td>)}
                  <td colSpan={2} />
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
