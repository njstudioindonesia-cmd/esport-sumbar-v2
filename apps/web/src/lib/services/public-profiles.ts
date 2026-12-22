import { createPublicServerClient } from "@/lib/supabase/server";
import type { EntityType, RarityTier, VerificationStatus } from "@/lib/supabase/database.types";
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
    let { data: profileRecord, error } = await supabase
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

      if (!profileRecord) {
        const { data: byIgn } = await supabase
          .from("public_profiles")
          .select("*")
          .ilike("ign", decodedSlug)
          .maybeSingle();
        profileRecord = byIgn;
      }

      if (!profileRecord) {
        const { data: byPrefix } = await supabase
          .from("public_profiles")
          .select("*")
          .ilike("slug", `${decodedSlug}-%`)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        profileRecord = byPrefix;
      }
    }

    if (profileRecord) {
      // 2. Ambil relasi aktif V3 (entity_relations) via getPublicProfileRelations
      let groupedRelations: Record<string, ActiveRelationItem[]> = {};
      try {
        groupedRelations = await getPublicProfileRelations(profileRecord.id);
      } catch (e) {
        console.warn("Failed to fetch relations:", e);
      }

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
          verificationStatus: (item.otherProfile.verificationStatus as VerificationStatus) || "unverified",
        },
      }));

      // 3. Ambil prestasi (mendukung skema kolom event_date / validation_status V3)
      let mappedAchievements: NonNullable<UnifiedProfileDetail["achievements"]> = [];
      try {
        const { data: achievementsData } = await supabase
          .from("achievements")
          .select("id, title, event_name, placement, event_date, level, validation_status")
          .eq("profile_id", profileRecord.id)
          .order("event_date", { ascending: false });

        mappedAchievements = (achievementsData || []).map((a: any) => ({
          id: a.id,
          title: a.title,
          eventName: a.event_name || a.title,
          placement: a.placement || "Peserta",
          year: a.event_date ? new Date(a.event_date).getFullYear() : new Date().getFullYear(),
          level: (a.level || "province") as "district" | "province" | "national" | "international",
          isVerified: a.validation_status === "validated",
        }));
      } catch {
        mappedAchievements = [];
      }

      // 4. Ambil galeri media
      const { data: galleryData } = await supabase
        .from("media_assets")
        .select("id, path, caption, sort_order")
        .eq("profile_id", profileRecord.id)
        .eq("kind", "gallery")
        .order("sort_order", { ascending: true });

      // 4b. Ambil rating ESBR live (graceful fallback bila migrasi V4 belum dijalankan)
      let ratingSummary: ProfileRatingSummary | undefined;
      try {
        const { data: ratingRow } = await (supabase as any)
          .from("profile_ratings")
          .select("*")
          .eq("profile_id", profileRecord.id)
          .maybeSingle();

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
      } catch {
        ratingSummary = undefined;
      }

      // 5. Cek kepemilikan atau hak Co-Manager
      let isOwner = false;
      if (currentUserId) {
        if (currentUserId === profileRecord.account_id) {
          isOwner = true;
        } else {
          const mgrRole = await getProfileManagerRole(currentUserId, profileRecord.id);
          isOwner = Boolean(mgrRole);
        }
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
    let query = supabase
      .from("public_profiles")
      .select("*", { count: "exact" });

    // Filter flag SHOW_DEMO_DATA
    if (!FLAGS.SHOW_DEMO_DATA) {
      query = query.eq("is_demo", false);
    }

    if (options?.entityType) {
      query = query.eq("entity_type", options.entityType);
    }

    if (options?.regionCode) {
      query = query.eq("region_code", options.regionCode);
    }

    if (options?.gameId) {
      query = query.eq("main_game_id", options.gameId);
    }

    if (options?.verificationStatus) {
      query = query.eq("verification_status", options.verificationStatus);
    }

    if (options?.rarityTier) {
      query = query.eq("rarity_tier", options.rarityTier);
    }

    if (options?.search) {
      const s = sanitizePostgrestSearch(options.search);
      if (s) {
        query = query.or(`display_name.ilike.%${s}%,ign.ilike.%${s}%,esport_id.ilike.%${s}%`);
      }
    }

    // Sorting
    switch (options?.sortBy) {
      case "completeness":
        query = query.order("completeness_score", { ascending: false });
        break;
      case "name":
        query = query.order("display_name", { ascending: true });
        break;
      case "newest":
      default:
        query = query.order("created_at", { ascending: false });
        break;
    }

    query = query.range(offset, offset + limit - 1);

    const { data, count, error } = await query;

    if (!error && data) {
      if (data.length === 0 && !FLAGS.SHOW_DEMO_DATA) {
        return {
          profiles: [],
          total: 0,
          page,
          limit,
          totalPages: 0,
        };
      }

      if (data.length > 0) {
        const profileIds = data.map((p: any) => p.id).filter(Boolean);
        let bulkRelationsMap = new Map<string, ActiveRelationItem[]>();
        try {
          bulkRelationsMap = await getBulkActiveRelationsMap(profileIds);
        } catch {
          bulkRelationsMap = new Map();
        }

        const bulkRatingsMap = new Map<string, ProfileRatingSummary>();
        try {
          if (profileIds.length > 0) {
            const { data: ratingRows } = await (supabase as any)
              .from("profile_ratings")
              .select("*")
              .in("profile_id", profileIds);
            for (const row of ratingRows || []) {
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
          }
        } catch {
          // Graceful fallback before V4 migration runs
        }

        const mapped = data.map((p: any) => {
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
 * Mengambil profil publik pengguna berdasarkan accountId
 */
export async function getPublicProfileByAccountId(
  accountId: string
): Promise<UnifiedProfileDetail | null> {
  try {
    const supabase = createPublicServerClient();
    const { data: p, error } = await supabase
      .from("public_profiles")
      .select("*")
      .eq("account_id", accountId)
      .maybeSingle();

    if (error || !p) return null;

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
