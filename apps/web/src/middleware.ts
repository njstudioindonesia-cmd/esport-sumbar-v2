import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { applyCorsHeaders, handleCorsPreflight } from "@/lib/security/cors";

const PROTECTED_USER_ROUTES = ["/dashboard", "/me", "/onboarding"];

function hasSupabaseAuthCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token") && c.value.length > 10);
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const requestId = request.headers.get("x-request-id") || `req-${crypto.randomUUID()}`;

  // 0. Penanganan Mode Pemeliharaan Sistem (Maintenance Mode - Keputusan P14)
  if (
    process.env.MAINTENANCE_MODE === "true" &&
    !path.startsWith("/maintenance") &&
    !path.startsWith("/admin") &&
    !path.startsWith("/api/healthz") &&
    !path.startsWith("/api/admin") &&
    !path.startsWith("/_next") &&
    !path.startsWith("/brand") &&
    !path.startsWith("/icons") &&
    !path.includes(".")
  ) {
    const maintenanceUrl = new URL("/maintenance", request.url);
    return NextResponse.redirect(maintenanceUrl);
  }

  // 0B. Penanganan Pembatasan Pendaftaran (Registration Toggle - Keputusan W9/P11)
  if (
    process.env.NEXT_PUBLIC_ENABLE_REGISTRATION === "false" &&
    path === "/register"
  ) {
    const closedUrl = new URL("/maintenance?reason=registration_paused", request.url);
    return NextResponse.redirect(closedUrl);
  }

  // 1. Pengalihan Rute Panel Admin UI (/admin/*) ke Deploy Terpisah (< 1ms, 0 Supabase calls!)
  if (path.startsWith("/admin")) {
    const adminBaseUrl =
      process.env.NEXT_PUBLIC_ADMIN_URL ||
      (request.nextUrl.hostname === "localhost"
        ? "http://localhost:3001"
        : request.nextUrl.hostname.includes("staging")
        ? "https://admin-staging.esportsumbar.com"
        : "https://urangdalamesportsumbar.vercel.app");

    const rawSubPath = path.replace(/^\/admin/, "") || "/";
    const safeSubPath =
      rawSubPath.startsWith("/") && !rawSubPath.startsWith("//") && !rawSubPath.includes("\\")
        ? rawSubPath
        : "/";
    const baseAdminOrigin = new URL(adminBaseUrl).origin;
    const targetUrl = new URL(safeSubPath, baseAdminOrigin);
    if (targetUrl.origin !== baseAdminOrigin) {
      return NextResponse.redirect(baseAdminOrigin, 301);
    }
    request.nextUrl.searchParams.forEach((val, key) => {
      targetUrl.searchParams.set(key, val);
    });

    return NextResponse.redirect(targetUrl, 301);
  }

  // 2. Penanganan Khusus Permintaan Preflight CORS untuk API (/api/*)
  if (path.startsWith("/api") && request.method === "OPTIONS") {
    return handleCorsPreflight(request);
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-request-id", requestId);

  let response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  // Proteksi Non-Produksi: Cegah pengindeksan mesin pencari pada domain Staging / Preview
  const host = request.headers.get("host") || "";
  const isNonProduction =
    process.env.NEXT_PUBLIC_APP_ENV === "staging" ||
    process.env.VERCEL_ENV === "preview" ||
    host.includes("staging") ||
    (host.includes("vercel.app") && !host.includes("esport-sumbar-v2.vercel.app"));

  const applySecurityHeaders = (res: NextResponse) => {
    res.headers.set("x-request-id", requestId);
    res.headers.set("X-Content-Type-Options", "nosniff");
    res.headers.set("X-Frame-Options", "DENY");
    res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    res.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains; preload"
    );
    if (isNonProduction) {
      res.headers.set("X-Robots-Tag", "noindex, nofollow");
    }
    return res;
  };

  applySecurityHeaders(response);

  // Jika permintaan menuju endpoint API (/api/*), terapkan header CORS ketat
  if (path.startsWith("/api")) {
    response = applyCorsHeaders(response, request);
    return response;
  }

  // 3. ULTRA-PERFORMANCE FAST-PATH:
  // Public routes (/, /explore, /tournaments, /leaderboard, /news, /player/*, /team/*, etc.)
  // NEVER call supabase.auth.getUser() in middleware! Eliminates 250-500ms RTT on every public load.
  const isProtected = PROTECTED_USER_ROUTES.some(
    (route) => path === route || path.startsWith(`${route}/`)
  );
  if (!isProtected) {
    return response;
  }

  // Server Action POST requests verify auth inside the action itself; avoid duplicate middleware RTT
  const isServerAction =
    request.method === "POST" && Boolean(request.headers.get("next-action"));
  if (isServerAction) {
    return response;
  }

  // Fast-path redirect when no Supabase session cookie is present (< 1ms, 0 network calls)
  if (!hasSupabaseAuthCookie(request)) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirectTo", path);
    return applySecurityHeaders(NextResponse.redirect(loginUrl));
  }

  // 4. Autentikasi Supabase hanya untuk Halaman UI Terproteksi dengan cookie aktif
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder-esport-sumbar.supabase.co";
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";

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
          response.cookies.set(name, value, options)
        );
        applySecurityHeaders(response);
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirectTo", path);
    return applySecurityHeaders(NextResponse.redirect(loginUrl));
  }

  return applySecurityHeaders(response);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|brand/|icons/).*)"],
};
