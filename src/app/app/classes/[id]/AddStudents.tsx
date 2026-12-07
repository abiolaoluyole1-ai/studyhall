"use client";

import { UserPlus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

/** Paste the class list; every student gets an exam number to log in with. */
export default function AddStudents({ classId }: { classId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [names, setNames] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ name: string; code: string }[] | null>(null);
  const count = names.split("\n").filter((n) => n.trim().length >= 2).length;

  async function save() {
    setBusy(true);
    setError(null);
    const r = await fetch(`/api/classes/${classId}/students`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ names }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setError(d.error || "Couldn't add students.");
    setCreated(d.created);
    setNames("");
    router.refresh();
  }

  return (
    <>
      <button onClick={() => { setOpen(true); setCreated(null); }} className="btn btn-primary btn-sm"><UserPlus size={15} /> Add students</button>
      {open && (
        <div className="fixed inset-0 z-[70] grid items-end sm:place-items-center bg-navy/40 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="add-st" onClick={() => !busy && setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full sm:max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] p-6 shadow-card rise max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 id="add-st" className="text-xl font-extrabold tracking-tight">{created ? "Students added" : "Add your class list"}</h2>
              <button onClick={() => setOpen(false)} aria-label="Close" className="grid place-items-center w-9 h-9 rounded-full hover:bg-brand-50"><X size={18} /></button>
            </div>
            {created ? (
              <>
                <p className="text-sm text-muted mt-1">Each student logs in with their exam number. Print the slips and hand them out.</p>
                <ul className="mt-4 divide-y divide-line rounded-2xl border border-line">
                  {created.map((c) => <li key={c.code} className="flex items-center justify-between px-4 py-2.5 text-sm"><span className="font-semibold">{c.name}</span><span className="font-mono font-extrabold tracking-wider">{c.code}</span></li>)}
                </ul>
                <a href={`/app/classes/${classId}/codes`} className="btn btn-brand w-full mt-5">Print exam number slips</a>
              </>
            ) : (
              <>
                <p className="text-sm text-muted mt-1">One full name per line. You can copy the list straight from Excel or your register.</p>
                <label htmlFor="names" className="sr-only">Student names</label>
                <textarea id="names" rows={9} value={names} onChange={(e) => setNames(e.target.value)} className="input mt-4" placeholder={"Adebayo Tolu\nOkafor Chidinma\nMusa Ibrahim"} />
                {error && <p role="alert" className="mt-3 rounded-xl bg-crit-bg text-crit text-sm font-medium px-3 py-2.5">{error}</p>}
                <button onClick={save} disabled={busy || !count} className="btn btn-brand w-full mt-4">{busy ? "Adding…" : `Add ${count || ""} student${count === 1 ? "" : "s"}`}</button>
                <p className="text-xs text-muted mt-3">Students can also still join on their own phones with the class code.</p>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
