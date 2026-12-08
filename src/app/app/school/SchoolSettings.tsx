"use client";

import { Check, Copy, ImageUp, MessageCircle, Shield, Trash2, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Staff = { id: string; role: string; name: string; email: string; you: boolean };
const ROLE = { owner: "Owner", admin: "Principal / admin", teacher: "Teacher" } as Record<string, string>;

export default function SchoolSettings({ canManage, isDemo, school, staff }: { canManage: boolean; isDemo: boolean; school: { name: string; address: string; motto: string; color: string; logo: string | null }; staff: Staff[] }) {
  const router = useRouter();
  const [f, setF] = useState(school);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [links, setLinks] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState<string | null>(null);
  const locked = !canManage || isDemo;

  async function saveDetails() {
    setBusy("details"); setMsg(null);
    const r = await fetch("/api/school", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: f.name, address: f.address, motto: f.motto, brand_color: f.color }) });
    setBusy(null);
    setMsg(r.ok ? { ok: true, text: "School details saved" } : { ok: false, text: (await r.json().catch(() => ({}))).error || "Couldn't save." });
    if (r.ok) router.refresh();
  }
  async function upload(file: File) {
    setBusy("logo"); setMsg(null);
    const fd = new FormData(); fd.set("file", file);
    const r = await fetch("/api/school/logo", { method: "POST", body: fd });
    const d = await r.json().catch(() => ({}));
    setBusy(null);
    if (!r.ok) return setMsg({ ok: false, text: d.error || "Upload failed." });
    setF({ ...f, logo: d.url });
    setMsg({ ok: true, text: "Logo updated" });
  }
  async function invite(role: "teacher" | "admin") {
    setBusy(role);
    const r = await fetch("/api/school/invites", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ role }) });
    const d = await r.json().catch(() => ({}));
    setBusy(null);
    if (!r.ok) return setMsg({ ok: false, text: d.error || "Couldn't create a link." });
    setLinks({ ...links, [role]: d.url });
    try { await navigator.clipboard.writeText(d.url); setCopied(role); setTimeout(() => setCopied(null), 2500); } catch { /* shown below */ }
  }
  async function member(userId: string, body: object) {
    setBusy(userId);
    const r = await fetch("/api/school/members", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ userId, ...body }) });
    setBusy(null);
    if (!r.ok) return setMsg({ ok: false, text: (await r.json().catch(() => ({}))).error || "Couldn't update." });
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <section className="card-lg p-5">
        <h2 className="font-extrabold">School details</h2>
        <div className="mt-4 flex items-center gap-4">
          <span className="grid place-items-center w-20 h-20 rounded-2xl border border-line bg-white overflow-hidden shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {f.logo ? <img src={f.logo} alt="School logo" className="w-full h-full object-contain" /> : <ImageUp size={24} className="text-muted" />}
          </span>
          <div>
            <label className={`btn btn-soft btn-sm ${locked ? "opacity-50 pointer-events-none" : "cursor-pointer"}`}>
              <ImageUp size={14} /> {busy === "logo" ? "Uploading…" : f.logo ? "Change logo" : "Upload logo"}
              <input type="file" accept="image/png,image/jpeg" className="sr-only" disabled={locked} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            </label>
            <p className="text-xs text-muted mt-1.5">PNG or JPG, under 1 MB. A square logo looks best.</p>
          </div>
        </div>
        <div className="mt-4 grid gap-3">
          <label className="block"><span className="text-sm font-semibold">School name</span><input disabled={locked} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="input mt-1.5" /></label>
          <label className="block"><span className="text-sm font-semibold">Address</span><input disabled={locked} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} className="input mt-1.5" placeholder="e.g. 12 Unity Road, Ikeja, Lagos" /></label>
          <label className="block"><span className="text-sm font-semibold">Motto</span><input disabled={locked} value={f.motto} onChange={(e) => setF({ ...f, motto: e.target.value })} className="input mt-1.5" placeholder="e.g. Knowledge and Character" /></label>
          <label className="flex items-center gap-3"><span className="text-sm font-semibold">Report card colour</span><input disabled={locked} type="color" value={f.color} onChange={(e) => setF({ ...f, color: e.target.value })} className="w-12 h-10 rounded-xl border border-line" /></label>
        </div>
        {!locked && <button onClick={saveDetails} disabled={busy === "details"} className="btn btn-brand mt-5">{busy === "details" ? "Saving…" : "Save details"}</button>}
        {isDemo && <p className="text-xs text-muted mt-3">The demo school&apos;s details are locked.</p>}
      </section>

      <section className="card-lg p-5">
        <h2 className="font-extrabold">Staff</h2>
        <p className="text-sm text-muted mt-1">Everyone here sees all classes, exams and results in the school. The principal or admin also manages terms, settings and staff.</p>
        <ul className="mt-4 divide-y divide-line">
          {staff.map((s) => (
            <li key={s.id} className="py-3 flex items-center gap-3">
              <span className="grid place-items-center w-10 h-10 rounded-full bg-brand-50 text-brand-600 text-xs font-extrabold shrink-0">{s.name.slice(0, 2).toUpperCase()}</span>
              <span className="flex-1 min-w-0"><span className="block font-bold truncate">{s.name}{s.you && <span className="text-muted font-semibold"> (you)</span>}</span><span className="block text-xs text-muted truncate">{s.email}</span></span>
              {canManage && !s.you && s.role !== "owner" && !isDemo ? (
                <>
                  <select aria-label={`Role for ${s.name}`} value={s.role} disabled={busy === s.id} onChange={(e) => member(s.id, { role: e.target.value })} className="input !w-auto !py-1.5 !text-sm"><option value="teacher">Teacher</option><option value="admin">Principal / admin</option></select>
                  <button aria-label={`Remove ${s.name}`} disabled={busy === s.id} onClick={() => confirm(`Remove ${s.name} from the school?`) && member(s.id, { remove: true })} className="grid place-items-center w-9 h-9 rounded-full text-muted hover:bg-crit-bg hover:text-crit"><Trash2 size={15} /></button>
                </>
              ) : <span className="badge badge-brand inline-flex items-center gap-1">{s.role !== "teacher" && <Shield size={11} />}{ROLE[s.role] || s.role}</span>}
            </li>
          ))}
        </ul>
        {canManage && !isDemo && (
          <div className="mt-4 rounded-2xl bg-brand-50/60 p-4">
            <p className="font-bold flex items-center gap-2"><UserPlus size={16} className="text-brand-500" /> Invite staff</p>
            <p className="text-sm text-muted mt-1">Share a link on WhatsApp. They sign in, and they&apos;re added to this school.</p>
            <div className="mt-3 grid sm:grid-cols-2 gap-2">
              {(["teacher", "admin"] as const).map((role) => (
                <div key={role} className="space-y-1.5">
                  <button onClick={() => invite(role)} disabled={!!busy} className="btn btn-primary btn-sm w-full">{copied === role ? <><Check size={14} /> Link copied</> : <><Copy size={14} /> {role === "teacher" ? "Copy teacher invite link" : "Copy principal/admin link"}</>}</button>
                  {links[role] && <a href={`https://wa.me/?text=${encodeURIComponent(`🏫 *${school.name}* on Studyhall\n\nYou're invited to join as ${role === "teacher" ? "a teacher" : "an admin"}.\n\n*How to join*\n1. Tap the link below\n2. Sign in with your email\n3. You'll be added to the school\n\n👉 ${links[role]}`)}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm w-full"><MessageCircle size={14} /> Share on WhatsApp</a>}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
      {msg && <p role="alert" className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${msg.ok ? "bg-ok-bg text-ok" : "bg-crit-bg text-crit"}`}>{msg.text}</p>}
    </div>
  );
}
