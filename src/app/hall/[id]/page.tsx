import { notFound, redirect } from "next/navigation";
import { getHall } from "@/lib/hall";
import { createAdminClient } from "@/lib/supabase/admin";
import HallLogin from "./HallLogin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Exam" };

export default async function HallStation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const hall = await getHall();
  if (!hall) redirect("/app/hall");
  if (hall.quizId !== id) redirect(`/hall/${hall.quizId}`);
  const { data: q } = await createAdminClient().from("sh_quizzes").select("id,title,subject,status,settings,sh_classes(name),sh_workspaces(name),sh_questions(count)").eq("id", id).maybeSingle();
  if (!q) notFound();
  const s = q.settings as { time_limit_min?: number };
  return (
    <HallLogin
      exam={{ title: q.title, subject: q.subject, open: q.status === "published", minutes: s?.time_limit_min || 0, questions: (q.sh_questions as unknown as { count: number }[])?.[0]?.count ?? 0,
        className: (q.sh_classes as unknown as { name: string } | null)?.name || "", school: (q.sh_workspaces as unknown as { name: string } | null)?.name || "" }}
    />
  );
}
