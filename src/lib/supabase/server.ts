import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { mockClient, mockEnabled } from "./mock";

export async function createClient() {
  if (mockEnabled()) return mockClient() as ReturnType<typeof createServerClient>;
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(toSet) {
          try {
            toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // called from a Server Component; middleware refreshes sessions
          }
        },
      },
    },
  );
}
