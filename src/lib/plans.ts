import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Plan limits live in the database (sh_plans), so moving to paid plans later is a data change,
 * not a code change. Everything is on "free" today.
 */
export interface PlanLimits { lessons: number; classes: number; students_per_class: number; ai_calls_per_day: number; storage_mb: number; max_file_mb: number }
export interface Plan { id: string; name: string; limits: PlanLimits; features: Record<string, boolean> }

export async function getPlan(workspaceId: string): Promise<Plan> {
  const db = createAdminClient();
  const { data: ws } = await db.from("sh_workspaces").select("plan_id").eq("id", workspaceId).single();
  const { data: plan } = await db.from("sh_plans").select("id,name,limits,features").eq("id", ws?.plan_id || "free").single();
  return plan as Plan;
}

export async function recordUsage(workspaceId: string | null, kind: string, amount = 1, meta: Record<string, unknown> = {}) {
  await createAdminClient().from("sh_usage").insert({ workspace_id: workspaceId, kind, amount, meta });
}

export async function usageToday(workspaceId: string, kind: string) {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  const { data } = await createAdminClient().from("sh_usage").select("amount").eq("workspace_id", workspaceId).eq("kind", kind).gte("created_at", since.toISOString()).limit(5000);
  return (data || []).reduce((s, r) => s + Number(r.amount || 0), 0);
}

export class LimitError extends Error {}

/** Throws LimitError with a friendly message when a workspace is over its plan limit. */
export async function assertWithinLimit(workspaceId: string, what: "lessons" | "classes" | "ai_calls_per_day") {
  const plan = await getPlan(workspaceId);
  const db = createAdminClient();
  if (what === "ai_calls_per_day") {
    if ((await usageToday(workspaceId, "ai_call")) >= plan.limits.ai_calls_per_day) throw new LimitError("You've reached today's AI limit for this workspace. It resets at midnight (UTC).");
    return;
  }
  const table = what === "lessons" ? "sh_lessons" : "sh_classes";
  const { count } = await db.from(table).select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId);
  if ((count || 0) >= plan.limits[what]) throw new LimitError(`Your workspace has reached its limit of ${plan.limits[what]} ${what}.`);
}
