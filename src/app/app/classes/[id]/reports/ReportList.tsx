"use client";

import { Check, ChevronDown, FileDown, MessageSquareText } from "lucide-react";
import { useState } from "react";

type R = { id: string; name: string; code: string; position: string | null; average: number | null; total: number; counted: number; teacher: string; principal: string; subjects: { subject: string; total: number | null; grade: string }[] };

function Row({ r, classId, termId }: { r: R; classId: string; termId: string }) {
  const [open, setOpen] = useState(false);
  const [teacher, setTeacher] = useState(r.teacher);
  const [principal, setPrincipal] = useState(r.principal);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  async function save() {
    setState("saving");
    const res = await fetch(`/api/classes/${classId}/comments`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ termId, studentId: r.id, teacher, principal }) });
    setState(res.ok ? "saved" : "error");
  }
  const hasComments = !!(teacher || principal);
  return (
    <li>
      <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5">
        <span className={`grid place-items-center shrink-0 w-11 h-11 rounded-2xl text-xs font-extrabold ${r.position === "1st" ? "bg-sun text-navy" : "bg-brand-50 text-brand-600"}`}>{r.position || "–"}</span>
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex-1 min-w-0 text-left">
          <span className="block font-bold truncate">{r.name}</span>
          <span className="block text-xs text-muted">Average {r.average ?? "–"}% · {r.counted} subjects · {hasComments ? <span className="text-ok font-semibold">comments added</span> : "no comments yet"}</span>
        </button>
        <a href={`/api/classes/${classId}/report-cards?student=${r.id}`} className="btn btn-soft btn-sm shrink-0" aria-label={`Download ${r.name}'s report card`}><FileDown size={15} /> <span className="hidden sm:inline">PDF</span></a>
        <button onClick={() => setOpen(!open)} aria-label="Show details" className="grid place-items-center w-9 h-9 rounded-full text-muted hover:bg-brand-50 shrink-0"><ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} /></button>
      </div>
      {open && (
        <div className="px-4 sm:px-5 pb-5 rise">
          <div className="flex flex-wrap gap-1.5">
            {r.subjects.map((s) => <span key={s.subject} className={`rounded-xl px-2.5 py-1.5 text-xs font-bold ${s.total === null ? "bg-bg text-muted" : s.grade === "F" ? "bg-crit-bg text-crit" : s.grade === "A" ? "bg-ok-bg text-ok" : "bg-brand-50 text-ink"}`}>{s.subject}: {s.total ?? "ABS"} {s.total !== null && `(${s.grade})`}</span>)}
          </div>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="block"><span className="text-sm font-semibold flex items-center gap-1.5"><MessageSquareText size={14} /> Class teacher&apos;s comment</span>
              <textarea rows={2} maxLength={300} value={teacher} onChange={(e) => { setTeacher(e.target.value); setState("idle"); }} className="input mt-1.5" placeholder="e.g. A hardworking student. Keep it up." /></label>
            <label className="block"><span className="text-sm font-semibold flex items-center gap-1.5"><MessageSquareText size={14} /> Principal&apos;s comment</span>
              <textarea rows={2} maxLength={300} value={principal} onChange={(e) => { setPrincipal(e.target.value); setState("idle"); }} className="input mt-1.5" placeholder="e.g. Good result. Promoted." /></label>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <button onClick={save} disabled={state === "saving"} className="btn btn-primary btn-sm">{state === "saving" ? "Saving…" : "Save comments"}</button>
            {state === "saved" && <span className="text-sm font-semibold text-ok inline-flex items-center gap-1"><Check size={15} /> Saved</span>}
            {state === "error" && <span className="text-sm font-semibold text-crit">Couldn&apos;t save. Try again.</span>}
          </div>
        </div>
      )}
    </li>
  );
}

export default function ReportList({ classId, termId, reports }: { classId: string; termId: string; reports: R[] }) {
  return <ul className="card divide-y divide-line">{reports.map((r) => <Row key={r.id} r={r} classId={classId} termId={termId} />)}</ul>;
}
