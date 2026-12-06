import "server-only";
import { createClient } from "@supabase/supabase-js";
import { mockClient, mockEnabled } from "./mock";

/** Server-only client with full access. Never import this into client components. */
export function createAdminClient() {
  if (mockEnabled()) return mockClient() as ReturnType<typeof createClient>;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("SUPABASE_SECRET_KEY is not set");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
