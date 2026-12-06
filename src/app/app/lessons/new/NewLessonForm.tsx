"use client";

import { BookOpen, ClipboardPaste, FileUp, Sparkles, UploadCloud } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Source = "file" | "text" | "sample";
interface Sample { id: string; title: string; subject: string }

export default function NewLessonForm({ classes, samples, defaultClass }: { classes: { id: string; name: string }[]; samples: Sample[]; defaultClass?: string }) {
  const router = useRouter();
  const [source, setSource] = useState<Source>("file");
  const [title, setTitle] = useState("");
  const [classId, setClassId] = useState(defaultClass || classes[0]?.id || "");
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [sampleId, setSampleId] = useState(samples[0]?.id || "");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  function pick(f: File | undefined | null) {
    if (!f) return;
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").slice(0, 100));
    setError(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const body: Record<string, unknown> = { title, classId: classId || null, source };
      if (source === "file") {
        if (!file) throw new Error("Choose a file to upload.");
        setBusy("Uploading…");
        const type = file.type || (file.name.endsWith(".md") || file.name.endsWith(".txt") ? "text/plain" : "");
        const r = await fetch("/api/lessons/upload-url", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type, size: file.size }) });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        const { error: upErr } = await createClient().storage.from("studyhall-lessons").uploadToSignedUrl(d.path, d.token, file, { contentType: type });
        if (upErr) throw new Error("Upload failed. Check your connection and try again.");
        Object.assign(body, { path: d.path, fileType: d.fileType });
      } else if (source === "text") {
        body.text = text;
      } else {
        body.sampleId = sampleId;
      }
      setBusy("Starting…");
      const r = await fetch("/api/lessons", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      router.push(`/app/lessons/${d.id}`);
    } catch (err) {
      setError((err as Error).message || "Something went wrong.");
      setBusy(null);
    }
  }

  const tabs: { key: Source; label: string; Icon: typeof FileUp }[] = [
    { key: "file", label: "Upload a file", Icon: FileUp },
    { key: "text", label: "Paste notes", Icon: ClipboardPaste },
    { key: "sample", label: "Use a sample", Icon: Sparkles },
  ];

  return (
    <form onSubmit={submit} className="card-lg p-5 sm:p-7 rise">
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[#eef1f7] p-1" role="tablist" aria-label="How to add the lesson">
        {tabs.map(({ key, label, Icon }) => (
          <button key={key} type="button" role="tab" aria-selected={source === key} onClick={() => { setSource(key); setError(null); }}
            className={`rounded-xl py-2.5 px-1 text-xs sm:text-sm font-bold flex flex-col sm:flex-row items-center justify-center gap-1.5 transition ${source === key ? "bg-white shadow-soft text-ink" : "text-muted"}`}>
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      {source === "file" && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }}
          onClick={() => input.current?.click()}
          role="button" tabIndex={0} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
          className={`mt-5 rounded-3xl border-2 border-dashed p-8 text-center cursor-pointer transition ${drag ? "border-brand-500 bg-brand-50" : "border-line-2 hover:border-brand-400 hover:bg-brand-50/40"}`}>
          <input ref={input} type="file" accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
          <span className="inline-grid place-items-center w-14 h-14 rounded-2xl bg-brand-50 text-brand-500"><UploadCloud size={26} /></span>
          {file ? (
            <p className="mt-3 font-bold break-all">{file.name} <span className="text-muted font-medium">· {(file.size / 1024 / 1024).toFixed(1)} MB</span></p>
          ) : (
            <p className="mt-3 font-bold">Tap to choose a file</p>
          )}
          <p className="text-sm text-muted mt-1">PDF, Word (.docx) or text · up to 15 MB</p>
        </div>
      )}

      {source === "text" && (
        <div className="mt-5">
          <label htmlFor="notes" className="text-sm font-semibold">Lesson notes</label>
          <textarea id="notes" value={text} onChange={(e) => setText(e.target.value)} rows={10} placeholder="Paste your lesson notes here…" className="input mt-1.5 !rounded-2xl leading-relaxed" />
          <p className="text-xs text-muted mt-1.5 tnum">{text.trim() ? text.trim().split(/\s+/).length : 0} words · at least 60</p>
        </div>
      )}

      {source === "sample" && (
        <div className="mt-5 grid gap-2">
          {samples.map((s) => (
            <label key={s.id} className={`flex items-center gap-3 rounded-2xl border p-4 cursor-pointer transition ${sampleId === s.id ? "border-brand-500 bg-brand-50/60 ring-2 ring-brand-500/20" : "border-line hover:border-line-2"}`}>
              <input type="radio" name="sample" value={s.id} checked={sampleId === s.id} onChange={() => { setSampleId(s.id); setTitle(s.title); }} className="accent-[var(--brand-500)]" />
              <BookOpen size={18} className="text-brand-500" />
              <span className="flex-1"><span className="block font-bold">{s.title}</span><span className="block text-xs text-muted">{s.subject} · 3 pages</span></span>
            </label>
          ))}
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="title" className="text-sm font-semibold">Lesson title</label>
          <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={source === "sample" ? "Uses the sample's title" : "e.g. The Cell and Its Organelles"} className="input mt-1.5" />
        </div>
        <div>
          <label htmlFor="cls" className="text-sm font-semibold">Class</label>
          <select id="cls" value={classId} onChange={(e) => setClassId(e.target.value)} className="input mt-1.5">
            <option value="">No class yet</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      {error && <p role="alert" className="mt-4 rounded-xl bg-crit-bg text-crit text-sm font-medium px-3 py-2.5">{error}</p>}
      <button disabled={!!busy} className="btn btn-primary w-full mt-6 !py-3.5"><Sparkles size={17} /> {busy ?? "Create study pack"}</button>
      <p className="text-xs text-muted text-center mt-3">Studyhall reads the lesson and drafts a summary, key terms, a concept map and flashcards. It takes about 20–40 seconds.</p>
    </form>
  );
}
