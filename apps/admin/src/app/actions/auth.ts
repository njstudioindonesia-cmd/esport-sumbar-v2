"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { invalidateAdminRoleCache } from "@/lib/auth/admin-guard";
import {
  ADMIN_VERIFY_COOKIE,
  ADMIN_VERIFY_TTL_SECONDS,
  signAdminCookieToken,
} from "@/lib/auth/edge-token";
import { checkAdminRateLimit } from "@/lib/security/hardening";

export interface AdminLoginResult {
  success: boolean;
  error?: string;
}

const MAX_ADMIN_LOGIN_ATTEMPTS = 8;
const ADMIN_LOGIN_WINDOW_MS = 10 * 60 * 1000;

export async function adminSignInAction(
  email: string,
  password: string
): Promise<AdminLoginResult> {
  const cleanEmail = (email || "").trim().toLowerCase();
  if (!cleanEmail || !password) {
    return { success: false, error: "Email dan kata sandi wajib diisi." };
  }

  if (
    !checkAdminRateLimit(
      `admin-login:${cleanEmail}`,
      MAX_ADMIN_LOGIN_ATTEMPTS,
      ADMIN_LOGIN_WINDOW_MS
    )
  ) {
    return {
      success: false,
      error: "Terlalu banyak percobaan masuk. Coba lagi dalam 10 menit.",
    };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error || !data.user) {
      return {
        success: false,
        error: "Email atau kata sandi tidak cocok.",
      };
    }

    // Pastikan akun benar-benar memiliki peran platform_admin aktif
    const adminDb = createAdminClient();
    const { data: account } = await adminDb
      .from("accounts")
      .select("id, role, is_active")
      .eq("id", data.user.id)
      .maybeSingle();

    if (!account || account.role !== "platform_admin" || account.is_active === false) {
      await supabase.auth.signOut();
      return {
        success: false,
        error: "Akun ini tidak terdaftar sebagai Administrator Platform ESPORT SUMBAR.",
      };
    }

    // Issue 60s HMAC cookie immediately upon login so first dashboard navigation has 0 extra Auth roundtrips
    const hmacSecret = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
    if (hmacSecret) {
      try {
        const token = await signAdminCookieToken(
          data.user.id,
          data.user.email || cleanEmail,
          hmacSecret,
          ADMIN_VERIFY_TTL_SECONDS
        );
        const cookieStore = await cookies();
        cookieStore.set(ADMIN_VERIFY_COOKIE, token, {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: ADMIN_VERIFY_TTL_SECONDS,
        });
      } catch {
        // Non-blocking
      }
    }

    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memproses autentikasi pengurus.";
    return { success: false, error: msg };
  }
}

export async function adminSignOutAction(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
  if (user?.id) {
    invalidateAdminRoleCache(user.id);
  }
  await supabase.auth.signOut();
  try {
    const cookieStore = await cookies();
    cookieStore.delete("esb_adm_v");
  } catch {
    // Non-blocking
  }
  redirect("/login");
}
