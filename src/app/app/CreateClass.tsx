"use client";

import { Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function CreateClass({ variant = "button", autoOpen = false }: { variant?: "button" | "card"; autoOpen?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(autoOpen);
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await fetch("/api/classes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, subject }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setError(d.error || "Something went wrong.");
    router.push(`/app/classes/${d.id}`);
    router.refresh();
  }

  return (
    <>
      {variant === "card" ? (
        <button onClick={() => setOpen(true)} className="card-lg p-6 grid place-items-center text-center border-dashed border-2 border-brand-200 hover:bg-brand-50/50 transition min-h-48">
          <span><span className="inline-grid place-items-center w-12 h-12 rounded-2xl bg-brand-50 text-brand-500"><Plus size={22} /></span><span className="block mt-3 font-bold">New class</span></span>
        </button>
      ) : (
        <button onClick={() => setOpen(true)} className="btn btn-primary"><Plus size={17} /> New class</button>
      )}
      {open && (
        <div className="fixed inset-0 z-[70] grid items-end sm:place-items-center bg-navy/40 backdrop-blur-sm p-0 sm:p-5" role="dialog" aria-modal="true" aria-labelledby="new-class-title" onClick={() => setOpen(false)}>
          <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full sm:max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] p-6 shadow-card rise">
            <div className="flex items-center justify-between">
              <h2 id="new-class-title" className="text-xl font-extrabold tracking-tight">Create a class</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="grid place-items-center w-9 h-9 rounded-full hover:bg-brand-50"><X size={18} /></button>
            </div>
            <label htmlFor="cls-name" className="block text-sm font-semibold mt-5">Class name</label>
            <input id="cls-name" autoFocus required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. JSS2 Basic Science" className="input mt-1.5" />
            <label htmlFor="cls-subject" className="block text-sm font-semibold mt-4">Subject <span className="text-muted font-normal">(optional)</span></label>
            <input id="cls-subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Biology" className="input mt-1.5" />
            {error && <p role="alert" className="mt-3 rounded-xl bg-crit-bg text-crit text-sm font-medium px-3 py-2.5">{error}</p>}
            <button disabled={busy} className="btn btn-primary w-full mt-6">{busy ? "Creating…" : "Create class"}</button>
            <p className="text-xs text-muted text-center mt-3">You&apos;ll get a join code to share with students.</p>
          </form>
        </div>
      )}
    </>
  );
}
