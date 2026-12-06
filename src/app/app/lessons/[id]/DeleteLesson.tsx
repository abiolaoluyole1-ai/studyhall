"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DeleteLesson({ id }: { id: string }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (!confirm) return <button onClick={() => setConfirm(true)} className="btn btn-sm text-muted hover:text-crit"><Trash2 size={15} /> Delete</button>;
  return (
    <span className="flex items-center gap-2">
      <button className="btn btn-danger btn-sm" onClick={async () => {
        const r = await fetch(`/api/lessons/${id}`, { method: "DELETE" });
        if (r.ok) { router.push("/app/lessons"); router.refresh(); } else setErr((await r.json()).error);
      }}>Delete lesson</button>
      <button className="text-sm font-semibold text-muted" onClick={() => setConfirm(false)}>Cancel</button>
      {err && <span className="text-xs text-crit">{err}</span>}
    </span>
  );
}
