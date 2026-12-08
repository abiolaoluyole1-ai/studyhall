import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export const LOGO_BUCKET = "studyhall-logos";

export function logoUrl(path: string | null | undefined) {
  if (!path) return null;
  return createAdminClient().storage.from(LOGO_BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Logo bytes for PDFs (null if none or unreadable). */
export async function logoBytes(path: string | null | undefined): Promise<{ bytes: Uint8Array; png: boolean } | null> {
  if (!path) return null;
  const { data } = await createAdminClient().storage.from(LOGO_BUCKET).download(path);
  if (!data) return null;
  return { bytes: new Uint8Array(await data.arrayBuffer()), png: path.endsWith(".png") };
}
