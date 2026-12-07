import Link from "next/link";
import { getTeacher } from "@/lib/auth";
import { getHall } from "@/lib/hall";
import { getStudent } from "@/lib/student";
import Logo from "./Logo";
import NavLinks from "./NavLinks";
import TabBar from "./TabBar";
import UserMenu from "./UserMenu";

export default async function SiteHeader() {
  const [teacher, student, hall] = await Promise.all([getTeacher(), getStudent(), getHall()]);
  if (hall) return null; // exam hall computers show only the exam
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line/70 bg-white/75 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-5 h-16 flex items-center justify-between gap-4">
          <Link href={teacher ? "/app" : student ? "/me" : "/"} aria-label="Studyhall home" className="rounded-xl"><Logo /></Link>
          {teacher ? (
            <div className="flex items-center gap-2">
              <NavLinks />
              <UserMenu name={teacher.name} email={teacher.email} />
            </div>
          ) : (
            <nav className="flex items-center gap-1 sm:gap-2 text-sm font-semibold" aria-label="Main">
              {student ? (
                <Link href="/me" className="btn btn-soft btn-sm">My classes</Link>
              ) : (
                <Link href="/join" className="btn btn-soft btn-sm">Join a class</Link>
              )}
              <Link href="/login" className="rounded-full px-3 py-2 text-ink-2 hover:bg-brand-50 hidden sm:inline-flex">Teacher sign in</Link>
              <Link href="/login" className="rounded-full px-3 py-2 text-ink-2 hover:bg-brand-50 sm:hidden">Sign in</Link>
            </nav>
          )}
        </div>
      </header>
      {teacher && <TabBar />}
    </>
  );
}
