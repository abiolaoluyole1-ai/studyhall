import { School } from "lucide-react";
import { redirect } from "next/navigation";
import { canManageSchool, getTeacher } from "@/lib/auth";
import { logoUrl } from "@/lib/school";
import { createAdminClient } from "@/lib/supabase/admin";
import SchoolSettings from "./SchoolSettings";

export const dynamic = "force-dynamic";
export const metadata = { title: "School" };

export default async function SchoolPage() {
  const t = await getTeacher();
  if (!t) redirect("/login?next=/app/school");
  const db = createAdminClient();
  const [{ data: ws }, { data: members }] = await Promise.all([
    db.from("sh_workspaces").select("name,address,motto,logo_path,brand_color").eq("id", t.workspace.id).single(),
    db.from("sh_members").select("user_id,role,created_at").eq("workspace_id", t.workspace.id).order("created_at"),
  ]);
  const ids = (members || []).map((m) => m.user_id);
  const { data: profiles } = ids.length ? await db.from("sh_profiles").select("id,full_name,email,last_active_at").in("id", ids) : { data: [] };
  const staff = (members || []).map((m) => { const p = (profiles || []).find((x) => x.id === m.user_id); return { id: m.user_id, role: m.role, name: p?.full_name || p?.email?.split("@")[0] || "Teacher", email: p?.email || "", you: m.user_id === t.id }; });
  return (
    <div className="pb-14">
      <section className="glow-hero">
        <div className="mx-auto max-w-3xl px-5 pt-7 pb-6 rise">
          <p className="eyebrow"><School size={15} /> School</p>
          <h1 className="h-display text-3xl sm:text-5xl mt-2">{ws?.name}</h1>
          <p className="text-muted mt-2">Your school&apos;s details, logo and staff. {canManageSchool(t) ? "These appear on report cards and result slips." : "Only the principal or school admin can change these."}</p>
        </div>
      </section>
      <div className="mx-auto max-w-3xl px-5 mt-6">
        <SchoolSettings
          canManage={canManageSchool(t)} isDemo={t.isDemo}
          school={{ name: ws?.name || "", address: ws?.address || "", motto: ws?.motto || "", color: ws?.brand_color || "#0f1d4a", logo: logoUrl(ws?.logo_path) }}
          staff={staff}
        />
      </div>
    </div>
  );
}
