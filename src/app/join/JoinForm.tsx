"use client";

import Link from "next/link";
import { ArrowRight, Check, Copy, KeyRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function JoinForm({ code, className, knownName }: { code?: string; className?: string; knownName?: string | null }) {
  const router = useRouter();
  const [classCode, setClassCode] = useState(code || "");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ studentCode: string; className: string } | null>(null);
  const [copied, setCopied] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!code) {
      const c = classCode.toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (c.length < 5) return setError("Class codes look like BIO-4K7P.");
      router.push(`/join/${c.slice(0, -4)}-${c.slice(-4)}`);
      return;
    }
    setBusy(true);
    setError(null);
    const r = await fetch("/api/join", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, name }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setError(d.error || "Couldn't join.");
    if (d.isNew) setDone({ studentCode: d.studentCode, className: d.className });
    else { router.push("/me"); router.refresh(); }
  }

  if (done) {
    return (
      <div className="card-lg p-7 text-center rise">
        <span className="inline-grid place-items-center w-14 h-14 rounded-2xl bg-ok-bg text-ok"><Check size={26} /></span>
        <h1 className="text-2xl font-extrabold tracking-tight mt-4">You&apos;re in {done.className}!</h1>
        <p className="text-muted mt-2">This is your <b>student code</b>. Save it: it lets you get back to your results from any phone or computer.</p>
        <div className="mt-5 rounded-2xl bg-sun-bg border border-sun/30 p-4">
          <p className="text-xs font-bold text-[#9a6200] uppercase tracking-wider">Your student code</p>
          <p className="mt-1 text-3xl font-extrabold tracking-[0.15em] font-mono">{done.studentCode}</p>
          <button onClick={async () => { try { await navigator.clipboard.writeText(done.studentCode); setCopied(true); } catch {} }} className="btn btn-ghost btn-sm mt-3">
            {copied ? <><Check size={15} /> Copied</> : <><Copy size={15} /> Copy code</>}
          </button>
        </div>
        <button onClick={() => { router.push("/me"); router.refresh(); }} className="btn btn-primary w-full mt-6">Go to my classes <ArrowRight size={17} /></button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card-lg p-6 sm:p-8 rise">
      {code ? (
        <>
          <p className="eyebrow">Joining class</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-2">{className}</h1>
          <p className="mt-1 font-mono text-sm text-muted">{code}</p>
          {knownName ? (
            <p className="mt-5 rounded-2xl bg-brand-50 px-4 py-3 text-sm">You&apos;ll join as <b>{knownName}</b>.</p>
          ) : (
            <>
              <label htmlFor="name" className="block text-sm font-semibold mt-6">Your full name</label>
              <input id="name" required autoFocus value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="e.g. Ada Okafor" className="input mt-1.5" />
              <p className="text-xs text-muted mt-2">Use the name your teacher knows you by. No account or password needed.</p>
            </>
          )}
        </>
      ) : (
        <>
          <p className="eyebrow">For students</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-2">Join your class</h1>
          <label htmlFor="code" className="block text-sm font-semibold mt-6">Class code</label>
          <input id="code" required autoFocus value={classCode} onChange={(e) => setClassCode(e.target.value)} placeholder="BIO-4K7P" autoCapitalize="characters" autoCorrect="off" spellCheck={false}
            className="input mt-1.5 font-mono text-lg tracking-widest uppercase" />
        </>
      )}
      {error && <p role="alert" className="mt-4 rounded-xl bg-crit-bg text-crit text-sm font-medium px-3 py-2.5">{error}</p>}
      <button disabled={busy} className="btn btn-primary w-full mt-6">{busy ? "Joining…" : code ? "Join class" : "Continue"} <ArrowRight size={17} /></button>
      <Link href="/me#resume" className="mt-4 flex items-center justify-center gap-2 text-sm font-semibold text-muted hover:text-ink"><KeyRound size={15} /> I already have a student code</Link>
    </form>
  );
}
