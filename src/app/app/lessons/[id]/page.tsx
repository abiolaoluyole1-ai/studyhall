import { AlertTriangle, ArrowLeft, BookOpen, ClipboardCheck, FileText, Layers, Network, Sparkles } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ConceptMap from "@/components/lesson/ConceptMap";
import Flashcards from "@/components/lesson/Flashcards";
import { getTeacher } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import DeleteLesson from "./DeleteLesson";
import Processing from "./Processing";

export const dynamic = "force-dynamic";
export const metadata = { title: "Lesson" };

/** Renders the AI summary: paragraphs and "- " bullet lines, no HTML injection. */
function Summary({ text }: { text: string }) {
  const blocks = text.split(/\n\s*\n/);
  return (
    <div className="space-y-3 text-ink-2 leading-relaxed">
      {blocks.map((b, i) => {
        const lines = b.split("\n").map((l) => l.trim()).filter(Boolean);
        if (lines.every((l) => /^[-•*]\s+/.test(l))) {
          return <ul key={i} className="space-y-1.5">{lines.map((l, j) => <li key={j} className="flex gap-2"><span className="text-brand-500 mt-1">•</span><span>{l.replace(/^[-•*]\s+/, "").replace(/\*\*/g, "")}</span></li>)}</ul>;
        }
        return <p key={i}>{b.replace(/\*\*/g, "")}</p>;
      })}
    </div>
  );
}

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getTeacher();
  if (!t) redirect(`/login?next=/app/lessons/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = createAdminClient();
  const { data: l } = await db.from("sh_lessons").select("*, sh_classes(id,name)").eq("id", id).maybeSingle();
  if (!l || l.workspace_id !== t.workspace.id) notFound();
  const { data: cards } = l.status === "ready" ? await db.from("sh_cards").select("id,front,back,source_page").eq("lesson_id", id) : { data: [] };
  const terms = (l.key_terms || []) as { term: string; definition: string; page: number | null }[];
  const map = (l.concept_map || {}) as { nodes?: { id: string; label: string; page?: number }[]; edges?: { from: string; to: string; label?: string }[] };
  const cls = l.sh_classes as { id: string; name: string } | null;

  return (
    <div>
      <section className="glow-hero">
        <div className="mx-auto max-w-5xl px-5 pt-6 pb-8">
          <Link href="/app/lessons" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} /> Lessons</Link>
          <div className="mt-4 flex flex-col md:flex-row md:items-end justify-between gap-4 rise">
            <div className="min-w-0">
              <p className="eyebrow"><BookOpen size={15} /> {cls ? cls.name : "Lesson"}</p>
              <h1 className="h-display text-3xl sm:text-5xl mt-2">{l.title}</h1>
              <p className="text-sm text-muted mt-2">
                {l.source_type === "sample" ? "Sample lesson" : l.source_type.toUpperCase()}
                {l.page_count ? ` · ${l.page_count} pages` : ""}{l.word_count ? ` · ${l.word_count.toLocaleString()} words` : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {l.status === "ready" && (
                <span className="btn btn-primary opacity-60 cursor-not-allowed" title="Arrives in the next update"><ClipboardCheck size={17} /> Create quiz (next update)</span>
              )}
              <DeleteLesson id={l.id} />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-5 mt-8">
        {l.status === "processing" && <Processing id={l.id} createdAt={l.created_at} />}

        {l.status === "failed" && (
          <div className="card-lg p-7 max-w-lg mx-auto text-center">
            <span className="inline-grid place-items-center w-14 h-14 rounded-2xl bg-crit-bg text-crit"><AlertTriangle size={26} /></span>
            <p className="mt-4 text-xl font-extrabold tracking-tight">We couldn&apos;t prepare this lesson</p>
            <p className="text-muted mt-2">{l.error}</p>
            <Link href="/app/lessons/new" className="btn btn-primary mt-6">Try again</Link>
          </div>
        )}

        {l.status === "ready" && (
          <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-6">
            <section className="card-lg p-6 sm:p-7">
              <h2 className="font-extrabold text-lg flex items-center gap-2"><Sparkles size={18} className="text-brand-500" /> Summary</h2>
              <div className="mt-4"><Summary text={l.summary || ""} /></div>
            </section>
            <section className="card-lg p-6 sm:p-7">
              <h2 className="font-extrabold text-lg flex items-center gap-2"><Layers size={18} className="text-brand-500" /> Flashcards <span className="badge badge-brand">{cards?.length ?? 0}</span></h2>
              <div className="mt-4"><Flashcards cards={cards || []} /></div>
            </section>
            <section className="card-lg p-6 sm:p-7 lg:col-span-2">
              <h2 className="font-extrabold text-lg flex items-center gap-2"><Network size={18} className="text-brand-500" /> Concept map</h2>
              <div className="mt-4"><ConceptMap nodes={map.nodes || []} edges={map.edges || []} /></div>
            </section>
            <section className="card-lg p-6 sm:p-7 lg:col-span-2">
              <h2 className="font-extrabold text-lg flex items-center gap-2"><FileText size={18} className="text-brand-500" /> Key terms <span className="badge badge-brand">{terms.length}</span></h2>
              <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {terms.map((k) => (
                  <div key={k.term} className="rounded-2xl bg-brand-50/60 border border-brand-100 p-4">
                    <dt className="font-bold flex items-center justify-between gap-2">{k.term}{k.page && <span className="badge badge-info">p. {k.page}</span>}</dt>
                    <dd className="text-sm text-ink-2 mt-1 leading-relaxed">{k.definition}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
