"use server";

import { createAdminClient } from "@/lib/supabase/server";
import { requirePlatformAdmin } from "@/lib/auth/admin-guard";
import { isValidUuid } from "@/lib/security/hardening";
import { revalidatePath } from "next/cache";

const ARCHIVED_EMAIL_DOMAIN = "@deleted.esportsumbar.invalid";

export interface AdminUserItem {
  id: string;
  accountId: string;
  email: string;
  displayName: string;
  ign: string;
  esportId: string;
  branch: string;
  region: string;
  role: string;
  status: string;
  createdAt: string;
  avatarUrl?: string;
  isStaging?: boolean;
  isActive?: boolean;
  isBanned?: boolean;
}

export async function getAdminUsersAction(): Promise<{
  success: boolean;
  users: AdminUserItem[];
  blockedUsers: AdminUserItem[];
  currentAdminId?: string;
  error?: string;
}> {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) {
      return { success: false, users: [], blockedUsers: [], error: auth.error };
    }

    const admin = createAdminClient();

    const [accountsRes, profilesRes, authUsersRes] = await Promise.all([
      admin
        .from("accounts")
        .select("id, email, role, created_at, is_active")
        .order("created_at", { ascending: false })
        .limit(400),
      admin
        .from("profiles")
        .select(
          "id, account_id, esport_id, display_name, ign, entity_type, verification_status, avatar_url, created_at, regions(name, code), games(name)"
        )
        .order("created_at", { ascending: false })
        .limit(450),
      admin.auth.admin
        .listUsers({ perPage: 200 })
        .then((res) => res, () => ({ data: { users: [] }, error: null })),
    ]);

    const bannedSet = new Set<string>();
    const authEmailMap = new Map<string, string>();
    for (const au of authUsersRes?.data?.users || []) {
      if (au.email) authEmailMap.set(au.id, au.email);
      if ((au as any).banned_until) {
        const untilMs = Date.parse(String((au as any).banned_until));
        if (!Number.isNaN(untilMs) && untilMs > Date.now()) {
          bannedSet.add(au.id);
        }
      }
    }

    const profilesByAccount = new Map<string, any>();
    (profilesRes.data || []).forEach((p: any) => {
      if (!profilesByAccount.has(p.account_id)) {
        profilesByAccount.set(p.account_id, p);
      }
    });

    const activeUsers: AdminUserItem[] = [];
    const blockedUsers: AdminUserItem[] = [];

    for (const acc of (accountsRes.data || []) as any[]) {
      const email = acc.email || authEmailMap.get(acc.id) || "-";
      // Sembunyikan arsip email dummy yang email aslinya sudah dibebaskan
      if (email.endsWith(ARCHIVED_EMAIL_DOMAIN)) continue;

      const p = profilesByAccount.get(acc.id);
      const isStaging =
        acc.role !== "platform_admin" &&
        (email.includes("staging") || email.startsWith("test+") || email.startsWith("test."));
      const isBanned = bannedSet.has(acc.id);
      const isActive = acc.is_active !== false;

      const item: AdminUserItem = {
        id: acc.id,
        accountId: acc.id,
        email,
        displayName: p?.display_name || email.split("@")[0] || "Akun Terdaftar",
        ign: p?.ign || "-",
        esportId: p?.esport_id || "-",
        branch: p?.entity_type || "Belum Mengisi",
        region: (p as any)?.regions?.name || "-",
        role: acc.role || "user",
        status: isBanned || !isActive ? "suspended" : p?.verification_status || "unverified",
        createdAt: acc.created_at || new Date().toISOString(),
        avatarUrl: p?.avatar_url,
        isStaging,
        isActive,
        isBanned,
      };

      if (!isActive || isBanned) {
        blockedUsers.push(item);
      } else {
        activeUsers.push(item);
      }
    }

    return {
      success: true,
      users: activeUsers,
      blockedUsers,
      currentAdminId: auth.adminId,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal memuat pengguna";
    return { success: false, users: [], blockedUsers: [], error: errorMsg };
  }
}

export async function getAdminUserDetailAction(id: string) {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) {
      return { success: false, user: null, error: auth.error };
    }

    const admin = createAdminClient();
    const { data: account, error: accError } = await admin
      .from("accounts")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (accError || !account) {
      return { success: false, user: null, error: accError?.message || "Akun tidak ditemukan" };
    }

    const { data: profile } = await admin
      .from("profiles")
      .select("*, regions(name, code), games(name, short_name)")
      .eq("account_id", id)
      .maybeSingle();

    const mappedProfile = profile
      ? {
          id: profile.id,
          displayName: profile.display_name || account.email?.split("@")[0] || "Pengguna",
          entityType: profile.entity_type,
          ign: profile.ign || "-",
          esportId: profile.esport_id || "-",
          slug: profile.slug,
          verificationStatus: profile.verification_status,
          regionName: (profile as any)?.regions?.name || "-",
          gameName: (profile as any)?.games?.name || "-",
          avatarUrl: profile.avatar_url,
          bio: profile.bio,
        }
      : null;

    return {
      success: true,
      user: {
        id: account.id,
        email: account.email || "-",
        role: account.role || "user",
        status: (account as any).is_active !== false ? "active" : "inactive",
        createdAt: account.created_at,
        displayName: mappedProfile?.displayName || account.email?.split("@")[0] || "Pengguna",
        ign: mappedProfile?.ign || "-",
        branch: mappedProfile?.entityType || "-",
        region: mappedProfile?.regionName || "-",
        statusBadge: mappedProfile?.verificationStatus || "unverified",
        esportId: mappedProfile?.esportId || "-",
        avatarUrl: mappedProfile?.avatarUrl,
        bio: mappedProfile?.bio,
        profile: mappedProfile,
      },
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal memuat rincian akun";
    return { success: false, user: null, error: errorMsg };
  }
}

/**
 * Menghapus akun dari Supabase secara bersih TANPA PERNAH memblokir email asli pemain.
 * - Jalur utama: hapus seluruh relasi, profil, storage, public.accounts, dan auth.users.
 * - Jalur cadangan aman (bila trigger database lama menolak DELETE accounts):
 *   segera bebaskan email asli pemain dengan memindahkan baris nonaktif ke alamat arsip dummy
 *   sehingga email pemain 100% bebas dan tidak pernah terblokir untuk daftar ulang.
 */
export async function deleteAdminUserAction(accountId: string): Promise<{
  success: boolean;
  message: string;
  emailReleased?: boolean;
  hardDeleted?: boolean;
  error?: string;
}> {
  try {
    const auth = await requirePlatformAdmin({ fresh: true });
    if (!auth.ok) {
      return { success: false, message: auth.error, error: "UNAUTHORIZED" };
    }

    if (!accountId || !isValidUuid(accountId)) {
      return { success: false, message: "ID akun tidak valid.", error: "INVALID_ID" };
    }

    if (accountId === auth.adminId) {
      return {
        success: false,
        message: "Administrator tidak dapat menghapus akun miliknya sendiri.",
        error: "SELF_DELETE_FORBIDDEN",
      };
    }

    const admin = createAdminClient();
    const rawAdmin = admin as any;

    // 1. Ambil data akun target
    const { data: account, error: accErr } = await admin
      .from("accounts")
      .select("id, email, role")
      .eq("id", accountId)
      .maybeSingle();

    if (accErr || !account) {
      return {
        success: false,
        message: "Akun tidak ditemukan di database Supabase.",
        error: accErr?.message,
      };
    }

    // Proteksi akun Super Admin / platform_admin
    if (account.role === "platform_admin") {
      return {
        success: false,
        message: "Akun Administrator Platform dilindungi dan tidak dapat dihapus langsung.",
        error: "PROTECTED_PLATFORM_ADMIN",
      };
    }

    const originalEmail = account.email || "";

    // 2. Putuskan seluruh relasi foreign key opsional lintas modul V2/V3/V4/V6/V10
    await Promise.allSettled([
      rawAdmin.from("site_settings").update({ updated_by: null }).eq("updated_by", accountId),
      rawAdmin.from("content_blocks").update({ updated_by: null }).eq("updated_by", accountId),
      rawAdmin.from("content_revisions").update({ created_by: null }).eq("created_by", accountId),
      rawAdmin.from("banners").update({ created_by: null }).eq("created_by", accountId),
      rawAdmin.from("sponsor_logos").update({ created_by: null }).eq("created_by", accountId),
      rawAdmin.from("legal_pages").update({ updated_by: null }).eq("updated_by", accountId),
      rawAdmin.from("media_assets").update({ created_by: null }).eq("created_by", accountId),
      rawAdmin.from("articles").update({ author_id: null }).eq("author_id", accountId),
      rawAdmin.from("user_reports").update({ reporter_id: null }).eq("reporter_id", accountId),
      rawAdmin.from("reports").update({ reporter_account_id: null }).eq("reporter_account_id", accountId),
      rawAdmin.from("reports").update({ resolved_by: null }).eq("resolved_by", accountId),
      rawAdmin
        .from("verification_requests")
        .update({ current_reviewer_id: null })
        .eq("current_reviewer_id", accountId),
      rawAdmin
        .from("verification_requests")
        .update({ reviewer_id: null })
        .eq("reviewer_id", accountId),
      rawAdmin.from("achievements").update({ validated_by: null }).eq("validated_by", accountId),
      rawAdmin.from("entity_relations").update({ approved_by: null }).eq("approved_by", accountId),
      rawAdmin.from("memberships").update({ approved_by: null }).eq("approved_by", accountId),
      rawAdmin.from("profile_managers").update({ granted_by: null }).eq("granted_by", accountId),
      rawAdmin
        .from("tournaments")
        .update({ created_by_account_id: null })
        .eq("created_by_account_id", accountId),
      rawAdmin
        .from("tournaments")
        .update({ approved_by_admin_id: null })
        .eq("approved_by_admin_id", accountId),
      rawAdmin
        .from("tournament_registrations")
        .update({ registered_by_account_id: null })
        .eq("registered_by_account_id", accountId),
      rawAdmin
        .from("profiles")
        .update({ approved_by_admin_id: null })
        .eq("approved_by_admin_id", accountId),
      rawAdmin
        .from("profiles")
        .update({ special_card_granted_by: null })
        .eq("special_card_granted_by", accountId),
    ]);

    // 3. Bersihkan profil & data turunan milik akun ini
    const { data: profiles } = await admin
      .from("profiles")
      .select("id")
      .eq("account_id", accountId);

    if (profiles && profiles.length > 0) {
      const profileIds = profiles.map((p) => p.id);

      await Promise.allSettled([
        rawAdmin.from("verification_requests").delete().in("profile_id", profileIds),
        rawAdmin.from("achievements").delete().in("profile_id", profileIds),
        rawAdmin.from("profile_ratings").delete().in("profile_id", profileIds),
        rawAdmin.from("rating_history").delete().in("profile_id", profileIds),
        rawAdmin.from("profile_managers").delete().in("profile_id", profileIds),
        rawAdmin.from("tournament_registrations").delete().in("participant_profile_id", profileIds),
        rawAdmin.from("venue_bookings").delete().in("venue_profile_id", profileIds),
        rawAdmin.from("venue_zones").delete().in("venue_profile_id", profileIds),
        rawAdmin.from("reports").delete().in("target_profile_id", profileIds),
      ]);

      for (const pid of profileIds) {
        await Promise.allSettled([
          admin.from("entity_relations").delete().eq("source_profile_id", pid),
          admin.from("entity_relations").delete().eq("target_profile_id", pid),
          admin.from("memberships").delete().eq("member_profile_id", pid),
          admin.from("memberships").delete().eq("org_profile_id", pid),
        ]);
      }

      await admin.from("profiles").delete().eq("account_id", accountId);
    }

    // 4. Hapus baris milik akun pada tabel langsung (bookings, managers, notifikasi, consent, token)
    await Promise.allSettled([
      rawAdmin.from("profile_managers").delete().eq("account_id", accountId),
      rawAdmin.from("venue_bookings").delete().eq("customer_account_id", accountId),
      rawAdmin.from("notifications_queue").delete().eq("account_id", accountId),
      rawAdmin.from("guardian_consents").delete().eq("account_id", accountId),
      rawAdmin.from("device_tokens").delete().eq("account_id", accountId),
    ]);

    // 5. Hapus berkas avatar di Storage bucket jika ada
    try {
      const { data: avatarFiles } = await admin.storage.from("avatars").list(accountId);
      if (avatarFiles && avatarFiles.length > 0) {
        const filePaths = avatarFiles.map((f) => `${accountId}/${f.name}`);
        await admin.storage.from("avatars").remove(filePaths);
      }
    } catch {
      // Non-blocking
    }

    // 6. Hapus permanen dari public.accounts & auth.users; bila trigger audit lama menahan DELETE,
    // bebaskan email asli pemain dengan memindahkan arsip ke alamat @deleted.esportsumbar.invalid
    let dbHardDeleted = false;
    let emailReleased = false;

    const { error: delAccErr } = await admin.from("accounts").delete().eq("id", accountId);
    if (!delAccErr) {
      dbHardDeleted = true;
      const { error: authDelErr } = await admin.auth.admin.deleteUser(accountId);
      if (!authDelErr) {
        emailReleased = true;
      } else {
        // Bila auth.users gagal dihapus, tetap bebaskan email aslinya agar tidak pernah terblokir!
        const archivedEmail = `archived+${accountId.slice(0, 8)}-${Date.now().toString(36)}${ARCHIVED_EMAIL_DOMAIN}`;
        const { error: releaseAuthErr } = await admin.auth.admin.updateUserById(accountId, {
          email: archivedEmail,
          email_confirm: true,
          ban_duration: "876000h",
          user_metadata: { deactivated: true, archived: true, email_released_at: new Date().toISOString() },
        });
        emailReleased = !releaseAuthErr;
      }
    } else {
      // Fallback aman tanpa memblokir email pemain: pindahkan baris arsip ke email dummy
      const archivedEmail = `archived+${accountId.slice(0, 8)}-${Date.now().toString(36)}${ARCHIVED_EMAIL_DOMAIN}`;

      const { error: authReleaseErr } = await admin.auth.admin.updateUserById(accountId, {
        email: archivedEmail,
        email_confirm: true,
        ban_duration: "876000h",
        user_metadata: {
          deactivated: true,
          archived: true,
          email_released_at: new Date().toISOString(),
        },
      });

      const { error: accReleaseErr } = await admin
        .from("accounts")
        .update({ email: archivedEmail, is_active: false, role: "user" } as any)
        .eq("id", accountId);

      emailReleased = !authReleaseErr && !accReleaseErr;
    }

    // 7. Catat ke audit log
    try {
      await admin.from("audit_logs").insert({
        actor_account_id: auth.adminId,
        actor_role: "platform_admin",
        action: "user_deleted",
        target_type: "account",
        target_id: accountId,
        reason: `Akun ${originalEmail} dihapus oleh Administrator (email dibebaskan)`,
        metadata_jsonb: {
          deleted_email: originalEmail,
          deleted_role: account.role,
          hard_deleted: dbHardDeleted,
          email_released: emailReleased,
        },
      } as any);
    } catch (auditErr) {
      console.warn("Audit log notice:", auditErr);
    }

    try {
      revalidatePath("/users");
      revalidatePath("/");
    } catch {
      // Non-blocking di luar Next.js request context
    }

    return {
      success: true,
      hardDeleted: dbHardDeleted,
      emailReleased,
      message: emailReleased
        ? `Akun ${originalEmail} berhasil dihapus dan email tersebut tetap bebas (tidak terblokir) untuk pendaftaran ulang.`
        : `Akun ${originalEmail} dinonaktifkan, tetapi pelepasan email perlu diperiksa ulang.`,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal menghapus akun dari Supabase";
    return { success: false, message: errorMsg, error: errorMsg };
  }
}

/**
 * Membuka blokiran akun atau membebaskan email yang sempat terkunci oleh penghapusan lama.
 * - mode = "restore": buka ban Supabase Auth & aktifkan kembali akun agar bisa login dengan sandi lama.
 * - mode = "release_email": bebaskan email asli ke ruang registrasi baru (arsipkan baris lama ke alamat dummy).
 */
export async function unblockAdminUserAction(
  accountId: string,
  mode: "restore" | "release_email" = "release_email"
): Promise<{ success: boolean; message: string; error?: string }> {
  try {
    const auth = await requirePlatformAdmin({ fresh: true });
    if (!auth.ok) {
      return { success: false, message: auth.error, error: "UNAUTHORIZED" };
    }
    if (!isValidUuid(accountId)) {
      return { success: false, message: "ID akun tidak valid.", error: "INVALID_ID" };
    }

    const admin = createAdminClient();
    const { data: acc } = await admin
      .from("accounts")
      .select("id, email, role")
      .eq("id", accountId)
      .maybeSingle();

    const originalEmail = acc?.email || accountId;

    if (mode === "restore") {
      const { error: authErr } = await admin.auth.admin.updateUserById(accountId, {
        ban_duration: "none",
        email_confirm: true,
        user_metadata: { deactivated: false, archived: false },
      });
      if (authErr) {
        return { success: false, message: `Gagal membuka ban Auth: ${authErr.message}`, error: authErr.message };
      }

      const { error: accErr } = await admin
        .from("accounts")
        .update({ is_active: true } as any)
        .eq("id", accountId);
      if (accErr) {
        return { success: false, message: `Gagal mengaktifkan akun: ${accErr.message}`, error: accErr.message };
      }

      try {
        await admin.from("audit_logs").insert({
          actor_account_id: auth.adminId,
          actor_role: "platform_admin",
          action: "user_unblocked_restored",
          target_type: "account",
          target_id: accountId,
          reason: `Blokiran akun ${originalEmail} dibuka dan dipulihkan oleh Admin`,
        } as any);
      } catch {
        // Non-blocking
      }

      revalidatePath("/users");
      return {
        success: true,
        message: `Akun ${originalEmail} berhasil dibuka blokirannya dan diaktifkan kembali.`,
      };
    }

    // mode === "release_email"
    const archivedEmail = `archived+${accountId.slice(0, 8)}-${Date.now().toString(36)}${ARCHIVED_EMAIL_DOMAIN}`;
    const { error: authErr } = await admin.auth.admin.updateUserById(accountId, {
      email: archivedEmail,
      email_confirm: true,
      ban_duration: "876000h",
      user_metadata: {
        deactivated: true,
        archived: true,
        email_released_at: new Date().toISOString(),
      },
    });
    if (authErr) {
      return { success: false, message: `Gagal membebaskan email di Auth: ${authErr.message}`, error: authErr.message };
    }

    await admin
      .from("accounts")
      .update({ email: archivedEmail, is_active: false } as any)
      .eq("id", accountId);

    try {
      await admin.from("audit_logs").insert({
        actor_account_id: auth.adminId,
        actor_role: "platform_admin",
        action: "user_email_released",
        target_type: "account",
        target_id: accountId,
        reason: `Email ${originalEmail} dibebaskan dari status blokir oleh Admin`,
      } as any);
    } catch {
      // Non-blocking
    }

    revalidatePath("/users");
    return {
      success: true,
      message: `Email ${originalEmail} berhasil dibebaskan dan sekarang bisa digunakan untuk mendaftar ulang.`,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal membuka blokiran akun.";
    return { success: false, message: msg, error: msg };
  }
}

/**
 * Membersihkan seluruh akun pengujian / staging otomatis sekaligus.
 */
export async function purgeStagingAccountsAction(): Promise<{
  success: boolean;
  count: number;
  message: string;
  error?: string;
}> {
  try {
    const auth = await requirePlatformAdmin({ fresh: true });
    if (!auth.ok) {
      return { success: false, count: 0, message: auth.error, error: "UNAUTHORIZED" };
    }

    const admin = createAdminClient();

    const { data: accounts, error: fetchErr } = await admin
      .from("accounts")
      .select("id, email, role, is_active")
      .neq("is_active", false)
      .neq("role", "platform_admin")
      .or("email.ilike.%staging%,email.ilike.test+@%,email.ilike.test.%@%");

    if (fetchErr) {
      throw new Error(fetchErr.message);
    }

    const stagingAccounts = (accounts || []).filter(
      (a) =>
        a.role !== "platform_admin" &&
        !a.email.endsWith("@esportsumbar.id") &&
        !a.email.endsWith(ARCHIVED_EMAIL_DOMAIN) &&
        (a.email.includes("staging") || a.email.startsWith("test+") || a.email.startsWith("test."))
    );

    let deletedCount = 0;
    for (const acc of stagingAccounts) {
      const res = await deleteAdminUserAction(acc.id);
      if (res.success) {
        deletedCount++;
      }
    }

    try {
      revalidatePath("/users");
      revalidatePath("/");
    } catch {
      // Non-blocking
    }

    return {
      success: true,
      count: deletedCount,
      message: `Berhasil menghapus ${deletedCount} akun fiktif/staging dari Supabase tanpa memblokir email.`,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal membersihkan akun staging";
    return { success: false, count: 0, message: errorMsg, error: errorMsg };
  }
}
