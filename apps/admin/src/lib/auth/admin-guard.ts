import { cache } from "react";
import { cookies } from "next/headers";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import {
  ADMIN_VERIFY_COOKIE,
  verifyAdminCookieToken,
} from "@/lib/auth/edge-token";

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

interface CachedAccountRole {
  email: string;
  role: string;
  isActive: boolean;
  expiresAt: number;
}

const ROLE_CACHE_TTL_MS = 20_000;
const roleCache = new Map<string, CachedAccountRole>();

async function resolveAdminAccount(userId: string, forceFresh: boolean) {
  const now = Date.now();
  if (!forceFresh) {
    const cached = roleCache.get(userId);
    if (cached && cached.expiresAt > now) {
      return {
        id: userId,
        email: cached.email,
        role: cached.role,
        is_active: cached.isActive,
      };
    }
  }

  const adminDb = createAdminClient();
  const { data: account, error: accErr } = await adminDb
    .from("accounts")
    .select("id, email, role, is_active")
    .eq("id", userId)
    .maybeSingle();

  if (accErr || !account) {
    roleCache.delete(userId);
    return null;
  }

  roleCache.set(userId, {
    email: account.email || "",
    role: account.role || "user",
    isActive: account.is_active !== false,
    expiresAt: now + ROLE_CACHE_TTL_MS,
  });

  if (roleCache.size > 100) {
    for (const [k, v] of roleCache.entries()) {
      if (v.expiresAt <= now) roleCache.delete(k);
    }
  }

  return account;
}

const getSessionUserCached = cache(async () => {
  const supabase = await createClient();
  return supabase.auth.getUser();
});

/**
 * Memverifikasi sesi pengguna aktif dan memastikan akun berstatus `platform_admin` aktif.
 * Fast-path (< 0.2ms, 0 HTTP roundtrip): untuk operasi BACA (`!options?.fresh`), verifikasi
 * cookie `HttpOnly` HMAC-SHA256 berumur 60 detik (`esb_adm_v`) yang diterbitkan middleware/login.
 * Semua mutasi sensitif wajib menyertakan `{ fresh: true }` agar memverifikasi langsung ke Auth & DB.
 */
export async function requirePlatformAdmin(options?: {
  fresh?: boolean;
}): Promise<AdminAuthResult> {
  try {
    const forceFresh = Boolean(options?.fresh);

    // Ultra-fast cryptographic local verification for read-only Server Actions (eliminates 250-500ms Auth RTT)
    if (!forceFresh) {
      const hmacSecret = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
      if (hmacSecret) {
        try {
          const cookieStore = await cookies();
          const tokenVal = cookieStore.get(ADMIN_VERIFY_COOKIE)?.value;
          const verified = await verifyAdminCookieToken(tokenVal, hmacSecret);
          if (verified.valid && verified.userId) {
            return {
              ok: true,
              adminId: verified.userId,
              email: verified.email || "",
              role: "platform_admin",
            };
          }
        } catch {
          // Fall through cleanly to live Supabase session verification
        }
      }
    }

    const {
      data: { user },
      error: authErr,
    } = forceFresh
      ? await (await createClient()).auth.getUser()
      : await getSessionUserCached();

    if (authErr || !user) {
      return {
        ok: false,
        error: "Akses ditolak: Silakan masuk dengan akun Administrator Platform terlebih dahulu.",
        status: 401,
      };
    }

    const account = await resolveAdminAccount(user.id, forceFresh);

    if (!account) {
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
    const message =
      err instanceof Error ? err.message : "Gagal memverifikasi otoritas administrator.";
    return {
      ok: false,
      error: message,
      status: 401,
    };
  }
}

export function invalidateAdminRoleCache(userId?: string) {
  if (userId) {
    roleCache.delete(userId);
  } else {
    roleCache.clear();
  }
}
