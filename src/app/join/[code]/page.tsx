import Link from "next/link";
import { normalizeCode } from "@/lib/codes";
import { getStudent } from "@/lib/student";
import { createAdminClient } from "@/lib/supabase/admin";
import JoinForm from "../JoinForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Join a class" };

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
