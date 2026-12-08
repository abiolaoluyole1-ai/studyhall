import Link from "next/link";
import { normalizeCode } from "@/lib/codes";
import { getStudent } from "@/lib/student";
import { createAdminClient } from "@/lib/supabase/admin";
import JoinForm from "../JoinForm";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }) {
  const code = normalizeCode(decodeURIComponent((await params).code));
  const db = createAdminClient();
  const { data: c } = await db.from("sh_classes").select("name, workspace_id").eq("join_code", code).maybeSingle();
  if (!c) return { title: "Join a class", robots: { index: false } };
  const { data: ws } = await db.from("sh_workspaces").select("name").eq("id", c.workspace_id).maybeSingle();
  const school = ws?.name as string | undefined;
  const title = `Join ${c.name}${school ? ` · ${school}` : ""}`;
  const description = `You're invited to join ${c.name}${school ? ` at ${school}` : ""} on Studyhall. Tap to join, type your name and get your exam number.`;
  return { title, description, robots: { index: false }, openGraph: { title, description, url: `/join/${code}` }, twitter: { card: "summary_large_image", title, description } };
}

export default async function JoinCode({ params }: { params: Promise<{ code: string }> }) {
  const code = normalizeCode(decodeURIComponent((await params).code));
  const [{ data: cls }, student] = await Promise.all([
    createAdminClient().from("sh_classes").select("id,name,archived").eq("join_code", code).maybeSingle(),
    getStudent(),
  ]);
  return (
    <section className="glow-hero min-h-[75vh]">
      <div className="mx-auto max-w-md px-5 py-14">
        {!cls || cls.archived ? (
          <div className="card-lg p-8 text-center">
            <h1 className="text-2xl font-extrabold tracking-tight">Class not found</h1>
            <p className="mt-2 text-muted">No class uses the code <span className="font-mono font-bold">{code}</span>. Check it with your teacher.</p>
            <Link href="/join" className="btn btn-primary mt-6">Try another code</Link>
          </div>
        ) : (
          <JoinForm code={code} className={cls.name} knownName={student?.display_name ?? null} />
        )}
      </div>
    </section>
  );
}
