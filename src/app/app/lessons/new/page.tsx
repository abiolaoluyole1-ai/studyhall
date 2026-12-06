import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTeacher } from "@/lib/auth";
import { SAMPLE_LESSONS } from "@/lib/lessons/samples";
import { createAdminClient } from "@/lib/supabase/admin";
import NewLessonForm from "./NewLessonForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Add a lesson" };

export default async function NewLesson({ searchParams }: { searchParams: Promise<{ class?: string }> }) {
  const t = await getTeacher();
  if (!t) redirect("/login?next=/app/lessons/new");
  const { class: defaultClass } = await searchParams;
  const { data: classes } = await createAdminClient().from("sh_classes").select("id,name").eq("workspace_id", t.workspace.id).eq("archived", false).order("created_at", { ascending: false });
  return (
    <section className="glow-hero min-h-[80vh]">
      <div className="mx-auto max-w-2xl px-5 pt-6 pb-16">
        <Link href="/app/lessons" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} /> Lessons</Link>
        <h1 className="h-display text-4xl mt-4">Add a lesson</h1>
        <p className="text-muted mt-2 mb-6">Upload your notes, paste them in, or try one of our sample lessons.</p>
        <NewLessonForm classes={classes || []} samples={SAMPLE_LESSONS.map(({ id, title, subject }) => ({ id, title, subject }))} defaultClass={defaultClass} />
      </div>
    </section>
  );
}
