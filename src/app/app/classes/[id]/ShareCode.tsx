"use client";

import { Check, Copy, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";

export default function ShareCode({ code, className }: { code: string; className: string }) {
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  useEffect(() => setOrigin(window.location.origin), []);
  const link = `${origin}/join/${code}`;
  const copy = async (what: "code" | "link") => {
    try { await navigator.clipboard.writeText(what === "code" ? code : link); setCopied(what); setTimeout(() => setCopied(null), 1800); } catch {}
  };
  const wa = `https://wa.me/?text=${encodeURIComponent(`Join our class "${className}" on Studyhall: ${link} (class code: ${code})`)}`;
  return (
    <div className="rounded-[28px] glow-dark text-white p-6 sm:p-7 shadow-glow">
      <p className="text-sm font-semibold text-white/70">Class code</p>
      <p className="mt-1 text-4xl sm:text-5xl font-extrabold tracking-[0.12em] font-mono">{code}</p>
      <p className="mt-2 text-sm text-white/70">Students go to <span className="font-semibold text-white">{origin.replace(/^https?:\/\//, "") || "studyhall"}/join</span> and type this code with their name.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button onClick={() => copy("code")} className="btn btn-sm bg-white text-navy">{copied === "code" ? <Check size={15} /> : <Copy size={15} />} Copy code</button>
        <button onClick={() => copy("link")} className="btn btn-sm bg-white/10 text-white border border-white/20">{copied === "link" ? <Check size={15} /> : <Copy size={15} />} Copy link</button>
        <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-sm bg-[#25d366] text-white"><MessageCircle size={15} /> Share on WhatsApp</a>
      </div>
    </div>
  );
}
