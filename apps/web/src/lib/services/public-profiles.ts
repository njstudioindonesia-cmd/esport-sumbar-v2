import { createPublicServerClient } from "@/lib/supabase/server";
import type { EntityType, RarityTier, VerificationStatus } from "@/lib/supabase/database.types";
import { isValidSpecialCardType, type SpecialCardType } from "@esport-sumbar/domain";
import { FLAGS } from "@/lib/config/flags";
import {
  getPublicProfileRelations,
  getBulkActiveRelationsMap,
  type ActiveRelationItem,
} from "@/lib/services/relations";
import { getProfileManagerRole } from "@/lib/services/managed-profiles";
import { searchDirectory } from "@/lib/services/directory";
import { sanitizePostgrestSearch } from "@/lib/security/hardening";

export interface ProfileRatingSummary {
  ovr: number;
  esbrPoints: number;
  peakOvr: number;
  matchesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  mvpCount: number;
  podiumCount: number;
  isProvisional: boolean;
  subStats: Record<string, number>;
  lastMatchAt?: string | null;
}

export interface SiblingTeamDivisionItem {
  id: string;
  slug: string;
  displayName: string;
  mainGameId: string | null;
  mainGameName: string;
  mainGameShort: string;
  divisionLabel: string;
  esportId: string;
  ovrScore: number;
  rosterCount: number;
  verificationStatus: VerificationStatus;
  rarityTier: RarityTier;
}

export interface UnifiedProfileDetail {
  id: string;
  accountId: string;
  entityType: EntityType;
  esportId: string;
  slug: string;
  displayName: string;
  ign?: string | null;
  regionId: string;
  regionName: string;
  regionCode: string;
  regionType?: string;
  mainGameId?: string | null;
  mainGameName?: string;
  mainGameShort?: string;
  teamGroupId?: string | null;
  divisionLabel?: string | null;
  siblingDivisions?: SiblingTeamDivisionItem[];
  roleName?: string | null;
  avatarUrl?: string | null;
  coverUrl?: string | null;
  socialLinks?: Record<string, string>;
  approvalStatus?: "approved" | "pending_approval" | "rejected";
  bio?: string | null;
  attributes: Record<string, any>;
  visibility: Record<string, boolean>;
  verificationStatus: VerificationStatus;
  verifiedAt?: string | null;
  verificationExpiresAt?: string | null;
  verifiedBadgeNo?: string | null;
  rarityTier: RarityTier;
  specialCardType?: SpecialCardType | null;
  specialCardLabel?: string | null;
  specialCardGrantedAt?: string | null;
  likesCount?: number;
  followersCount?: number;
  followingCount?: number;
  completenessScore: number;
  isDemo: boolean;
  createdAt: string;
  updatedAt?: string;

  // Relasi & Turunan
  relations?: {
    id: string;
    roleInRelation: string;
    status: string;
    targetProfile: {
      id: string;
      displayName: string;
      ign?: string | null;
      avatarUrl?: string | null;
      slug: string;
      entityType: EntityType;
      rarityTier: RarityTier;
      specialCardType?: SpecialCardType | null;
      specialCardLabel?: string | null;
      verificationStatus: VerificationStatus;
    };
  }[];
  groupedRelations?: Record<string, ActiveRelationItem[]>;
  achievements?: {
    id: string;
    title: string;
    eventName: string;
    placement: string;
    year: number;
    level: "district" | "province" | "national" | "international";
    isVerified: boolean;
  }[];
  gallery?: {
    id: string;
    url: string;
    caption?: string;
    sortOrder: number;
  }[];
  rating?: ProfileRatingSummary;
  isOwner?: boolean;
}

function escapeIlikeToken(raw: string): string {
  return raw
    .replace(/[\\%_(),*;]/g, "")
    .trim()
    .slice(0, 100);
}

/**
 * Mengambil profil publik secara lengkap berdasarkan slug dari VIEW public_profiles
 */
export async function getPublicProfileBySlug(
  slug: string,
  currentUserId?: string
): Promise<UnifiedProfileDetail | null> {
  try {
    const supabase = createPublicServerClient();

    // 1. Query view public_profiles: coba exact slug match
    let { data: profileRecord } = await supabase
      .from("public_profiles")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    // 2. Fallback cerdas: cari berdasarkan UUID, ESPORT ID, IGN, atau awalan slug tanpa suffix
    if (!profileRecord) {
      const decodedSlug = decodeURIComponent(slug).trim();
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(decodedSlug);

      if (isUuid) {
        const { data: byId } = await supabase
          .from("public_profiles")
          .select("*")
          .eq("id", decodedSlug)
          .maybeSingle();
        profileRecord = byId;
      }

      if (!profileRecord) {
        const { data: byEsportId } = await supabase
          .from("public_profiles")
          .select("*")
          .eq("esport_id", decodedSlug.toUpperCase())
          .maybeSingle();
        profileRecord = byEsportId;
      }

      const safeToken = escapeIlikeToken(decodedSlug);

      if (!profileRecord && safeToken) {
        const { data: byIgn } = await supabase
          .from("public_profiles")
          .select("*")
          .ilike("ign", safeToken)
          .maybeSingle();
        profileRecord = byIgn;
      }

      if (!profileRecord && safeToken) {
        const { data: byPrefix } = await supabase
          .from("public_profiles")
          .select("*")
          .ilike("slug", `${safeToken}-%`)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        profileRecord = byPrefix;
      }
    }

    if (profileRecord) {
      const mgrRole =
        currentUserId && currentUserId !== profileRecord.account_id
          ? await getProfileManagerRole(currentUserId, profileRecord.id).catch(() => null)
          : null;

      const isOwner = Boolean(
        currentUserId && (currentUserId === profileRecord.account_id || Boolean(mgrRole))
      );

      // C-05 Defense-in-depth: sembunyikan organisasi / EO / venue pending_approval atau rejected dari publik
      const rawApproval = (profileRecord as any).approval_status;
      if (rawApproval && rawApproval !== "approved" && !isOwner) {
        let isAdminViewer = false;
        if (currentUserId) {
          const { data: acc } = await supabase
            .from("accounts")
            .select("role")
            .eq("id", currentUserId)
            .maybeSingle();
          const roleStr = String(acc?.role || "");
          isAdminViewer = roleStr === "platform_admin" || roleStr === "admin";
        }
        if (!isAdminViewer) {
          return null;
        }
      }

      // Parallel fetch of relations, achievements, gallery, and live ESBR rating
      const [groupedRelations, achievementsRes, galleryRes, ratingRes] = await Promise.all([
        getPublicProfileRelations(profileRecord.id).catch(() => ({} as Record<string, ActiveRelationItem[]>)),
        supabase
          .from("achievements")
          .select("id, title, event_name, placement, event_date, level, validation_status")
          .eq("profile_id", profileRecord.id)
          .order("event_date", { ascending: false })
          .then((res) => res, () => ({ data: [] })),
        supabase
          .from("media_assets")
          .select("id, path, caption, sort_order")
          .eq("profile_id", profileRecord.id)
          .eq("kind", "gallery")
          .order("sort_order", { ascending: true })
          .then((res) => res, () => ({ data: [] })),
        (supabase as any)
          .from("profile_ratings")
          .select("*")
          .eq("profile_id", profileRecord.id)
          .maybeSingle()
          .then((res: any) => res, () => ({ data: null })),
      ]);

      const allRelationsList: ActiveRelationItem[] = Object.values(groupedRelations).flat();
      const mappedRelations = allRelationsList.map((item) => ({
        id: item.id,
        roleInRelation: item.relationType,
        status: item.status,
        targetProfile: {
          id: item.otherProfile.id,
          displayName: item.otherProfile.displayName,
          ign: item.otherProfile.ign,
          avatarUrl: item.otherProfile.avatarUrl,
          slug: item.otherProfile.slug,
          entityType: item.otherProfile.entityType as EntityType,
          rarityTier: (item.otherProfile.rarityTier as RarityTier) || "rookie",
          specialCardType: item.otherProfile.specialCardType ?? null,
          specialCardLabel: item.otherProfile.specialCardLabel ?? null,
          verificationStatus: (item.otherProfile.verificationStatus as VerificationStatus) || "unverified",
        },
      }));

      const mappedAchievements: NonNullable<UnifiedProfileDetail["achievements"]> = (
        achievementsRes?.data || []
      ).map((a: any) => ({
        id: a.id,
        title: a.title,
        eventName: a.event_name || a.title,
        placement: a.placement || "Peserta",
        year: a.event_date ? new Date(a.event_date).getFullYear() : new Date().getFullYear(),
        level: (a.level || "province") as "district" | "province" | "national" | "international",
        isVerified: a.validation_status === "validated",
      }));

      const galleryData = galleryRes?.data || [];

      let ratingSummary: ProfileRatingSummary | undefined;
      const ratingRow = ratingRes?.data;
      if (ratingRow) {
        ratingSummary = {
          ovr: Number(ratingRow.ovr) || 58,
          esbrPoints: Number(ratingRow.esbr_points) || 1200,
          peakOvr: Number(ratingRow.peak_ovr) || Number(ratingRow.ovr) || 58,
          matchesPlayed: Number(ratingRow.matches_played) || 0,
          wins: Number(ratingRow.wins) || 0,
          losses: Number(ratingRow.losses) || 0,
          draws: Number(ratingRow.draws) || 0,
          mvpCount: Number(ratingRow.mvp_count) || 0,
          podiumCount: Number(ratingRow.podium_count) || 0,
          isProvisional: Boolean(ratingRow.is_provisional),
          subStats: (ratingRow.sub_stats_jsonb as Record<string, number>) || {},
          lastMatchAt: ratingRow.last_match_at || null,
        };
      }

      return {
        id: profileRecord.id,
        accountId: profileRecord.account_id,
        entityType: profileRecord.entity_type as EntityType,
        esportId: profileRecord.esport_id,
        slug: profileRecord.slug,
        displayName: profileRecord.display_name,
        ign: profileRecord.ign,
        regionId: profileRecord.region_id,
        regionName: profileRecord.region_name || "Sumatera Barat",
        regionCode: profileRecord.region_code || "SB",
        regionType: profileRecord.region_type || "Kota",
        mainGameId: profileRecord.main_game_id,
        mainGameName: profileRecord.main_game_name || "Esport",
        mainGameShort: profileRecord.main_game_short || "ESP",
        teamGroupId:
          (profileRecord as any).team_group_id ||
          (profileRecord.entity_type === "team" ? profileRecord.id : null),
        divisionLabel:
          (profileRecord as any).division_label ||
          (profileRecord.entity_type === "team"
            ? profileRecord.main_game_short || profileRecord.main_game_name || null
            : null),
        roleName: profileRecord.role_name,
        avatarUrl: profileRecord.avatar_url,
        coverUrl:
          (profileRecord as any).cover_url ||
          profileRecord.cover_path ||
          (profileRecord.attributes as any)?.cover_url ||
          null,
        socialLinks:
          ((profileRecord as any).social_links_jsonb as Record<string, string>) ||
          ((profileRecord.attributes as any)?.social_media as Record<string, string>) ||
          {},
        approvalStatus: ((profileRecord as any).approval_status as any) || "approved",
        bio: profileRecord.bio,
        attributes: (profileRecord.attributes as Record<string, any>) || {},
        visibility: (profileRecord.visibility_jsonb as Record<string, boolean>) || {},
        verificationStatus: (profileRecord.verification_status as VerificationStatus) || "unverified",
        verifiedAt: profileRecord.verified_at,
        verificationExpiresAt: profileRecord.verification_expires_at,
        verifiedBadgeNo: profileRecord.verified_badge_no,
        rarityTier: (profileRecord.rarity_tier as RarityTier) || "rookie",
        specialCardType: isValidSpecialCardType((profileRecord as any).special_card_type)
          ? ((profileRecord as any).special_card_type as SpecialCardType)
          : null,
        specialCardLabel: (profileRecord as any).special_card_label || null,
        specialCardGrantedAt: (profileRecord as any).special_card_granted_at || null,
        likesCount: Number((profileRecord as any).likes_count) || 0,
        followersCount: Number((profileRecord as any).followers_count) || 0,
        followingCount: Number((profileRecord as any).following_count) || 0,
        completenessScore: profileRecord.completeness_score || 50,
        isDemo: profileRecord.is_demo ?? false,
        createdAt: profileRecord.created_at,
        updatedAt: profileRecord.updated_at,
        relations: mappedRelations,
        groupedRelations,
        achievements: mappedAchievements,
        gallery: (galleryData || []).map((g: any) => ({
          id: g.id,
          url: g.path,
          caption: g.caption,
          sortOrder: g.sort_order,
        })),
        rating: ratingSummary,
        isOwner,
      };
    }
  } catch (err) {
    console.warn("Database fetch warning for profile slug:", err);
  }

  // Profil tidak ditemukan di database: kembalikan null (tidak menggunakan data dummy fiktif)
  return null;
}

export interface PublicProfilesQueryOptions {
  entityType?: EntityType;
  regionCode?: string;
  gameId?: string;
  verificationStatus?: VerificationStatus;
  rarityTier?: RarityTier;
  search?: string;
  sortBy?: "newest" | "completeness" | "name";
  page?: number;
  limit?: number;
}

export interface PublicProfilesListResult {
  profiles: UnifiedProfileDetail[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Mengambil daftar profil publik dengan paginasi, filter lengkap, dan kepatuhan SHOW_DEMO_DATA
 */
export async function getPublicProfilesList(
  options?: PublicProfilesQueryOptions
): Promise<PublicProfilesListResult> {
  const page = Math.max(1, options?.page || 1);
  const limit = Math.min(100, Math.max(1, options?.limit || 20));
  const offset = (page - 1) * limit;

  // Jalur Read Model in-memory hanya untuk unit test; di runtime nyata baca langsung Supabase agar attributes lengkap & bebas cache stale 200 baris
  if (FLAGS.USE_DIRECTORY_SERVICE && process.env.NODE_ENV === "test") {
    const dirRes = await searchDirectory({
      entityType: options?.entityType,
      regionCode: options?.regionCode,
      gameId: options?.gameId,
      verificationStatus: options?.verificationStatus,
      rarityTier: options?.rarityTier,
      search: options?.search,
      sortBy: options?.sortBy,
      page,
      limit,
    });

    if (dirRes.items.length > 0 || !FLAGS.SHOW_DEMO_DATA) {
      return {
        profiles: dirRes.items.map((p) => ({
          id: p.id,
          accountId: p.accountId,
          entityType: p.entityType,
          esportId: p.esportId,
          slug: p.slug,
          displayName: p.displayName,
          ign: p.ign,
          regionId: p.regionId,
          regionName: p.regionName,
          regionCode: p.regionCode,
          mainGameId: p.mainGameId,
          mainGameName: p.mainGameName || undefined,
          roleName: p.roleName,
          avatarUrl: p.avatarUrl,
          coverUrl: p.coverUrl,
          bio: p.bio,
          attributes: {},
          visibility: { stats: true, history: true, achievements: true, email: false, phone: false, realName: true },
          verificationStatus: p.verificationStatus,
          verifiedBadgeNo: p.verifiedBadgeNo,
          verifiedAt: p.verifiedAt,
          rarityTier: p.rarityTier,
          specialCardType: p.specialCardType ?? null,
          specialCardLabel: p.specialCardLabel ?? null,
          specialCardGrantedAt: p.specialCardGrantedAt ?? null,
          completenessScore: p.completenessScore,
          isDemo: p.isDemo,
          createdAt: p.createdAt,
          updatedAt: p.updatedAt,
          relations: [],
        })),
        total: dirRes.total,
        page: dirRes.page,
        limit: dirRes.limit,
        totalPages: dirRes.totalPages,
      };
    }
  }

  try {
    const supabase = createPublicServerClient();
    // Exclude organizations still awaiting Admin approval (pending_approval / rejected) from public listings
    const runListQuery = async (withApprovalFilter: boolean) => {
      let q = supabase.from("public_profiles").select("*", { count: "exact" });
      if (!FLAGS.SHOW_DEMO_DATA) q = q.eq("is_demo", false);
      if (withApprovalFilter) {
        q = (q as any).or("approval_status.is.null,approval_status.eq.approved");
      }
      if (options?.entityType) q = q.eq("entity_type", options.entityType);
      if (options?.regionCode) q = q.eq("region_code", options.regionCode);
      if (options?.gameId) q = q.eq("main_game_id", options.gameId);
      if (options?.verificationStatus) q = q.eq("verification_status", options.verificationStatus);
      if (options?.rarityTier) q = q.eq("rarity_tier", options.rarityTier);
      if (options?.search) {
        const s = sanitizePostgrestSearch(options.search).replace(/_/g, " ").trim();
        if (s) {
          q = q.or(`display_name.ilike.%${s}%,ign.ilike.%${s}%,esport_id.ilike.%${s}%`);
        }
      }
      switch (options?.sortBy) {
        case "completeness":
          q = q.order("completeness_score", { ascending: false });
          break;
        case "name":
          q = q.order("display_name", { ascending: true });
          break;
        case "newest":
        default:
          q = q.order("created_at", { ascending: false });
          break;
      }
      return q.range(offset, offset + limit - 1);
    };

    let { data, count, error } = await runListQuery(true);
    if (
      error &&
      (error.code === "42703" || String(error.message || "").includes("approval_status"))
    ) {
      const fallbackRes = await runListQuery(false);
      data = fallbackRes.data;
      count = fallbackRes.count;
      error = fallbackRes.error;
    }

    if (!error && data) {
      // C-05 defense-in-depth: pastikan entitas berstatus pending_approval / rejected tersaring di hasil publik
      const approvedRows = data.filter(
        (row: any) => !row.approval_status || row.approval_status === "approved"
      );

      if (approvedRows.length === 0 && !FLAGS.SHOW_DEMO_DATA) {
        return {
          profiles: [],
          total: 0,
          page,
          limit,
          totalPages: 0,
        };
      }

      if (approvedRows.length > 0) {
        const profileIds = approvedRows.map((p: any) => p.id).filter(Boolean);
        const [bulkRelationsMap, ratingRowsRes] = await Promise.all([
          getBulkActiveRelationsMap(profileIds).catch(() => new Map<string, ActiveRelationItem[]>()),
          profileIds.length > 0
            ? (supabase as any)
                .from("profile_ratings")
                .select("*")
                .in("profile_id", profileIds)
                .then((res: any) => res, () => ({ data: [] }))
            : Promise.resolve({ data: [] }),
        ]);

        const bulkRatingsMap = new Map<string, ProfileRatingSummary>();
        for (const row of ratingRowsRes?.data || []) {
          bulkRatingsMap.set(row.profile_id, {
            ovr: Number(row.ovr) || 58,
            esbrPoints: Number(row.esbr_points) || 1200,
            peakOvr: Number(row.peak_ovr) || Number(row.ovr) || 58,
            matchesPlayed: Number(row.matches_played) || 0,
            wins: Number(row.wins) || 0,
            losses: Number(row.losses) || 0,
            draws: Number(row.draws) || 0,
            mvpCount: Number(row.mvp_count) || 0,
            podiumCount: Number(row.podium_count) || 0,
            isProvisional: Boolean(row.is_provisional),
            subStats: (row.sub_stats_jsonb as Record<string, number>) || {},
            lastMatchAt: row.last_match_at || null,
          });
        }

        const mapped = approvedRows.map((p: any) => {
          const flatRelations = bulkRelationsMap.get(p.id) || [];
          const groupedRelations: Record<string, ActiveRelationItem[]> = {};
          flatRelations.forEach((rel) => {
            if (!groupedRelations[rel.relationType]) {
              groupedRelations[rel.relationType] = [];
            }
            groupedRelations[rel.relationType].push(rel);
          });
          return {
            id: p.id,
            accountId: p.account_id,
            entityType: p.entity_type as EntityType,
            esportId: p.esport_id,
            slug: p.slug,
            displayName: p.display_name,
            ign: p.ign,
            regionId: p.region_id,
            regionName: p.region_name || "Sumatera Barat",
            regionCode: p.region_code || "SB",
            regionType: p.region_type || undefined,
            mainGameId: p.main_game_id,
            mainGameName: p.main_game_name || "Esport",
            mainGameShort: p.main_game_short || "ESP",
            teamGroupId:
              (p as any).team_group_id ||
              (p.entity_type === "team" ? p.id : null),
            divisionLabel:
              (p as any).division_label ||
              (p.entity_type === "team"
                ? p.main_game_short || p.main_game_name || null
                : null),
            roleName: p.role_name,
            avatarUrl: p.avatar_url,
            coverUrl: (p.attributes as any)?.cover_url || p.cover_path,
            bio: p.bio,
            attributes: (p.attributes as Record<string, any>) || {},
            visibility: (p.visibility_jsonb as Record<string, boolean>) || {},
            verificationStatus: (p.verification_status as VerificationStatus) || "unverified",
            verifiedAt: p.verified_at,
            verificationExpiresAt: p.verification_expires_at,
            verifiedBadgeNo: p.verified_badge_no,
            rarityTier: (p.rarity_tier as RarityTier) || "rookie",
            specialCardType: isValidSpecialCardType((p as any).special_card_type)
              ? ((p as any).special_card_type as SpecialCardType)
              : null,
            specialCardLabel: (p as any).special_card_label || null,
            specialCardGrantedAt: (p as any).special_card_granted_at || null,
            likesCount: Number((p as any).likes_count) || 0,
            followersCount: Number((p as any).followers_count) || 0,
            followingCount: Number((p as any).following_count) || 0,
            completenessScore: p.completeness_score || 50,
            isDemo: p.is_demo ?? false,
            createdAt: p.created_at,
            updatedAt: p.updated_at,
            rating: bulkRatingsMap.get(p.id),
            groupedRelations,
            relations: flatRelations.map((item) => ({
              id: item.id,
              roleInRelation: item.relationType,
              status: item.status,
              targetProfile: {
                id: item.otherProfile.id,
                displayName: item.otherProfile.displayName,
                ign: item.otherProfile.ign,
                avatarUrl: item.otherProfile.avatarUrl,
                slug: item.otherProfile.slug,
                entityType: item.otherProfile.entityType as EntityType,
                rarityTier: (item.otherProfile.rarityTier as RarityTier) || "rookie",
                specialCardType: item.otherProfile.specialCardType ?? null,
                specialCardLabel: item.otherProfile.specialCardLabel ?? null,
                verificationStatus: (item.otherProfile.verificationStatus as VerificationStatus) || "unverified",
              },
            })),
          };
        });

        const totalCount = count || mapped.length;
        return {
          profiles: mapped,
          total: totalCount,
          page,
          limit,
          totalPages: Math.ceil(totalCount / limit),
        };
      }
    }
  } catch (err) {
    console.warn("Public profiles query error, falling back to mock catalog:", err);
  }

  // Jika SHOW_DEMO_DATA dinonaktifkan, jangan pernah fallback ke mock cards
  if (!FLAGS.SHOW_DEMO_DATA) {
    return {
      profiles: [],
      total: 0,
      page,
      limit,
      totalPages: 0,
    };
  }

  return {
    profiles: [],
    total: 0,
    page,
    limit,
    totalPages: 0,
  };
}

/**
 * Mengambil daftar profil publik berdasarkan jenis entitas untuk halaman direktori
 */
export async function getPublicProfilesByEntity(
  entityType: EntityType,
  options?: {
    regionCode?: string;
    search?: string;
    limit?: number;
  }
): Promise<UnifiedProfileDetail[]> {
  const result = await getPublicProfilesList({
    entityType,
    regionCode: options?.regionCode,
    search: options?.search,
    limit: options?.limit || 24,
  });

  return result.profiles;
}

/**
 * Mengambil profil publik utama pengguna berdasarkan accountId.
 * Mendukung akun multi-profil (mis. Atlet + Tim/EO) dengan memprioritaskan profil personal (player/coach).
 */
export async function getPublicProfileByAccountId(
  accountId: string
): Promise<UnifiedProfileDetail | null> {
  try {
    const supabase = createPublicServerClient();
    const { data: rows, error } = await supabase
      .from("public_profiles")
      .select("*")
      .eq("account_id", accountId)
      .order("created_at", { ascending: true })
      .limit(5);

    if (error || !rows || rows.length === 0) return null;

    const p =
      rows.find((r: any) => r.entity_type === "player" || r.entity_type === "coach") ||
      rows[0];

    if (!p) return null;

    return {
      id: p.id,
      accountId: p.account_id,
      entityType: p.entity_type as EntityType,
      esportId: p.esport_id,
      slug: p.slug,
      displayName: p.display_name,
      ign: p.ign,
      regionId: p.region_id,
      regionName: p.region_name || "Sumatera Barat",
      regionCode: p.region_code || "SB",
      regionType: p.region_type || undefined,
      mainGameId: p.main_game_id,
      mainGameName: p.main_game_name || "Esport",
      mainGameShort: p.main_game_short || "ESP",
      teamGroupId:
        (p as any).team_group_id ||
        (p.entity_type === "team" ? p.id : null),
      divisionLabel:
        (p as any).division_label ||
        (p.entity_type === "team" ? p.main_game_short || p.main_game_name || null : null),
      roleName: p.role_name,
      avatarUrl: p.avatar_url,
      coverUrl: (p.attributes as any)?.cover_url || p.cover_path,
      bio: p.bio,
      attributes: (p.attributes as Record<string, any>) || {},
      visibility: (p.visibility_jsonb as Record<string, boolean>) || {},
      verificationStatus: (p.verification_status as VerificationStatus) || "unverified",
      verifiedAt: p.verified_at,
      verificationExpiresAt: p.verification_expires_at,
      verifiedBadgeNo: p.verified_badge_no,
      rarityTier: (p.rarity_tier as RarityTier) || "rookie",
      specialCardType: isValidSpecialCardType((p as any).special_card_type)
        ? ((p as any).special_card_type as SpecialCardType)
        : null,
      specialCardLabel: (p as any).special_card_label || null,
      specialCardGrantedAt: (p as any).special_card_granted_at || null,
      completenessScore: p.completeness_score || 50,
      isDemo: p.is_demo ?? false,
      createdAt: p.created_at,
      updatedAt: p.updated_at,
    };
  } catch (err) {
    console.warn("getPublicProfileByAccountId query error:", err);
    return null;
  }
}

/**
 * Mengambil seluruh divisi cabang game dalam satu klub (berdasarkan team_group_id),
 * lengkap dengan skor OVR independen & jumlah roster masing-masing divisi.
 * Aman bila migrasi kolom team_group_id belum dijalankan (fallback graceful).
 */
export async function getSiblingTeamDivisions(
  teamGroupId: string | null | undefined,
  currentTeamId?: string
): Promise<SiblingTeamDivisionItem[]> {
  const effectiveGroupId = teamGroupId || currentTeamId;
  if (!effectiveGroupId) return [];

  try {
    const supabase = createPublicServerClient() as any;

    const { data: rows, error } = await supabase
      .from("public_profiles")
      .select(
        "id, slug, display_name, esport_id, main_game_id, main_game_name, main_game_short, division_label, verification_status, rarity_tier, approval_status, created_at"
      )
      .eq("entity_type", "team")
      .eq("team_group_id", effectiveGroupId)
      .order("created_at", { ascending: true });

    if (error) {
      // Fallback aman sebelum migrasi SQL V15 dijalankan (kolom team_group_id / division_label belum ada)
      if (
        error.code === "42703" ||
        String(error.message || "").toLowerCase().includes("team_group_id")
      ) {
        if (!currentTeamId) return [];
        const { data: singleRow } = await supabase
          .from("public_profiles")
          .select(
            "id, slug, display_name, esport_id, main_game_id, main_game_name, main_game_short, verification_status, rarity_tier"
          )
          .eq("id", currentTeamId)
          .maybeSingle();

        if (!singleRow) return [];
        const [ratingRes, relationsMap] = await Promise.all([
          supabase
            .from("profile_ratings")
            .select("ovr")
            .eq("profile_id", singleRow.id)
            .maybeSingle()
            .then((r: any) => r, () => ({ data: null })),
          getBulkActiveRelationsMap([singleRow.id]).catch(
            () => new Map<string, ActiveRelationItem[]>()
          ),
        ]);
        const rosterCount = (relationsMap.get(singleRow.id) || []).filter(
          (rel) =>
            rel.relationType === "anggota" && rel.otherProfile.entityType === "player"
        ).length;

        return [
          {
            id: singleRow.id,
            slug: singleRow.slug,
            displayName: singleRow.display_name,
            mainGameId: singleRow.main_game_id || null,
            mainGameName: singleRow.main_game_name || "Esport",
            mainGameShort: singleRow.main_game_short || singleRow.main_game_name || "ESP",
            divisionLabel: singleRow.main_game_short || singleRow.main_game_name || "Divisi",
            esportId: singleRow.esport_id || "",
            ovrScore: Number(ratingRes?.data?.ovr) || 58,
            rosterCount,
            verificationStatus:
              (singleRow.verification_status as VerificationStatus) || "unverified",
            rarityTier: (singleRow.rarity_tier as RarityTier) || "rookie",
          },
        ];
      }
      return [];
    }

    const approvedRows = (rows || []).filter(
      (r: any) =>
        r.verification_status !== "suspended" &&
        (!r.approval_status || r.approval_status === "approved")
    );

    if (approvedRows.length === 0) return [];

    const ids = approvedRows.map((r: any) => r.id);
    const [ratingsRes, relationsMap] = await Promise.all([
      supabase
        .from("profile_ratings")
        .select("profile_id, ovr")
        .in("profile_id", ids)
        .then((res: any) => res, () => ({ data: [] })),
      getBulkActiveRelationsMap(ids).catch(
        () => new Map<string, ActiveRelationItem[]>()
      ),
    ]);

    const ovrByProfile = new Map<string, number>();
    for (const row of ratingsRes?.data || []) {
      ovrByProfile.set(row.profile_id, Number(row.ovr) || 58);
    }

    return approvedRows.map((r: any) => {
      const rels = relationsMap.get(r.id) || [];
      const rosterCount = rels.filter(
        (rel) =>
          rel.relationType === "anggota" &&
          rel.otherProfile.entityType === "player" &&
          (!r.main_game_id ||
            !rel.otherProfile.mainGameId ||
            rel.otherProfile.mainGameId === r.main_game_id)
      ).length;

      return {
        id: r.id,
        slug: r.slug,
        displayName: r.display_name,
        mainGameId: r.main_game_id || null,
        mainGameName: r.main_game_name || "Esport",
        mainGameShort: r.main_game_short || r.main_game_name || "ESP",
        divisionLabel:
          r.division_label || r.main_game_short || r.main_game_name || "Divisi",
        esportId: r.esport_id || "",
        ovrScore: ovrByProfile.get(r.id) ?? 58,
        rosterCount,
        verificationStatus:
          (r.verification_status as VerificationStatus) || "unverified",
        rarityTier: (r.rarity_tier as RarityTier) || "rookie",
      };
    });
  } catch (err) {
    console.warn("getSiblingTeamDivisions warning:", err);
    return [];
  }
}
