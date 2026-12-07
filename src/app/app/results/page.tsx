import { BarChart3, BookMarked, ChevronRight, FileText, Settings2, Users } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTeacher } from "@/lib/auth";
import { currentTerm } from "@/lib/grades";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Results" };

export default async function ResultsHub() {
  const t = await getTeacher();
  if (!t) redirect("/login?next=/app/results");
  const db = createAdminClient();
  const term = await currentTerm(t.workspace.id);
  const [{ data: classes }, { data: scored }] = await Promise.all([
    db.from("sh_classes").select("id,name,sh_enrollments(count)").eq("workspace_id", t.workspace.id).eq("archived", false).order("name"),
    db.from("sh_scores").select("class_id,subject").eq("term_id", term.id).limit(20000),
  ]);
  const subjectsByClass = new Map<string, Set<string>>();
  for (const s of scored || []) { if (!subjectsByClass.has(s.class_id)) subjectsByClass.set(s.class_id, new Set()); subjectsByClass.get(s.class_id)!.add(s.subject.toLowerCase()); }
  type C = { id: string; name: string; sh_enrollments: { count: number }[] };
  return (
    <div className="pb-12">
      <section className="glow-hero">
        <div className="mx-auto max-w-6xl px-5 pt-7 pb-7 rise">
          <p className="eyebrow"><BarChart3 size={15} /> Results</p>
          <h1 className="h-display text-4xl sm:text-5xl mt-2">Scores &amp; report cards</h1>
          <p className="text-muted mt-2 max-w-xl">Enter CA and exam scores for each class, then download report cards. Studyhall adds the totals, grades and positions for you.</p>
          <Link href="/app/results/term" className="mt-5 inline-flex items-center gap-3 rounded-2xl bg-white border border-line px-4 py-3 hover:border-brand-200">
            <Settings2 size={18} className="text-brand-500" />
            <span><span className="block text-sm font-extrabold">{term.name}</span><span className="block text-xs text-muted">{term.components.map((c) => `${c.name} ${c.max}`).join(" + ")} · tap to change</span></span>
          </Link>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-5 mt-8">
        {!classes?.length ? (
          <div className="card-lg p-8 text-center"><Users size={26} className="mx-auto text-brand-500" /><p className="font-bold mt-3">Create a class first</p><Link href="/app/classes?new=1" className="btn btn-brand mt-5">New class</Link></div>
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(classes as unknown as C[]).map((c) => {
              const n = subjectsByClass.get(c.id)?.size || 0;
              return (
                <li key={c.id} className="card-lg p-5">
                  <div className="flex items-center gap-3">
                    <span className="grid place-items-center w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-400 to-navy text-white font-extrabold">{c.name.slice(0, 1).toUpperCase()}</span>
                    <span className="flex-1 min-w-0"><span className="block text-lg font-extrabold truncate">{c.name}</span><span className="block text-xs text-muted">{c.sh_enrollments?.[0]?.count ?? 0} students · {n} subject{n === 1 ? "" : "s"} scored this term</span></span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Link href={`/app/classes/${c.id}/gradebook`} className="rounded-2xl border border-line px-3 py-3 hover:bg-brand-50 flex items-center gap-2 font-bold text-sm"><BookMarked size={17} className="text-brand-500" /> Enter scores <ChevronRight size={15} className="ml-auto text-muted" /></Link>
                    <Link href={`/app/classes/${c.id}/reports`} className="rounded-2xl bg-navy text-white px-3 py-3 flex items-center gap-2 font-bold text-sm"><FileText size={17} className="text-sun" /> Report cards <ChevronRight size={15} className="ml-auto text-white/50" /></Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
