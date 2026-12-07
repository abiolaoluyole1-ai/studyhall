import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Keeps the teacher's Supabase session fresh and protects /app and /admin. */
export async function middleware(request: NextRequest) {
  // exam hall: a lab computer in exam mode can only show the exam (the PIN screen closes it)
  const hall = request.cookies.get("sh_hall")?.value?.split(".")[0];
  const path = request.nextUrl.pathname;
  if (hall && /^[0-9a-f-]{36}$/i.test(hall) && !path.startsWith("/q/") && !path.startsWith("/hall/")) {
    const url = request.nextUrl.clone();
    url.pathname = `/hall/${hall}`;
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (process.env.WEBDOC_MOCK_FILE) return NextResponse.next({ request });
  let response = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(toSet) {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();
  const p = request.nextUrl.pathname;
  if (!user && p.startsWith("/app")) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(p)}`;
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = { matcher: ["/((?!_next/static|_next/image|icon.svg|favicon.ico|api/).*)"] };
