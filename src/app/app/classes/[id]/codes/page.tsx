import { notFound, redirect } from "next/navigation";
import { getTeacher } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import PrintButton from "./PrintButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Exam number slips" };

export default async function CodesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getTeacher();
  if (!t) redirect(`/login?next=/app/classes/${id}/codes`);
  const db = createAdminClient();
  const { data: cls } = await db.from("sh_classes").select("id,name,join_code,workspace_id").eq("id", id).maybeSingle();
  if (!cls || cls.workspace_id !== t.workspace.id) notFound();
  const { data: enr } = await db.from("sh_enrollments").select("sh_students(display_name,student_code)").eq("class_id", id);
  const list = ((enr || []) as unknown as { sh_students: { display_name: string; student_code: string } }[]).map((e) => e.sh_students).filter(Boolean).sort((a, b) => a.display_name.localeCompare(b.display_name));
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://iblox-studyhall.vercel.app").replace(/^https?:\/\//, "");
  return (
    <div className="mx-auto max-w-4xl px-5 py-6 print:p-0">
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3 mb-5">
        <div><h1 className="text-2xl font-extrabold tracking-tight">{cls.name}: exam numbers</h1><p className="text-sm text-muted">{list.length} students. Print, cut along the lines, and hand each student their slip.</p></div>
        <PrintButton />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 print:grid-cols-3 gap-0 border-l border-t border-dashed border-line-2">
        {list.map((s) => (
          <div key={s.student_code} className="border-r border-b border-dashed border-line-2 p-4 break-inside-avoid">
            <p className="text-[11px] font-bold text-muted uppercase tracking-wide">Studyhall · {cls.name}</p>
            <p className="font-extrabold mt-1 leading-tight">{s.display_name}</p>
            <p className="text-[11px] text-muted mt-2">Exam number</p>
            <p className="font-mono text-2xl font-extrabold tracking-wider">{s.student_code}</p>
            <p className="text-[10px] text-muted mt-2">On your phone: {site}/me</p>
          </div>
        ))}
      </div>
      {!list.length && <p className="text-muted">No students yet. Add your class list first.</p>}
    </div>
  );
}
