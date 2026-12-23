"use server";

import { createAdminClient } from "@/lib/supabase/server";
import { requirePlatformAdmin } from "@/lib/auth/admin-guard";
import { checkAdminRateLimit, isValidUuid } from "@/lib/security/hardening";
import {
  formatIsoToJakartaDisplay,
  getSpecialCardMeta,
  isValidSpecialCardType,
  triggerTagRevalidation,
} from "@esport-sumbar/domain";
import { revalidatePath } from "next/cache";

const ARCHIVED_EMAIL_DOMAIN = "@deleted.esportsumbar.invalid";

export type BanDurationPreset = "24h" | "7d" | "30d" | "permanent";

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
  specialCardType?: string | null;
  specialCardLabel?: string | null;
  createdAt: string;
  avatarUrl?: string;
  isStaging?: boolean;
  isActive?: boolean;
  isBanned?: boolean;
  bannedReason?: string | null;
  bannedUntil?: string | null;
  bannedAt?: string | null;
}

export interface AdminUsersQueryInput {
  viewMode?: "active" | "blocked";
  search?: string;
  branch?: string;
  page?: number;
  pageSize?: number;
}

export async function getAdminUsersAction(input?: AdminUsersQueryInput): Promise<{
  success: boolean;
  users: AdminUserItem[];
  totalActive: number;
  totalBlocked: number;
  totalFiltered: number;
  page: number;
  totalPages: number;
  stagingCount: number;
  currentAdminId?: string;
  error?: string;
}> {
  const page = Math.max(1, Number(input?.page || 1));
  const pageSize = Math.min(100, Math.max(10, Number(input?.pageSize || 25)));
  const viewMode = input?.viewMode === "blocked" ? "blocked" : "active";
  const searchClean = (input?.search || "").trim().replace(/[,%()]/g, "");
  const branchFilter = input?.branch && input.branch !== "all" ? input.branch : null;

  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) {
      return {
        success: false,
        users: [],
        totalActive: 0,
        totalBlocked: 0,
        totalFiltered: 0,
        page,
        totalPages: 1,
        stagingCount: 0,
        error: auth.error,
      };
    }

    const admin = createAdminClient();
    const rawAdmin = admin as any;

    // 1. Exact O(1) counts for tabs & staging banner (scales cleanly to 1,000,000+ rows)
    const [activeCountRes, blockedCountRes, stagingCountRes] = await Promise.all([
      admin
        .from("accounts")
        .select("id", { count: "exact", head: true })
        .neq("is_active", false)
        .not("email", "ilike", `%${ARCHIVED_EMAIL_DOMAIN}`),
      admin
        .from("accounts")
        .select("id", { count: "exact", head: true })
        .eq("is_active", false)
        .not("email", "ilike", `%${ARCHIVED_EMAIL_DOMAIN}`),
      admin
        .from("accounts")
        .select("id", { count: "exact", head: true })
        .neq("is_active", false)
        .neq("role", "platform_admin")
        .not("email", "ilike", `%${ARCHIVED_EMAIL_DOMAIN}`)
        .or("email.ilike.%staging%,email.ilike.test+@%,email.ilike.test.%@%"),
    ]);

    const totalActive = activeCountRes.count ?? 0;
    const totalBlocked = blockedCountRes.count ?? 0;
    const stagingCount = stagingCountRes.count ?? 0;

    // 2. If filtering by branch OR searching profile fields (display_name / ign / esport_id),
    // resolve matching account IDs from profiles first
    let matchingAccountIds: string[] | null = null;
    if (branchFilter || searchClean) {
      let profSearchQuery = rawAdmin.from("profiles").select("account_id");
      if (branchFilter) {
        profSearchQuery = profSearchQuery.eq("entity_type", branchFilter);
      }
      if (searchClean) {
        profSearchQuery = profSearchQuery.or(
          `display_name.ilike.%${searchClean}%,ign.ilike.%${searchClean}%,esport_id.ilike.%${searchClean}%`
        );
      }
      const { data: matchedProfs } = await profSearchQuery.limit(500);
      const profAccIds: string[] = Array.from(
        new Set<string>(
          ((matchedProfs || []) as Array<{ account_id?: string | null }>)
            .map((p) => p.account_id)
            .filter((id): id is string => typeof id === "string" && id.length > 0)
        )
      );

      if (branchFilter) {
        // Strict branch filter: must have a profile in that branch
        matchingAccountIds = profAccIds;
      } else if (searchClean) {
        // Search can match EITHER account email OR profile display_name/ign/esport_id
        const { data: emailMatches } = await admin
          .from("accounts")
          .select("id")
          .not("email", "ilike", `%${ARCHIVED_EMAIL_DOMAIN}`)
          .ilike("email", `%${searchClean}%`)
          .limit(500);
        const emailIds: string[] = ((emailMatches || []) as Array<{ id: string }>).map((a) => a.id);
        matchingAccountIds = Array.from(new Set<string>([...profAccIds, ...emailIds]));
      }
    }

    if (matchingAccountIds !== null && matchingAccountIds.length === 0) {
      return {
        success: true,
        users: [],
        totalActive,
        totalBlocked,
        totalFiltered: 0,
        page,
        totalPages: 1,
        stagingCount,
        currentAdminId: auth.adminId,
      };
    }

    // 3. Paginated accounts query (graceful fallback if V11 banned_* columns not migrated yet)
    const offset = (page - 1) * pageSize;
    const runAccountPageQuery = async (withBanCols: boolean) => {
      const cols = withBanCols
        ? "id, email, role, created_at, is_active, banned_at, banned_until, banned_reason"
        : "id, email, role, created_at, is_active";
      let q = rawAdmin
        .from("accounts")
        .select(cols, { count: "exact" })
        .not("email", "ilike", `%${ARCHIVED_EMAIL_DOMAIN}`);

      if (viewMode === "blocked") {
        q = q.eq("is_active", false);
      } else {
        q = q.neq("is_active", false);
      }

      if (matchingAccountIds !== null) {
        q = q.in("id", matchingAccountIds);
      }

      return q.order("created_at", { ascending: false }).range(offset, offset + pageSize - 1);
    };

    let accPageRes = await runAccountPageQuery(true);
    if (accPageRes.error && accPageRes.error.code === "42703") {
      accPageRes = await runAccountPageQuery(false);
    }

    if (accPageRes.error) {
      return {
        success: false,
        users: [],
        totalActive,
        totalBlocked,
        totalFiltered: 0,
        page,
        totalPages: 1,
        stagingCount,
        error: accPageRes.error.message,
      };
    }

    const pageAccounts: any[] = accPageRes.data || [];
    const totalFiltered = accPageRes.count ?? pageAccounts.length;
    const accountIds = pageAccounts.map((a) => a.id);

    // 4. Fetch ONLY profiles for the current page's 25 accounts (O(pageSize), zero bloat!)
    const profilesByAccount = new Map<string, any>();
    if (accountIds.length > 0) {
      let pageProfilesRes = await rawAdmin
        .from("profiles")
        .select(
          "id, account_id, esport_id, display_name, ign, entity_type, verification_status, special_card_type, special_card_label, avatar_url, created_at, regions(name, code), games(name)"
        )
        .in("account_id", accountIds)
        .order("created_at", { ascending: true });

      if (pageProfilesRes.error && pageProfilesRes.error.code === "42703") {
        pageProfilesRes = await admin
          .from("profiles")
          .select(
            "id, account_id, esport_id, display_name, ign, entity_type, verification_status, avatar_url, created_at, regions(name, code), games(name)"
          )
          .in("account_id", accountIds)
          .order("created_at", { ascending: true });
      }

      for (const p of (pageProfilesRes.data || []) as any[]) {
        const existing = profilesByAccount.get(p.account_id);
        if (!existing) {
          profilesByAccount.set(p.account_id, p);
        } else if (
          (p.entity_type === "player" || p.entity_type === "coach") &&
          existing.entity_type !== "player" &&
          existing.entity_type !== "coach"
        ) {
          profilesByAccount.set(p.account_id, p);
        }
      }
    }

    const mapped: AdminUserItem[] = pageAccounts.map((acc) => {
      const p = profilesByAccount.get(acc.id);
      const email = acc.email || "-";
      const isStaging =
        acc.role !== "platform_admin" &&
        (email.includes("staging") || email.startsWith("test+") || email.startsWith("test."));
      const isActive = acc.is_active !== false;

      return {
        id: acc.id,
        accountId: acc.id,
        email,
        displayName: p?.display_name || email.split("@")[0] || "Akun Terdaftar",
        ign: p?.ign || "-",
        esportId: p?.esport_id || "-",
        branch: p?.entity_type || "Belum Mengisi",
        region: p?.regions?.name || "-",
        role: acc.role || "user",
        status: !isActive ? "suspended" : p?.verification_status || "unverified",
        specialCardType: isValidSpecialCardType(p?.special_card_type)
          ? p.special_card_type
          : null,
        specialCardLabel: p?.special_card_label ? String(p.special_card_label) : null,
        createdAt: acc.created_at || new Date().toISOString(),
        avatarUrl: p?.avatar_url,
        isStaging,
        isActive,
        isBanned: !isActive,
        bannedReason: acc.banned_reason || null,
        bannedUntil: acc.banned_until || null,
        bannedAt: acc.banned_at || null,
      };
    });

    return {
      success: true,
      users: mapped,
      totalActive,
      totalBlocked,
      totalFiltered,
      page,
      totalPages: Math.max(1, Math.ceil(totalFiltered / pageSize)),
      stagingCount,
      currentAdminId: auth.adminId,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal memuat pengguna";
    return {
      success: false,
      users: [],
      totalActive: 0,
      totalBlocked: 0,
      totalFiltered: 0,
      page,
      totalPages: 1,
      stagingCount: 0,
      error: errorMsg,
    };
  }
}

export interface AdminUserPrivateDetail {
  fullName: string | null;
  whatsappE164: string | null;
  contactEmail: string | null;
  addressStreet: string | null;
  kecamatan: string | null;
  nagariKelurahan: string | null;
  gameAccountId: string | null;
  gameServer: string | null;
  managerName: string | null;
  managerRole: string | null;
  managerWhatsapp: string | null;
}

export interface AdminUserRatingDetail {
  ovr: number | null;
  esbrPoints: number | null;
  matchesPlayed: number;
  wins: number;
  losses: number;
  isProvisional: boolean;
}

export interface ExportUserRow {
  accountId: string;
  profileId: string | null;
  esportId: string;
  displayName: string;
  ign: string;
  slug: string;
  email: string;
  accountRole: string;
  entityType: string;
  entityLabel: string;
  gameName: string;
  gameShortName: string;
  roleName: string;
  bio: string;
  regionName: string;
  regionCode: string;
  verificationStatus: string;
  verifiedBadgeNo: string;
  verifiedAt: string | null;
  approvalStatus: string;
  rarityTier: string;
  specialCardType: string | null;
  specialCardName: string;
  specialCardLabel: string;
  completenessScore: number;
  likesCount: number;
  followersCount: number;
  followingCount: number;
  ovr: number | null;
  esbrPoints: number | null;
  matchesPlayed: number;
  wins: number;
  losses: number;
  isActive: boolean;
  bannedAt: string | null;
  bannedUntil: string | null;
  bannedReason: string;
  privateFullName: string;
  privateWhatsapp: string;
  privateContactEmail: string;
  privateAddress: string;
  privateKecamatan: string;
  privateGameAccountId: string;
  privateGameServer: string;
  managerName: string;
  managerRole: string;
  managerWhatsapp: string;
  createdAt: string;
  createdAtWib: string;
}

export interface ExportEntityBreakdownItem {
  entityType: string;
  label: string;
  count: number;
  verifiedCount: number;
}

export interface ExportRegionBreakdownItem {
  regionName: string;
  regionCode: string;
  count: number;
  verifiedCount: number;
}

export interface ExportUsersSummary {
  totalAccounts: number;
  totalProfiles: number;
  verifiedCount: number;
  specialCardCount: number;
  activeCount: number;
  blockedCount: number;
  byEntity: ExportEntityBreakdownItem[];
  byRegion: ExportRegionBreakdownItem[];
  exportedAtWib: string;
  exportedAtIso: string;
  filterLabel: string;
}

export interface ExportUsersPayload {
  rows: ExportUserRow[];
  summary: ExportUsersSummary;
}

export interface ExportAdminUsersOptions {
  status?: "active" | "blocked" | "all";
  branch?: string;
  search?: string;
  accountId?: string;
  format: "excel" | "pdf";
}

const ENTITY_LABEL_MAP: Record<string, string> = {
  player: "Pemain",
  coach: "Pelatih",
  team: "Tim",
  community: "Komunitas",
  venue: "Venue / Arena",
  organizer: "Event Organizer (EO)",
  campus: "Kampus",
  school: "Sekolah",
};

const ENTITY_DISPLAY_ORDER = [
  "player",
  "coach",
  "team",
  "community",
  "venue",
  "organizer",
  "campus",
  "school",
];

function getEntityDisplayLabel(entityType: string | null | undefined): string {
  if (!entityType) return "Belum Mengisi";
  return ENTITY_LABEL_MAP[entityType] || entityType;
}

function chunkIds(ids: string[], size: number): string[][] {
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += size) {
    chunks.push(ids.slice(i, i + size));
  }
  return chunks;
}

export async function getAdminUserDetailAction(id: string) {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) {
      return { success: false, user: null, error: auth.error };
    }
    if (!id || !isValidUuid(id)) {
      return { success: false, user: null, error: "ID akun tidak valid." };
    }

    const admin = createAdminClient();
    const rawAdmin = admin as any;
    const { data: account, error: accError } = await admin
      .from("accounts")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (accError || !account) {
      return { success: false, user: null, error: accError?.message || "Akun tidak ditemukan" };
    }

    const { data: profileRows } = await rawAdmin
      .from("profiles")
      .select("*, regions(name, code), games(name, short_name)")
      .eq("account_id", id)
      .order("created_at", { ascending: true })
      .limit(10);

    const profile =
      (profileRows || []).find(
        (r: any) => r.entity_type === "player" || r.entity_type === "coach"
      ) ||
      (profileRows || [])[0] ||
      null;

    let profilePrivate: AdminUserPrivateDetail | null = null;
    let rating: AdminUserRatingDetail | null = null;

    if (profile?.id) {
      const [privRes, ratingRes] = await Promise.allSettled([
        rawAdmin
          .from("profile_private")
          .select(
            "profile_id, full_name, whatsapp_e164, contact_email, address_street, kecamatan, nagari_kelurahan, game_account_id, game_server, manager_name, manager_role, manager_whatsapp"
          )
          .eq("profile_id", profile.id)
          .maybeSingle(),
        rawAdmin
          .from("profile_ratings")
          .select("profile_id, ovr, esbr_points, matches_played, wins, losses, is_provisional")
          .eq("profile_id", profile.id)
          .maybeSingle(),
      ]);

      if (privRes.status === "fulfilled" && privRes.value?.data) {
        const pv = privRes.value.data;
        profilePrivate = {
          fullName: pv.full_name || null,
          whatsappE164: pv.whatsapp_e164 || null,
          contactEmail: pv.contact_email || null,
          addressStreet: pv.address_street || null,
          kecamatan: pv.kecamatan || null,
          nagariKelurahan: pv.nagari_kelurahan || null,
          gameAccountId: pv.game_account_id || null,
          gameServer: pv.game_server || null,
          managerName: pv.manager_name || null,
          managerRole: pv.manager_role || null,
          managerWhatsapp: pv.manager_whatsapp || null,
        };
      }

      if (ratingRes.status === "fulfilled" && ratingRes.value?.data) {
        const rt = ratingRes.value.data;
        rating = {
          ovr: typeof rt.ovr === "number" ? rt.ovr : null,
          esbrPoints: typeof rt.esbr_points === "number" ? rt.esbr_points : null,
          matchesPlayed: Number(rt.matches_played || 0),
          wins: Number(rt.wins || 0),
          losses: Number(rt.losses || 0),
          isProvisional: Boolean(rt.is_provisional),
        };
      }
    }

    const mappedProfile = profile
      ? {
          id: profile.id,
          displayName: profile.display_name || account.email?.split("@")[0] || "Pengguna",
          entityType: profile.entity_type,
          ign: profile.ign || "-",
          esportId: profile.esport_id || "-",
          slug: profile.slug,
          roleName: profile.role_name || null,
          verificationStatus: profile.verification_status,
          verifiedBadgeNo: profile.verified_badge_no || null,
          verifiedAt: profile.verified_at || null,
          approvalStatus: (profile as any).approval_status || null,
          rarityTier: profile.rarity_tier || "rookie",
          completenessScore: Number(profile.completeness_score || 0),
          likesCount: Number((profile as any).likes_count || 0),
          followersCount: Number((profile as any).followers_count || 0),
          followingCount: Number((profile as any).following_count || 0),
          specialCardType: isValidSpecialCardType((profile as any).special_card_type)
            ? String((profile as any).special_card_type)
            : null,
          specialCardLabel: (profile as any).special_card_label
            ? String((profile as any).special_card_label)
            : null,
          regionName: (profile as any)?.regions?.name || "-",
          regionCode: (profile as any)?.regions?.code || "",
          gameName: (profile as any)?.games?.name || "-",
          gameShortName: (profile as any)?.games?.short_name || "",
          avatarUrl: profile.avatar_url,
          bio: profile.bio,
          createdAt: profile.created_at,
        }
      : null;

    return {
      success: true,
      user: {
        id: account.id,
        email: account.email || "-",
        role: account.role || "user",
        status: (account as any).is_active !== false ? "active" : "inactive",
        bannedReason: (account as any).banned_reason || null,
        bannedUntil: (account as any).banned_until || null,
        bannedAt: (account as any).banned_at || null,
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
        profilePrivate,
        rating,
        profilesCount: (profileRows || []).length,
      },
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal memuat rincian akun";
    return { success: false, user: null, error: errorMsg };
  }
}

/**
 * Export data khusus PENGGUNA & DETAIL PENGGUNA (Excel / PDF).
 * Tidak pernah mengekspor iklan, banner, artikel, atau pengaturan sistem.
 * Mendukung paginasi batch 500 akun (tanpa batas 1.000 baris PostgREST) serta audit log penuh.
 */
export async function exportAdminUsersDataAction(
  options?: ExportAdminUsersOptions
): Promise<{
  success: boolean;
  data?: ExportUsersPayload;
  error?: string;
}> {
  const format: "excel" | "pdf" = options?.format === "pdf" ? "pdf" : "excel";
  const statusFilter: "active" | "blocked" | "all" =
    options?.status === "active" || options?.status === "blocked" ? options.status : "all";
  const branchFilter =
    options?.branch && options.branch !== "all" ? options.branch.trim() : null;
  const searchClean = (options?.search || "").trim().slice(0, 120);
  const searchLower = searchClean.toLowerCase();
  const singleAccountId = options?.accountId ? options.accountId.trim() : null;

  try {
    const auth = await requirePlatformAdmin({ fresh: true });
    if (!auth.ok) {
      return { success: false, error: auth.error };
    }

    if (!checkAdminRateLimit(`admin-users-export:${auth.adminId}`, 15, 60_000)) {
      return {
        success: false,
        error: "Terlalu banyak permintaan export dalam 1 menit. Tunggu sebentar lalu coba lagi.",
      };
    }

    if (singleAccountId && !isValidUuid(singleAccountId)) {
      return { success: false, error: "ID akun untuk export detail tidak valid." };
    }

    const includeDemo =
      Boolean(singleAccountId) ||
      searchLower.includes("staging") ||
      searchLower.includes("demo");

    const admin = createAdminClient();
    const rawAdmin = admin as any;

    // 1. Ambil seluruh akun yang cocok secara bertahap (batch 500, tanpa cap artifisial)
    const allAccounts: any[] = [];
    let accountColMode: "full" | "legacy_demo" | "minimal" = "full";

    const selectAccountCols = (mode: "full" | "legacy_demo" | "minimal") => {
      if (mode === "full") {
        return "id, email, role, is_active, is_demo, created_at, banned_at, banned_until, banned_reason";
      }
      if (mode === "legacy_demo") {
        return "id, email, role, is_active, is_demo, created_at";
      }
      return "id, email, role, is_active, created_at";
    };

    const runAccountBatch = async (offset: number, batchSize: number) => {
      let q = rawAdmin
        .from("accounts")
        .select(selectAccountCols(accountColMode));

      if (singleAccountId) {
        q = q.eq("id", singleAccountId);
      } else {
        q = q.not("email", "ilike", `%${ARCHIVED_EMAIL_DOMAIN}`);
        if (statusFilter === "active") {
          q = q.neq("is_active", false);
        } else if (statusFilter === "blocked") {
          q = q.eq("is_active", false);
        }
        if (!includeDemo && accountColMode !== "minimal") {
          q = q.neq("is_demo", true);
        }
      }

      return q
        .order("created_at", { ascending: false })
        .range(offset, offset + batchSize - 1);
    };

    const BATCH_SIZE = 500;
    const MAX_BATCHES = 200;
    for (let batchIdx = 0; batchIdx < MAX_BATCHES; batchIdx++) {
      const offset = batchIdx * BATCH_SIZE;
      let res = await runAccountBatch(offset, BATCH_SIZE);

      if (res.error && res.error.code === "42703" && accountColMode === "full") {
        accountColMode = "legacy_demo";
        res = await runAccountBatch(offset, BATCH_SIZE);
      }
      if (res.error && res.error.code === "42703" && accountColMode === "legacy_demo") {
        accountColMode = "minimal";
        res = await runAccountBatch(offset, BATCH_SIZE);
      }

      if (res.error) {
        return { success: false, error: `Gagal memuat data akun: ${res.error.message}` };
      }

      const batchRows: any[] = res.data || [];
      for (const acc of batchRows) {
        if (!includeDemo && acc.is_demo === true) continue;
        allAccounts.push(acc);
      }

      if (singleAccountId || batchRows.length < BATCH_SIZE) {
        break;
      }
    }

    // 2. Ambil SELURUH profil milik akun tersebut per chunk 120 UUID (aman dari URL limit)
    const profilesByAccount = new Map<string, any[]>();
    let useFullProfileCols = true;

    const fullProfileCols =
      "id, account_id, esport_id, entity_type, display_name, ign, slug, role_name, bio, verification_status, verified_badge_no, verified_at, approval_status, rarity_tier, special_card_type, special_card_label, completeness_score, likes_count, followers_count, following_count, region_id, main_game_id, is_demo, created_at, regions(name, code), games(name, short_name)";
    const fallbackProfileCols =
      "id, account_id, esport_id, entity_type, display_name, ign, slug, role_name, bio, verification_status, verified_badge_no, verified_at, rarity_tier, completeness_score, region_id, main_game_id, is_demo, created_at, regions(name, code), games(name, short_name)";

    const accountIdChunks = chunkIds(
      allAccounts.map((a) => String(a.id)),
      120
    );

    for (const accChunk of accountIdChunks) {
      let profRes = await rawAdmin
        .from("profiles")
        .select(useFullProfileCols ? fullProfileCols : fallbackProfileCols)
        .in("account_id", accChunk)
        .order("created_at", { ascending: true });

      if (profRes.error && profRes.error.code === "42703" && useFullProfileCols) {
        useFullProfileCols = false;
        profRes = await rawAdmin
          .from("profiles")
          .select(fallbackProfileCols)
          .in("account_id", accChunk)
          .order("created_at", { ascending: true });
      }

      if (profRes.error) {
        return { success: false, error: `Gagal memuat data profil: ${profRes.error.message}` };
      }

      for (const p of (profRes.data || []) as any[]) {
        if (!includeDemo && p.is_demo === true) continue;
        const list = profilesByAccount.get(p.account_id) || [];
        list.push(p);
        profilesByAccount.set(p.account_id, list);
      }
    }

    // 3. Terapkan filter branch & search persis seperti tampilan halaman Admin
    const matchedPairs: Array<{ account: any; profile: any | null }> = [];
    const retainedProfileIds: string[] = [];

    for (const acc of allAccounts) {
      const ownedProfiles = profilesByAccount.get(acc.id) || [];

      if (singleAccountId) {
        if (ownedProfiles.length > 0) {
          for (const p of ownedProfiles) {
            matchedPairs.push({ account: acc, profile: p });
            retainedProfileIds.push(p.id);
          }
        } else {
          matchedPairs.push({ account: acc, profile: null });
        }
        continue;
      }

      const branchFilteredProfiles = branchFilter
        ? ownedProfiles.filter((p) => p.entity_type === branchFilter)
        : ownedProfiles;

      if (branchFilter && branchFilteredProfiles.length === 0) {
        continue;
      }

      if (!searchLower) {
        if (branchFilteredProfiles.length > 0) {
          for (const p of branchFilteredProfiles) {
            matchedPairs.push({ account: acc, profile: p });
            retainedProfileIds.push(p.id);
          }
        } else {
          matchedPairs.push({ account: acc, profile: null });
        }
        continue;
      }

      const emailMatches = String(acc.email || "")
        .toLowerCase()
        .includes(searchLower);

      const matchingProfiles = branchFilteredProfiles.filter((p) => {
        const haystacks = [
          p.display_name,
          p.ign,
          p.esport_id,
          p.role_name,
          p.regions?.name,
          p.games?.name,
        ];
        return haystacks.some(
          (val) => typeof val === "string" && val.toLowerCase().includes(searchLower)
        );
      });

      if (matchingProfiles.length > 0) {
        for (const p of matchingProfiles) {
          matchedPairs.push({ account: acc, profile: p });
          retainedProfileIds.push(p.id);
        }
      } else if (emailMatches && !branchFilter) {
        if (branchFilteredProfiles.length > 0) {
          for (const p of branchFilteredProfiles) {
            matchedPairs.push({ account: acc, profile: p });
            retainedProfileIds.push(p.id);
          }
        } else {
          matchedPairs.push({ account: acc, profile: null });
        }
      } else if (emailMatches && branchFilter && branchFilteredProfiles.length > 0) {
        for (const p of branchFilteredProfiles) {
          matchedPairs.push({ account: acc, profile: p });
          retainedProfileIds.push(p.id);
        }
      }
    }

    // 4. Join profile_ratings & profile_private per chunk 120 profile_id
    const ratingsByProfile = new Map<string, any>();
    const privateByProfile = new Map<string, any>();
    const profileIdChunks = chunkIds(Array.from(new Set(retainedProfileIds)), 120);

    for (const pidChunk of profileIdChunks) {
      const [ratingsRes, privateRes] = await Promise.allSettled([
        rawAdmin
          .from("profile_ratings")
          .select("profile_id, ovr, esbr_points, matches_played, wins, losses")
          .in("profile_id", pidChunk),
        rawAdmin
          .from("profile_private")
          .select(
            "profile_id, full_name, whatsapp_e164, contact_email, address_street, kecamatan, game_account_id, game_server, manager_name, manager_role, manager_whatsapp"
          )
          .in("profile_id", pidChunk),
      ]);

      if (ratingsRes.status === "fulfilled" && Array.isArray(ratingsRes.value?.data)) {
        for (const rt of ratingsRes.value.data) {
          ratingsByProfile.set(rt.profile_id, rt);
        }
      }

      if (privateRes.status === "fulfilled" && Array.isArray(privateRes.value?.data)) {
        for (const pv of privateRes.value.data) {
          privateByProfile.set(pv.profile_id, pv);
        }
      }
    }

    // 5. Bangun ExportUserRow[] + ringkasan statistik eksekutif
    const nowIso = new Date().toISOString();
    const exportedAtWib = formatIsoToJakartaDisplay(nowIso);

    const accountStatusMap = new Map<string, boolean>();
    const entityCountMap = new Map<string, { count: number; verifiedCount: number }>();
    const regionCountMap = new Map<
      string,
      { regionName: string; regionCode: string; count: number; verifiedCount: number }
    >();

    let totalProfiles = 0;
    let verifiedCount = 0;
    let specialCardCount = 0;

    const rows: ExportUserRow[] = matchedPairs.map(({ account, profile }) => {
      const isActive = account.is_active !== false;
      accountStatusMap.set(account.id, isActive);

      const rating = profile?.id ? ratingsByProfile.get(profile.id) : null;
      const priv = profile?.id ? privateByProfile.get(profile.id) : null;

      const entityType = profile?.entity_type || "unassigned";
      const entityLabel = profile?.entity_type
        ? getEntityDisplayLabel(profile.entity_type)
        : "Belum Mengisi";

      const isVerified = profile?.verification_status === "verified";
      const specialType = isValidSpecialCardType(profile?.special_card_type)
        ? String(profile.special_card_type)
        : null;
      const specialMeta = specialType ? getSpecialCardMeta(specialType) : null;

      if (profile?.id) {
        totalProfiles++;
        if (isVerified) verifiedCount++;
        if (specialMeta) specialCardCount++;

        const eStat = entityCountMap.get(entityType) || { count: 0, verifiedCount: 0 };
        eStat.count += 1;
        if (isVerified) eStat.verifiedCount += 1;
        entityCountMap.set(entityType, eStat);

        const regName = profile?.regions?.name || "Belum Ditentukan";
        const regCode = profile?.regions?.code || "";
        const regKey = `${regCode}::${regName}`;
        const rStat = regionCountMap.get(regKey) || {
          regionName: regName,
          regionCode: regCode,
          count: 0,
          verifiedCount: 0,
        };
        rStat.count += 1;
        if (isVerified) rStat.verifiedCount += 1;
        regionCountMap.set(regKey, rStat);
      } else {
        const eStat = entityCountMap.get("unassigned") || { count: 0, verifiedCount: 0 };
        eStat.count += 1;
        entityCountMap.set("unassigned", eStat);
      }

      const email = String(account.email || "");
      const createdAt = profile?.created_at || account.created_at || nowIso;

      return {
        accountId: String(account.id),
        profileId: profile?.id ? String(profile.id) : null,
        esportId: profile?.esport_id ? String(profile.esport_id) : "",
        displayName:
          profile?.display_name || email.split("@")[0] || "Akun Terdaftar",
        ign: profile?.ign ? String(profile.ign) : "",
        slug: profile?.slug ? String(profile.slug) : "",
        email,
        accountRole: String(account.role || "user"),
        entityType,
        entityLabel,
        gameName: profile?.games?.name ? String(profile.games.name) : "",
        gameShortName: profile?.games?.short_name ? String(profile.games.short_name) : "",
        roleName: profile?.role_name ? String(profile.role_name) : "",
        bio: profile?.bio ? String(profile.bio) : "",
        regionName: profile?.regions?.name ? String(profile.regions.name) : "",
        regionCode: profile?.regions?.code ? String(profile.regions.code) : "",
        verificationStatus: profile?.verification_status
          ? String(profile.verification_status)
          : isActive
          ? "unverified"
          : "suspended",
        verifiedBadgeNo: profile?.verified_badge_no ? String(profile.verified_badge_no) : "",
        verifiedAt: profile?.verified_at ? String(profile.verified_at) : null,
        approvalStatus: profile?.approval_status ? String(profile.approval_status) : "",
        rarityTier: profile?.rarity_tier ? String(profile.rarity_tier) : "rookie",
        specialCardType: specialType,
        specialCardName: specialMeta
          ? `#${specialMeta.kastaRank} ${specialMeta.name}`
          : "",
        specialCardLabel: profile?.special_card_label
          ? String(profile.special_card_label)
          : "",
        completenessScore: Number(profile?.completeness_score || 0),
        likesCount: Number(profile?.likes_count || 0),
        followersCount: Number(profile?.followers_count || 0),
        followingCount: Number(profile?.following_count || 0),
        ovr: typeof rating?.ovr === "number" ? rating.ovr : null,
        esbrPoints: typeof rating?.esbr_points === "number" ? rating.esbr_points : null,
        matchesPlayed: Number(rating?.matches_played || 0),
        wins: Number(rating?.wins || 0),
        losses: Number(rating?.losses || 0),
        isActive,
        bannedAt: account.banned_at ? String(account.banned_at) : null,
        bannedUntil: account.banned_until ? String(account.banned_until) : null,
        bannedReason: account.banned_reason ? String(account.banned_reason) : "",
        privateFullName: priv?.full_name ? String(priv.full_name) : "",
        privateWhatsapp: priv?.whatsapp_e164 ? String(priv.whatsapp_e164) : "",
        privateContactEmail: priv?.contact_email ? String(priv.contact_email) : "",
        privateAddress: priv?.address_street ? String(priv.address_street) : "",
        privateKecamatan: priv?.kecamatan ? String(priv.kecamatan) : "",
        privateGameAccountId: priv?.game_account_id ? String(priv.game_account_id) : "",
        privateGameServer: priv?.game_server ? String(priv.game_server) : "",
        managerName: priv?.manager_name ? String(priv.manager_name) : "",
        managerRole: priv?.manager_role ? String(priv.manager_role) : "",
        managerWhatsapp: priv?.manager_whatsapp ? String(priv.manager_whatsapp) : "",
        createdAt,
        createdAtWib: formatIsoToJakartaDisplay(createdAt),
      };
    });

    let activeCount = 0;
    let blockedCount = 0;
    for (const active of accountStatusMap.values()) {
      if (active) activeCount++;
      else blockedCount++;
    }

    const byEntity: ExportEntityBreakdownItem[] = [];
    for (const key of ENTITY_DISPLAY_ORDER) {
      const stat = entityCountMap.get(key) || { count: 0, verifiedCount: 0 };
      byEntity.push({
        entityType: key,
        label: getEntityDisplayLabel(key),
        count: stat.count,
        verifiedCount: stat.verifiedCount,
      });
    }
    const unassignedStat = entityCountMap.get("unassigned");
    if (unassignedStat && unassignedStat.count > 0) {
      byEntity.push({
        entityType: "unassigned",
        label: "Belum Mengisi Profil",
        count: unassignedStat.count,
        verifiedCount: 0,
      });
    }

    const byRegion: ExportRegionBreakdownItem[] = Array.from(regionCountMap.values()).sort(
      (a, b) => b.count - a.count || a.regionName.localeCompare(b.regionName, "id-ID")
    );

    const filterParts: string[] = [];
    if (singleAccountId) {
      const targetName = rows[0]?.displayName || rows[0]?.email || singleAccountId;
      filterParts.push(`Detail Akun Tunggal: ${targetName}`);
    } else {
      filterParts.push(
        statusFilter === "active"
          ? "Status: Akun Aktif"
          : statusFilter === "blocked"
          ? "Status: Terblokir / Banned"
          : "Status: Semua Akun"
      );
      filterParts.push(
        `Bidang: ${branchFilter ? getEntityDisplayLabel(branchFilter) : "Semua Bidang"}`
      );
      if (searchClean) {
        filterParts.push(`Pencarian: "${searchClean}"`);
      }
    }
    const filterLabel = filterParts.join(" | ");

    const summary: ExportUsersSummary = {
      totalAccounts: accountStatusMap.size,
      totalProfiles,
      verifiedCount,
      specialCardCount,
      activeCount,
      blockedCount,
      byEntity,
      byRegion,
      exportedAtWib,
      exportedAtIso: nowIso,
      filterLabel,
    };

    // 6. Catat audit log resmi export pengguna
    try {
      await admin.from("audit_logs").insert({
        actor_account_id: auth.adminId,
        actor_role: "platform_admin",
        action: format === "pdf" ? "USERS_EXPORTED_PDF" : "USERS_EXPORTED_EXCEL",
        target_type: singleAccountId ? "account" : "users_export",
        target_id: singleAccountId || "users_directory",
        new_status: "exported",
        reason: `Admin mengekspor ${rows.length} baris data pengguna (${format.toUpperCase()}) | ${filterLabel}`,
        metadata_jsonb: {
          format,
          exported_rows: rows.length,
          total_accounts: summary.totalAccounts,
          total_profiles: summary.totalProfiles,
          filters: {
            status: statusFilter,
            branch: branchFilter || "all",
            search: searchClean || null,
            accountId: singleAccountId,
          },
        },
      } as any);
    } catch {
      // Non-blocking audit log notice
    }

    return {
      success: true,
      data: {
        rows,
        summary,
      },
    };
  } catch (err: unknown) {
    const errorMsg =
      err instanceof Error ? err.message : "Gagal menyiapkan data export pengguna.";
    return { success: false, error: errorMsg };
  }
}

/**
 * BANNED AKUN (Blokir Akses Login & Email + Penangguhan Profil Publik).
 * Berbeda tegas dari Hapus Akun: email sengaja tetap dikunci agar akun pelanggar tidak bisa login
 * maupun daftar ulang dengan email yang sama, sampai Admin mencabut ban.
 */
export async function banAdminUserAction(
  accountId: string,
  input: {
    duration: BanDurationPreset;
    reason: string;
  }
): Promise<{ success: boolean; message: string; error?: string }> {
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
        message: "Administrator tidak dapat memblokir (ban) akun miliknya sendiri.",
        error: "SELF_BAN_FORBIDDEN",
      };
    }

    const cleanReason = (input.reason || "").trim();
    if (cleanReason.length < 4) {
      return {
        success: false,
        message: "Alasan pemblokiran (ban) wajib diisi minimal 4 karakter.",
        error: "REASON_REQUIRED",
      };
    }

    const admin = createAdminClient();
    const { data: account, error: accErr } = await admin
      .from("accounts")
      .select("id, email, role")
      .eq("id", accountId)
      .maybeSingle();

    if (accErr || !account) {
      return { success: false, message: "Akun target tidak ditemukan.", error: "NOT_FOUND" };
    }
    if (account.role === "platform_admin") {
      return {
        success: false,
        message: "Akun Administrator Platform dilindungi dan tidak dapat dibanned.",
        error: "PROTECTED_PLATFORM_ADMIN",
      };
    }

    const durationMap: Record<BanDurationPreset, { authStr: string; hours: number | null; label: string }> = {
      "24h": { authStr: "24h", hours: 24, label: "24 Jam" },
      "7d": { authStr: "168h", hours: 168, label: "7 Hari" },
      "30d": { authStr: "720h", hours: 720, label: "30 Hari" },
      permanent: { authStr: "876000h", hours: null, label: "Permanen" },
    };
    const spec = durationMap[input.duration] || durationMap.permanent;
    const now = new Date();
    const nowIso = now.toISOString();
    const bannedUntilIso = spec.hours
      ? new Date(now.getTime() + spec.hours * 3600 * 1000).toISOString()
      : null;

    // 1. Terapkan ban resmi pada Supabase Auth (memblokir login & email registrasi)
    const { error: authBanErr } = await admin.auth.admin.updateUserById(accountId, {
      ban_duration: spec.authStr,
      user_metadata: {
        banned: true,
        deactivated: false,
        banned_reason: cleanReason.slice(0, 300),
        banned_duration: input.duration,
        banned_until: bannedUntilIso,
      },
    });
    if (authBanErr) {
      return {
        success: false,
        message: `Gagal menerapkan ban di Supabase Auth: ${authBanErr.message}`,
        error: authBanErr.message,
      };
    }

    // 2. Tandai nonaktif & simpan metadata ban di public.accounts (fallback aman bila V11 SQL belum dijalankan)
    const accUpdateV11 = await (admin as any)
      .from("accounts")
      .update({
        is_active: false,
        banned_at: nowIso,
        banned_until: bannedUntilIso,
        banned_reason: cleanReason.slice(0, 300),
        banned_by: auth.adminId,
        updated_at: nowIso,
      })
      .eq("id", accountId);

    if (accUpdateV11.error && accUpdateV11.error.code === "42703") {
      await admin
        .from("accounts")
        .update({ is_active: false } as any)
        .eq("id", accountId);
    }

    // 3. Tangguhkan profil publik agar langsung tersembunyi dari direktori & leaderboard
    await admin
      .from("profiles")
      .update({
        verification_status: "suspended",
        updated_at: nowIso,
      } as any)
      .eq("account_id", accountId);

    // 4. Catat audit log permanen
    try {
      await admin.from("audit_logs").insert({
        actor_account_id: auth.adminId,
        actor_role: "platform_admin",
        action: "user_banned",
        target_type: "account",
        target_id: accountId,
        new_status: "banned",
        reason: `Akun ${account.email} dibanned (${spec.label}): ${cleanReason}`,
        metadata_jsonb: {
          banned_email: account.email,
          duration: input.duration,
          banned_until: bannedUntilIso,
          reason: cleanReason,
        },
      } as any);
    } catch {
      // Non-blocking
    }

    try {
      await triggerTagRevalidation({ tags: ["profiles", "cards", "leaderboard"] });
    } catch {
      // Best-effort
    }

    revalidatePath("/users");
    revalidatePath(`/users/${accountId}`);
    revalidatePath("/");

    return {
      success: true,
      message: `Akun ${account.email} berhasil dibanned (${spec.label}). Akses login diblokir dan profil ditangguhkan.`,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memblokir (ban) akun.";
    return { success: false, message: msg, error: msg };
  }
}

/**
 * HAPUS AKUN PERMANEN TANPA MEMBLOKIR EMAIL.
 * Menghapus seluruh data profil & akun lalu memastikan email asli pemain 100% dibebaskan
 * agar dapat dipakai mendaftar ulang kapan saja.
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

    if (account.role === "platform_admin") {
      return {
        success: false,
        message: "Akun Administrator Platform dilindungi dan tidak dapat dihapus langsung.",
        error: "PROTECTED_PLATFORM_ADMIN",
      };
    }

    const originalEmail = account.email || "";

    // Putuskan seluruh FK opsional lintas modul V2/V3/V4/V6/V10/V11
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
      rawAdmin.from("verification_requests").update({ current_reviewer_id: null }).eq("current_reviewer_id", accountId),
      rawAdmin.from("verification_requests").update({ reviewer_id: null }).eq("reviewer_id", accountId),
      rawAdmin.from("achievements").update({ validated_by: null }).eq("validated_by", accountId),
      rawAdmin.from("entity_relations").update({ approved_by: null }).eq("approved_by", accountId),
      rawAdmin.from("memberships").update({ approved_by: null }).eq("approved_by", accountId),
      rawAdmin.from("profile_managers").update({ granted_by: null }).eq("granted_by", accountId),
      rawAdmin.from("tournaments").update({ created_by_account_id: null }).eq("created_by_account_id", accountId),
      rawAdmin.from("tournaments").update({ approved_by_admin_id: null }).eq("approved_by_admin_id", accountId),
      rawAdmin.from("tournament_registrations").update({ registered_by_account_id: null }).eq("registered_by_account_id", accountId),
      rawAdmin.from("profiles").update({ approved_by_admin_id: null }).eq("approved_by_admin_id", accountId),
      rawAdmin.from("profiles").update({ special_card_granted_by: null }).eq("special_card_granted_by", accountId),
    ]);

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
        rawAdmin.from("profile_likes").delete().in("profile_id", profileIds),
        rawAdmin.from("player_connections").delete().in("target_profile_id", profileIds),
        rawAdmin.from("player_connections").delete().in("follower_profile_id", profileIds),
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

    await Promise.allSettled([
      rawAdmin.from("profile_likes").delete().eq("liker_account_id", accountId),
      rawAdmin.from("player_connections").delete().eq("follower_account_id", accountId),
      rawAdmin.from("profile_managers").delete().eq("account_id", accountId),
      rawAdmin.from("venue_bookings").delete().eq("customer_account_id", accountId),
      rawAdmin.from("notifications_queue").delete().eq("account_id", accountId),
      rawAdmin.from("guardian_consents").delete().eq("account_id", accountId),
      rawAdmin.from("device_tokens").delete().eq("account_id", accountId),
    ]);

    try {
      const { data: avatarFiles } = await admin.storage.from("avatars").list(accountId);
      if (avatarFiles && avatarFiles.length > 0) {
        const filePaths = avatarFiles.map((f) => `${accountId}/${f.name}`);
        await admin.storage.from("avatars").remove(filePaths);
      }
    } catch {
      // Non-blocking
    }

    let dbHardDeleted = false;
    let emailReleased = false;

    const { error: delAccErr } = await admin.from("accounts").delete().eq("id", accountId);
    if (!delAccErr) {
      dbHardDeleted = true;
      const { error: authDelErr } = await admin.auth.admin.deleteUser(accountId);
      if (!authDelErr) {
        emailReleased = true;
      } else {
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
      await triggerTagRevalidation({ tags: ["profiles", "cards", "leaderboard"] });
    } catch {
      // Best-effort
    }

    try {
      revalidatePath("/users");
      revalidatePath("/");
    } catch {
      // Non-blocking
    }

    return {
      success: true,
      hardDeleted: dbHardDeleted,
      emailReleased,
      message: emailReleased
        ? `Akun ${originalEmail} berhasil dihapus permanen dan email tetap bebas untuk pendaftaran ulang.`
        : `Akun ${originalEmail} dinonaktifkan, tetapi pelepasan email perlu diperiksa ulang.`,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal menghapus akun dari Supabase";
    return { success: false, message: errorMsg, error: errorMsg };
  }
}

/**
 * Cabut Ban & Pulihkan Akun (restore) ATAU Hapus & Bebaskan Email (release_email).
 */
export async function unblockAdminUserAction(
  accountId: string,
  mode: "restore" | "release_email" = "restore"
): Promise<{ success: boolean; message: string; error?: string }> {
  try {
    const auth = await requirePlatformAdmin({ fresh: true });
    if (!auth.ok) {
      return { success: false, message: auth.error, error: "UNAUTHORIZED" };
    }
    if (!isValidUuid(accountId)) {
      return { success: false, message: "ID akun tidak valid.", error: "INVALID_ID" };
    }

    if (mode === "release_email") {
      return deleteAdminUserAction(accountId);
    }

    const admin = createAdminClient();
    const nowIso = new Date().toISOString();
    const { data: acc } = await admin
      .from("accounts")
      .select("id, email, role")
      .eq("id", accountId)
      .maybeSingle();

    const originalEmail = acc?.email || accountId;

    // 1. Cabut ban di Supabase Auth
    const { error: authErr } = await admin.auth.admin.updateUserById(accountId, {
      ban_duration: "none",
      email_confirm: true,
      user_metadata: {
        banned: false,
        deactivated: false,
        archived: false,
        banned_reason: null,
        banned_until: null,
      },
    });
    if (authErr) {
      return {
        success: false,
        message: `Gagal mencabut ban di Auth: ${authErr.message}`,
        error: authErr.message,
      };
    }

    // 2. Aktifkan kembali public.accounts & bersihkan kolom ban
    const restoreAccV11 = await (admin as any)
      .from("accounts")
      .update({
        is_active: true,
        banned_at: null,
        banned_until: null,
        banned_reason: null,
        banned_by: null,
        updated_at: nowIso,
      })
      .eq("id", accountId);

    if (restoreAccV11.error && restoreAccV11.error.code === "42703") {
      const { error: legacyErr } = await admin
        .from("accounts")
        .update({ is_active: true } as any)
        .eq("id", accountId);
      if (legacyErr) {
        return {
          success: false,
          message: `Gagal mengaktifkan akun: ${legacyErr.message}`,
          error: legacyErr.message,
        };
      }
    }

    // 3. Pulihkan profil milik akun ini yang sebelumnya ditangguhkan akibat ban
    const { data: suspendedProfiles } = await admin
      .from("profiles")
      .select("id, verified_badge_no")
      .eq("account_id", accountId)
      .eq("verification_status", "suspended");

    for (const sp of (suspendedProfiles || []) as any[]) {
      const nextStatus = sp.verified_badge_no ? "verified" : "unverified";
      await admin
        .from("profiles")
        .update({ verification_status: nextStatus, updated_at: nowIso } as any)
        .eq("id", sp.id);
    }

    // 4. Kirim notifikasi in-app pemulihan akses akun
    try {
      await admin.from("notifications_queue").insert({
        id: crypto.randomUUID(),
        account_id: accountId,
        type: "security_alert",
        status: "sent",
        sent_at: nowIso,
        created_at: nowIso,
        payload_jsonb: {
          channel: "in_app",
          title: "Akses Akun Dipulihkan",
          body: "Pemblokiran akun Anda telah dicabut oleh Admin ESPORT SUMBAR.",
          actionUrl: "/me/card",
          is_read: false,
        },
      });
    } catch {
      // Non-blocking notification insert
    }

    try {
      await admin.from("audit_logs").insert({
        actor_account_id: auth.adminId,
        actor_role: "platform_admin",
        action: "user_unbanned_restored",
        target_type: "account",
        target_id: accountId,
        new_status: "active",
        reason: `Ban akun ${originalEmail} dicabut dan akun dipulihkan oleh Admin`,
      } as any);
    } catch {
      // Non-blocking
    }

    try {
      await triggerTagRevalidation({ tags: ["profiles", "cards", "leaderboard"] });
    } catch {
      // Best-effort
    }

    revalidatePath("/users");
    revalidatePath(`/users/${accountId}`);
    return {
      success: true,
      message: `Ban pada ${originalEmail} berhasil dicabut. Akun dan profilnya sudah aktif kembali.`,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memulihkan akun.";
    return { success: false, message: msg, error: msg };
  }
}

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
      .not("email", "ilike", `%${ARCHIVED_EMAIL_DOMAIN}`)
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
      if (res.success) deletedCount++;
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
      message: `Berhasil menghapus ${deletedCount} akun fiktif/staging tanpa memblokir email.`,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal membersihkan akun staging";
    return { success: false, count: 0, message: errorMsg, error: errorMsg };
  }
}
