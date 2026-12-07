import { ArrowLeft, BookOpen, Layers, Network } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AskPanel from "@/components/lesson/AskPanel";
import ConceptMap from "@/components/lesson/ConceptMap";
import Flashcards from "@/components/lesson/Flashcards";
import Summary from "@/components/lesson/Summary";
import { getStudent } from "@/lib/student";
import { askSuggestions, studentClass } from "@/lib/student-access";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Lesson" };

export default async function StudentLesson({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const student = await getStudent();
  if (!student) redirect("/me");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = createAdminClient();
  const { data: l } = await db.from("sh_lessons").select("id,title,class_id,status,summary,key_terms,concept_map").eq("id", id).maybeSingle();
  if (!l || l.status !== "ready" || !l.class_id) notFound();
  const cls = await studentClass(l.class_id, student.id);
  if (!cls) notFound();
  const { data: cards } = await db.from("sh_cards").select("id,front,back,source_page").eq("lesson_id", id);
  const terms = (l.key_terms || []) as { term: string; definition: string; page: number | null }[];
  const map = (l.concept_map || {}) as { nodes?: { id: string; label: string; page?: number | null }[]; edges?: { from: string; to: string; label?: string }[] };

  return (
    <div className="pb-12">
      <section className="glow-hero">
        <div className="mx-auto max-w-5xl px-5 pt-6 pb-7 rise">
          <Link href={`/me/class/${cls.id}`} className="flex w-fit items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} /> {cls.name}</Link>
          <p className="eyebrow mt-5"><BookOpen size={15} /> Lesson</p>
          <h1 className="h-display text-3xl sm:text-5xl mt-2">{l.title}</h1>
        </div>
      </section>
      <div className="mx-auto max-w-5xl px-5 mt-6 grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6 items-start">
        <div className="space-y-6 min-w-0 order-2 lg:order-1">
          {l.summary && <section className="card-lg p-6"><h2 className="font-extrabold text-lg">Summary</h2><div className="mt-3"><Summary text={l.summary} /></div></section>}
          {!!terms.length && (
            <section className="card-lg p-6">
              <h2 className="font-extrabold text-lg">Key terms</h2>
              <dl className="mt-3 divide-y divide-line">
                {terms.map((t) => <div key={t.term} className="py-3"><dt className="font-bold">{t.term}{t.page ? <span className="text-xs text-muted font-semibold"> · p. {t.page}</span> : null}</dt><dd className="text-sm text-ink-2 mt-0.5">{t.definition}</dd></div>)}
              </dl>
            </section>
          )}
          {!!cards?.length && <section className="card-lg p-6"><h2 className="font-extrabold text-lg flex items-center gap-2"><Layers size={18} className="text-brand-500" /> Flashcards</h2><div className="mt-4"><Flashcards cards={cards} /></div></section>}
          {!!map.nodes?.length && <section className="card-lg p-6"><h2 className="font-extrabold text-lg flex items-center gap-2"><Network size={18} className="text-brand-500" /> Concept map</h2><div className="mt-4"><ConceptMap nodes={map.nodes} edges={map.edges || []} /></div></section>}
        </div>
        <div className="order-1 lg:order-2 lg:sticky lg:top-24">
          <AskPanel lessonId={l.id} scopeLabel={l.title} suggestions={askSuggestions(terms, l.title)} disabled={!cls.allow_ask || cls.archived} />
        </div>
      </div>
    </div>
  );
}
