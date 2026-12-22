import { createClient, createAdminClient } from "@/lib/supabase/server";

export type AdminAuthResult =
  | {
      ok: true;
      adminId: string;
      email: string;
      role: "platform_admin";
    }
  | {
      ok: false;
      error: string;
      status: 401 | 403;
    };

/**
 * Memverifikasi sesi pengguna aktif dan memastikan akun berstatus `platform_admin` aktif.
 * Wajib dipanggil pada setiap Server Action dan API Route sensitif di apps/admin.
 */
export async function requirePlatformAdmin(): Promise<AdminAuthResult> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return {
        ok: false,
        error: "Akses ditolak: Silakan masuk dengan akun Administrator Platform terlebih dahulu.",
        status: 401,
      };
    }

    const adminDb = createAdminClient();
    const { data: account, error: accErr } = await adminDb
      .from("accounts")
      .select("id, email, role, is_active")
      .eq("id", user.id)
      .maybeSingle();

    if (accErr || !account) {
      return {
        ok: false,
        error: "Akses ditolak: Data akun pengurus tidak ditemukan.",
        status: 403,
      };
    }

    if (account.role !== "platform_admin" || account.is_active === false) {
      return {
        ok: false,
        error: "Akses ditolak: Akun ini tidak memiliki wewenang Administrator Platform aktif.",
        status: 403,
      };
    }

    return {
      ok: true,
      adminId: account.id,
      email: account.email || user.email || "",
      role: "platform_admin",
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Gagal memverifikasi otoritas administrator.";
    return {
      ok: false,
      error: message,
      status: 401,
    };
  }
}
