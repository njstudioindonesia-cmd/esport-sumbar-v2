import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";

const ADMIN_VERIFY_COOKIE = "esb_adm_v";
const ADMIN_VERIFY_TTL_SECONDS = 60;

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

function hasSupabaseAuthCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token") && c.value.length > 10);
}

async function signVerifyToken(payload: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  const sigBytes = new Uint8Array(sigBuf);
  let hex = "";
  for (let i = 0; i < sigBytes.length; i++) {
    hex += sigBytes[i].toString(16).padStart(2, "0");
  }
  return `${payload}.${hex}`;
}

async function verifyAdminCookie(
  cookieVal: string | undefined,
  secret: string
): Promise<{ valid: boolean; userId?: string }> {
  if (!cookieVal || !secret) return { valid: false };
  const lastDot = cookieVal.lastIndexOf(".");
  if (lastDot <= 0) return { valid: false };
  const payload = cookieVal.slice(0, lastDot);
  const sig = cookieVal.slice(lastDot + 1);
  if (!/^[0-9a-f]{64}$/i.test(sig)) return { valid: false };

  const expected = await signVerifyToken(payload, secret);
  const expectedSig = expected.slice(expected.lastIndexOf(".") + 1);

  // Constant-time string comparison
  if (sig.length !== expectedSig.length) return { valid: false };
  let diff = 0;
  for (let i = 0; i < sig.length; i++) {
    diff |= sig.charCodeAt(i) ^ expectedSig.charCodeAt(i);
  }
  if (diff !== 0) return { valid: false };

  const [userId, expStr] = payload.split("|");
  const exp = Number(expStr);
  if (!userId || !Number.isFinite(exp) || Date.now() > exp) {
    return { valid: false };
  }

  return { valid: true, userId };
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  if (path.startsWith("/api/healthz")) {
    return applySecurityHeaders(NextResponse.next());
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const isLoginRoute = path === "/login" || path.startsWith("/login/");

  if (!supabaseUrl || !supabaseAnonKey) {
    if (isLoginRoute) {
      return applySecurityHeaders(NextResponse.next());
    }
    return applySecurityHeaders(NextResponse.redirect(new URL("/login", request.url)));
  }

  // Fast-path 1: Server Action POST requests run full requirePlatformAdmin() inside each action.
  // Avoid duplicating 2 Supabase round-trips in middleware before the action even starts.
  const isServerAction =
    request.method === "POST" && Boolean(request.headers.get("next-action"));
  if (isServerAction) {
    return applySecurityHeaders(NextResponse.next());
  }

  // Fast-path 2: Unauthenticated guests without any Supabase session cookie can be redirected in <1ms.
  const hasSessionCookie = hasSupabaseAuthCookie(request);
  if (!hasSessionCookie) {
    if (isLoginRoute) {
      return applySecurityHeaders(NextResponse.next());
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
    const redirectRes = NextResponse.redirect(loginUrl);
    redirectRes.cookies.delete(ADMIN_VERIFY_COOKIE);
    return applySecurityHeaders(redirectRes);
  }

  // Fast-path 3: Short-lived (60s) HMAC-SHA256 verified admin cookie avoids 2x Supabase round-trips
  // on every sidebar tab click while keeping security strict (mutations always re-verify live DB).
  const hmacSecret = serviceKey || "";
  if (hmacSecret && !isLoginRoute) {
    const verified = await verifyAdminCookie(
      request.cookies.get(ADMIN_VERIFY_COOKIE)?.value,
      hmacSecret
    );
    if (verified.valid) {
      return applySecurityHeaders(NextResponse.next());
    }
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

  if (!user) {
    if (isLoginRoute) {
      response.cookies.delete(ADMIN_VERIFY_COOKIE);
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
    const redirectRes = NextResponse.redirect(loginUrl);
    redirectRes.cookies.delete(ADMIN_VERIFY_COOKIE);
    return applySecurityHeaders(redirectRes);
  }

  // Verifikasi peran platform_admin dari tabel accounts
  const adminDb = createSupabaseClient(supabaseUrl, serviceKey || supabaseAnonKey, {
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
      response.cookies.delete(ADMIN_VERIFY_COOKIE);
      return applySecurityHeaders(response);
    }
    const forbiddenUrl = new URL("/login?error=forbidden", request.url);
    const forbiddenRes = NextResponse.redirect(forbiddenUrl);
    forbiddenRes.cookies.delete(ADMIN_VERIFY_COOKIE);
    return applySecurityHeaders(forbiddenRes);
  }

  // Issue 60-second signed verification cookie for instant subsequent tab navigation
  const targetResponse = isLoginRoute
    ? NextResponse.redirect(new URL("/", request.url))
    : response;

  if (hmacSecret) {
    const exp = Date.now() + ADMIN_VERIFY_TTL_SECONDS * 1000;
    const token = await signVerifyToken(`${user.id}|${exp}`, hmacSecret);
    targetResponse.cookies.set(ADMIN_VERIFY_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ADMIN_VERIFY_TTL_SECONDS,
    });
  }

  return applySecurityHeaders(targetResponse);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|brand/|icons/).*)"],
};
