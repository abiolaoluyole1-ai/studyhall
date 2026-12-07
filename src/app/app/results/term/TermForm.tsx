"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Comp = { key: string; name: string; max: number };
type Band = { min: number; grade: string; remark: string };

export default function TermForm({ initial, suggested }: { initial: { name: string; components: Comp[]; grading: Band[]; resumes_on: string | null }; suggested: string }) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [comps, setComps] = useState(initial.components.map((c) => ({ ...c, max: String(c.max) })));
  const [grading, setGrading] = useState(initial.grading.map((g) => ({ ...g, min: String(g.min) })));
  const [resumes, setResumes] = useState(initial.resumes_on || "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const total = comps.reduce((a, c) => a + (Number(c.max) || 0), 0);

  async function save(newTerm = false) {
    setBusy(true);
    setMsg(null);
    const r = await fetch("/api/terms", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, components: comps.map((c) => ({ key: c.key, name: c.name, max: Number(c.max) })), grading: grading.map((g) => ({ ...g, min: Number(g.min) })), resumes_on: resumes || null, newTerm }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: d.error || "Couldn't save." });
    setMsg({ ok: true, text: newTerm ? "New term started. Last term's scores are kept." : "Saved" });
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <section className="card-lg p-5">
        <label htmlFor="term-name" className="text-sm font-semibold">Term name</label>
        <input id="term-name" value={name} onChange={(e) => setName(e.target.value)} className="input mt-1.5" placeholder={suggested} />
        <label htmlFor="resumes" className="block text-sm font-semibold mt-4">Next term begins <span className="font-normal text-muted">(printed on report cards)</span></label>
        <input id="resumes" type="date" value={resumes} onChange={(e) => setResumes(e.target.value)} className="input mt-1.5" />
      </section>

      <section className="card-lg p-5">
        <div className="flex items-center justify-between"><h2 className="font-extrabold">Score split</h2><span className={`badge ${Math.abs(total - 100) < 0.01 ? "badge-ok" : "badge-crit"}`}>Total {total} / 100</span></div>
        <p className="text-sm text-muted mt-1">For example 1st CA 20, 2nd CA 20, Exam 60. You can add assignments or projects too.</p>
        <ul className="mt-4 space-y-2">
          {comps.map((c, i) => (
            <li key={i} className="flex items-center gap-2">
              <input aria-label="Part name" value={c.name} onChange={(e) => setComps(comps.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} className="input w-0 min-w-0 flex-1" />
              <input aria-label="Maximum mark" inputMode="numeric" value={c.max} onChange={(e) => setComps(comps.map((x, j) => (j === i ? { ...x, max: e.target.value.replace(/[^0-9.]/g, "") } : x)))} className="input !w-20 text-center font-bold" />
              {comps.length > 1 && <button onClick={() => setComps(comps.filter((_, j) => j !== i))} aria-label={`Remove ${c.name}`} className="grid place-items-center w-10 h-10 rounded-full text-muted hover:bg-crit-bg hover:text-crit"><Trash2 size={16} /></button>}
            </li>
          ))}
        </ul>
        {comps.length < 8 && <button onClick={() => setComps([...comps, { key: "", name: "Assignment", max: "10" }])} className="btn btn-soft btn-sm mt-3"><Plus size={14} /> Add a part</button>}
      </section>

      <section className="card-lg p-5">
        <h2 className="font-extrabold">Grading scale</h2>
        <p className="text-sm text-muted mt-1">The lowest total for each grade.</p>
        <ul className="mt-4 space-y-2">
          {grading.map((g, i) => (
            <li key={i} className="grid grid-cols-[4rem_5rem_1fr_auto] gap-2 items-center">
              <input aria-label="Grade" value={g.grade} onChange={(e) => setGrading(grading.map((x, j) => (j === i ? { ...x, grade: e.target.value } : x)))} className="input text-center font-extrabold" />
              <input aria-label="From" inputMode="numeric" value={g.min} onChange={(e) => setGrading(grading.map((x, j) => (j === i ? { ...x, min: e.target.value.replace(/[^0-9]/g, "") } : x)))} className="input text-center" />
              <input aria-label="Remark" value={g.remark} onChange={(e) => setGrading(grading.map((x, j) => (j === i ? { ...x, remark: e.target.value } : x)))} className="input w-0 min-w-0" />
              {grading.length > 2 ? <button onClick={() => setGrading(grading.filter((_, j) => j !== i))} aria-label={`Remove grade ${g.grade}`} className="grid place-items-center w-10 h-10 rounded-full text-muted hover:bg-crit-bg hover:text-crit"><Trash2 size={16} /></button> : <span />}
            </li>
          ))}
        </ul>
        {grading.length < 12 && <button onClick={() => setGrading([...grading, { min: "0", grade: "", remark: "" }])} className="btn btn-soft btn-sm mt-3"><Plus size={14} /> Add a grade</button>}
      </section>

      {msg && <p role="alert" className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${msg.ok ? "bg-ok-bg text-ok" : "bg-crit-bg text-crit"}`}>{msg.text}</p>}
      <div className="grid gap-2">
        <button onClick={() => save(false)} disabled={busy} className="btn btn-brand !py-3.5">{busy ? "Saving…" : "Save settings"}</button>
        <button onClick={() => { if (confirm("Start a new term? The current term's scores are kept, and the gradebook starts empty.")) save(true); }} disabled={busy} className="btn btn-ghost">Start a new term</button>
      </div>
    </div>
  );
}
