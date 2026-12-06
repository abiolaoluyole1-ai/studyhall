"use client";

import Link from "next/link";
import { KeyRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ResumeForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form id="resume" className="card-lg p-6 sm:p-8 rise scroll-mt-24" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true); setError(null);
      const r = await fetch("/api/student/resume", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }) });
      const d = await r.json().catch(() => ({}));
      setBusy(false);
      if (!r.ok) return setError(d.error || "That didn't work.");
      router.refresh();
    }}>
      <span className="inline-grid place-items-center w-12 h-12 rounded-2xl bg-sun-bg text-[#9a6200]"><KeyRound size={22} /></span>
      <h1 className="text-2xl font-extrabold tracking-tight mt-4">Welcome back</h1>
      <p className="text-muted mt-1">Enter your student code to see your classes and results on this device.</p>
      <label htmlFor="scode" className="block text-sm font-semibold mt-5">Student code</label>
      <input id="scode" required value={code} onChange={(e) => setCode(e.target.value)} placeholder="K7P-Q2M" autoCapitalize="characters" autoCorrect="off" spellCheck={false} className="input mt-1.5 font-mono text-lg tracking-widest uppercase" />
      {error && <p role="alert" className="mt-3 rounded-xl bg-crit-bg text-crit text-sm font-medium px-3 py-2.5">{error}</p>}
      <button disabled={busy} className="btn btn-primary w-full mt-5">{busy ? "Checking…" : "Continue"}</button>
      <Link href="/join" className="block text-center text-sm font-semibold text-muted hover:text-ink mt-4">New here? Join with a class code</Link>
    </form>
  );
}
