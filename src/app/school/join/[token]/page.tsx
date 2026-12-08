import { School } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTeacher } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Join your school" };

/** Staff invite link: sign in (or create an account), then you're added to the school. */
export default async function JoinSchool({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = createAdminClient();
  const { data: inv } = await db.from("sh_invites").select("token,workspace_id,role,revoked,expires_at,uses,sh_workspaces(name)").eq("token", token).maybeSingle();
  const valid = inv && !inv.revoked && new Date(inv.expires_at) > new Date();
  const school = (inv?.sh_workspaces as unknown as { name: string } | null)?.name || "your school";
  if (!valid) {
    return (
      <section className="glow-hero min-h-[70vh]"><div className="mx-auto max-w-md px-5 py-16"><div className="card-lg p-8 text-center">
        <School size={28} className="mx-auto text-brand-500" /><h1 className="text-2xl font-extrabold mt-4">This invite link has expired</h1>
        <p className="text-muted mt-2">Ask your principal or school admin for a new link.</p><Link href="/" className="btn btn-primary mt-6">Go to Studyhall</Link>
      </div></div></section>
    );
  }
  const t = await getTeacher();
  if (!t) {
    return (
      <section className="glow-hero min-h-[70vh]"><div className="mx-auto max-w-md px-5 py-16"><div className="card-lg p-8 text-center rise">
        <School size={28} className="mx-auto text-brand-500" />
        <h1 className="text-2xl font-extrabold mt-4">Join {school} on Studyhall</h1>
        <p className="text-muted mt-2">You&apos;ve been invited as {inv.role === "admin" ? "a principal / school admin" : "a teacher"}. Sign in or create a free account to accept.</p>
        <div className="mt-6 grid gap-2">
          <Link href={`/login?mode=signup&next=/school/join/${token}`} className="btn btn-brand">Create my account</Link>
          <Link href={`/login?next=/school/join/${token}`} className="btn btn-ghost">I already have an account</Link>
        </div>
      </div></div></section>
    );
  }
  const { data: existing } = await db.from("sh_members").select("role").eq("workspace_id", inv.workspace_id).eq("user_id", t.id).maybeSingle();
  if (!existing) {
    await db.from("sh_members").insert({ workspace_id: inv.workspace_id, user_id: t.id, role: inv.role });
    await db.from("sh_invites").update({ uses: (inv.uses || 0) + 1 }).eq("token", token);
  }
  await db.from("sh_profiles").update({ active_workspace_id: inv.workspace_id }).eq("id", t.id);
  redirect("/app?joined=1");
}
