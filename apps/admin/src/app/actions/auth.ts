"use server";

import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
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

    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memproses autentikasi pengurus.";
    return { success: false, error: msg };
  }
}

export async function adminSignOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
