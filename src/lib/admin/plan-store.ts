import { sql } from "@/lib/db";
import { normalizePlan, parsePlanJson, type AdminPlan } from "@/lib/admin/plan";

export async function readStoredPlan(): Promise<AdminPlan | null> {
  const rows = await sql<{ plan_json: unknown }>("select plan_json from admin_plan_override where id = 1");
  if (!rows[0]) return null;
  return normalizePlan(rows[0].plan_json);
}

export async function saveStoredPlan(plan: AdminPlan): Promise<void> {
  await sql(
    `insert into admin_plan_override (id, plan_json, updated_at)
     values (1, $1::jsonb, now())
     on conflict (id) do update set plan_json = excluded.plan_json, updated_at = now()`,
    [JSON.stringify(plan)],
  );
}

export function readEnvPlan(): AdminPlan | null {
  const raw = process.env.ADMIN_PLAN_JSON?.trim() ?? "";
  if (!raw) return null;
  return parsePlanJson(raw);
}

export async function loadAdminPlan(): Promise<{ plan: AdminPlan | null; source: "dashboard" | "environment" | null; error: string | null }> {
  try {
    const stored = await readStoredPlan();
    if (stored) return { plan: stored, source: "dashboard", error: null };
  } catch (error) {
    return { plan: null, source: null, error: error instanceof Error ? error.message : "Stored plan is invalid." };
  }

  try {
    const envPlan = readEnvPlan();
    if (envPlan) return { plan: envPlan, source: "environment", error: null };
    return { plan: null, source: null, error: null };
  } catch (error) {
    return { plan: null, source: null, error: error instanceof Error ? error.message : "ADMIN_PLAN_JSON is invalid." };
  }
}
