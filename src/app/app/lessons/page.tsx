import { BookOpen, FileText, Plus } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTeacher } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Lessons" };

export default async function Lessons() {
  const t = await getTeacher();
  if (!t) redirect("/login?next=/app/lessons");
  const { data } = await createAdminClient().from("sh_lessons").select("id,title,status,source_type,page_count,word_count,created_at,sh_classes(name)").eq("workspace_id", t.workspace.id).order("created_at", { ascending: false });
  type L = { id: string; title: string; status: string; source_type: string; page_count: number | null; word_count: number | null; created_at: string; sh_classes: { name: string } | null };
  const lessons = (data || []) as unknown as L[];
  return (
    <div>
      <section className="glow-hero">
        <div className="mx-auto max-w-6xl px-5 pt-8 pb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 rise">
          <div>
            <p className="eyebrow"><BookOpen size={15} /> Library</p>
            <h1 className="h-display text-4xl sm:text-5xl mt-2">Lessons</h1>
            <p className="text-muted mt-2">Each lesson becomes a study pack: summary, key terms, concept map and flashcards.</p>
          </div>
          <Link href="/app/lessons/new" className="btn btn-primary"><Plus size={17} /> Add a lesson</Link>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-5 mt-8">
        {lessons.length === 0 ? (
          <div className="card-lg p-10 text-center">
            <span className="inline-grid place-items-center w-16 h-16 rounded-3xl bg-brand-50 text-brand-500"><BookOpen size={28} /></span>
            <p className="mt-5 text-xl font-extrabold tracking-tight">No lessons yet</p>
            <p className="mt-1 text-muted">Upload notes or start with a sample lesson. It takes under a minute.</p>
            <Link href="/app/lessons/new" className="btn btn-primary mt-6"><Plus size={17} /> Add your first lesson</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {lessons.map((l) => (
              <Link key={l.id} href={`/app/lessons/${l.id}`} className="card-lg p-6 hover:-translate-y-0.5 transition block">
                <div className="flex items-start justify-between gap-3">
                  <span className="grid place-items-center w-12 h-12 rounded-2xl bg-brand-50 text-brand-500"><FileText size={22} /></span>
                  <span className={`badge ${l.status === "ready" ? "badge-ok" : l.status === "failed" ? "badge-crit" : "badge-sun"}`}>{l.status === "processing" ? "Preparing…" : l.status === "ready" ? "Ready" : "Failed"}</span>
                </div>
                <p className="mt-4 text-lg font-extrabold tracking-tight leading-snug">{l.title}</p>
                <p className="text-sm text-muted mt-1">{l.sh_classes?.name ?? "No class"}{l.page_count ? ` · ${l.page_count} page${l.page_count === 1 ? "" : "s"}` : ""}{l.word_count ? ` · ${l.word_count.toLocaleString()} words` : ""}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
