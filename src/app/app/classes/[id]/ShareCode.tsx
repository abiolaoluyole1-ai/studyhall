"use client";

import { Check, Copy, MessageCircle, Share2 } from "lucide-react";
import { useEffect, useState } from "react";

/** The class invite, laid out for WhatsApp (*bold* works there) with a link that shows a picture card. */
export function inviteText(className: string, school: string, link: string, code: string) {
  return [
    `📚 *${className}*${school ? ` · ${school}` : ""}`,
    ``,
    `You're invited to join our class on Studyhall, where we write our tests and exams.`,
    ``,
    `*How to join*`,
    `1. Tap the link below`,
    `2. Type your full name`,
    `3. Write down the exam number you get`,
    ``,
    `👉 ${link}`,
    ``,
    `Class code: *${code}*`,
  ].join("\n");
}

export default function ShareCode({ code, className, school }: { code: string; className: string; school: string }) {
  const [origin, setOrigin] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [copied, setCopied] = useState<"code" | "msg" | null>(null);
  useEffect(() => { setOrigin(window.location.origin); setCanShare(typeof navigator !== "undefined" && !!navigator.share); }, []);
  const link = `${origin}/join/${code}`;
  const text = inviteText(className, school, link, code);
  const copy = async (what: "code" | "msg") => {
    try { await navigator.clipboard.writeText(what === "code" ? code : text); setCopied(what); setTimeout(() => setCopied(null), 1800); } catch {}
  };
  const share = async () => { try { await navigator.share({ text }); } catch {} };
  const wa = `https://wa.me/?text=${encodeURIComponent(text)}`;
  return (
    <div className="rounded-[20px] glow-dark text-white p-6 sm:p-7 shadow-[4px_4px_0_var(--sun)]">
      <p className="text-sm font-semibold text-white/70">Class code</p>
      <p className="mt-1 text-4xl sm:text-5xl font-extrabold tracking-[0.12em] font-mono">{code}</p>
      <p className="mt-2 text-sm text-white/70">Send students the invite. They tap the link, type their name, and get an exam number.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-sm bg-[#25d366] text-white"><MessageCircle size={15} /> Send on WhatsApp</a>
        {canShare && <button onClick={share} className="btn btn-sm bg-white text-navy"><Share2 size={15} /> Share</button>}
        <button onClick={() => copy("msg")} className="btn btn-sm bg-white/10 text-white border border-white/20">{copied === "msg" ? <Check size={15} /> : <Copy size={15} />} Copy invite</button>
        <button onClick={() => copy("code")} className="btn btn-sm bg-white/10 text-white border border-white/20">{copied === "code" ? <Check size={15} /> : <Copy size={15} />} Copy code</button>
      </div>
    </div>
  );
}
