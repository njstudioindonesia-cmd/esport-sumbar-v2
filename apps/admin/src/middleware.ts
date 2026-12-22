import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";

function applySecurityHeaders(response: NextResponse) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  response.headers.set(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains; preload"
  );
  return response;
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Izinkan healthcheck dan halaman login
  if (path.startsWith("/api/healthz")) {
    return applySecurityHeaders(NextResponse.next());
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    if (path.startsWith("/login")) {
      return applySecurityHeaders(NextResponse.next());
    }
    return applySecurityHeaders(NextResponse.redirect(new URL("/login", request.url)));
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, {
            ...options,
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            path: "/",
          })
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isLoginRoute = path === "/login" || path.startsWith("/login/");

  if (!user) {
    if (isLoginRoute) {
      return applySecurityHeaders(response);
    }
    if (path.startsWith("/api/")) {
      return applySecurityHeaders(
        NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
      );
    }
    const loginUrl = new URL("/login", request.url);
    if (path !== "/") {
      loginUrl.searchParams.set("redirectTo", path);
    }
    return applySecurityHeaders(NextResponse.redirect(loginUrl));
  }

  // Verifikasi peran platform_admin dari tabel accounts
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || supabaseAnonKey;
  const adminDb = createSupabaseClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: account } = await adminDb
    .from("accounts")
    .select("role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  const isPlatformAdmin =
    Boolean(account) && account?.role === "platform_admin" && account?.is_active !== false;

  if (!isPlatformAdmin) {
    if (path.startsWith("/api/")) {
      return applySecurityHeaders(
        NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 })
      );
    }
    if (isLoginRoute) {
      return applySecurityHeaders(response);
    }
    const forbiddenUrl = new URL("/login?error=forbidden", request.url);
    return applySecurityHeaders(NextResponse.redirect(forbiddenUrl));
  }

  // Admin yang sudah login tidak perlu kembali ke /login
  if (isLoginRoute) {
    return applySecurityHeaders(NextResponse.redirect(new URL("/", request.url)));
  }

  return applySecurityHeaders(response);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|brand/|icons/).*)"],
};
