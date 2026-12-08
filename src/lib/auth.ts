import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const DEMO_TEACHER_EMAIL = "teacher@studyhall.example";

export interface Teacher {
  id: string;
  email: string | null;
  name: string | null;
  isAdmin: boolean;
  isBlocked: boolean;
  isDemo: boolean;
  workspace: { id: string; name: string; role: string; isDemo: boolean };
}

/** Signed-in teacher with their workspace. Creates profile + personal workspace on first visit. */
export async function getTeacher(): Promise<Teacher | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const db = createAdminClient();

  let { data: profile } = await db.from("sh_profiles").select("full_name,is_admin,is_blocked,active_workspace_id").eq("id", user.id).maybeSingle();
  const name = (user.user_metadata?.full_name as string | undefined) ?? (user.user_metadata?.name as string | undefined) ?? null;
  if (!profile) {
    await db.from("sh_profiles").insert({ id: user.id, email: user.email, full_name: name });
    profile = { full_name: name, is_admin: false, is_blocked: false, active_workspace_id: null };
  }

  // the school they last joined or switched to, otherwise their first membership
  let m: { role: string; sh_workspaces: unknown } | null = null;
  if (profile.active_workspace_id) {
    ({ data: m } = await db.from("sh_members").select("role, sh_workspaces(id,name,is_demo)").eq("user_id", user.id).eq("workspace_id", profile.active_workspace_id).maybeSingle());
  }
  if (!m) ({ data: m } = await db.from("sh_members").select("role, sh_workspaces(id,name,is_demo)").eq("user_id", user.id).order("created_at").limit(1).maybeSingle());
  if (!m) {
    const wsName = name ? `${name.split(" ")[0]}'s classroom` : "My classroom";
    const { data: ws } = await db.from("sh_workspaces").insert({ name: wsName, owner_id: user.id }).select("id,name,is_demo").single();
    if (ws) await db.from("sh_members").insert({ workspace_id: ws.id, user_id: user.id, role: "owner" });
    m = { role: "owner", sh_workspaces: ws } as unknown as typeof m;
  }
  const ws = (m as unknown as { role: string; sh_workspaces: { id: string; name: string; is_demo: boolean } }).sh_workspaces;
  return {
    id: user.id,
    email: user.email ?? null,
    name: profile.full_name ?? name,
    isAdmin: !!profile.is_admin,
    isBlocked: !!profile.is_blocked,
    isDemo: user.email === DEMO_TEACHER_EMAIL,
    workspace: { id: ws.id, name: ws.name, role: (m as { role: string }).role, isDemo: !!ws.is_demo },
  };
}

/** Principal/admin or owner: can change school settings, terms and staff. */
export const canManageSchool = (t: Teacher) => t.workspace.role === "owner" || t.workspace.role === "admin";

export function safeNext(next: string | null | undefined, fallback = "/app") {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}
