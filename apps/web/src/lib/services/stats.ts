import { createPublicServerClient } from "@/lib/supabase/server";
import { FLAGS } from "@/lib/config/flags";
import { getDirectoryStats } from "@/lib/services/directory";
import { REGIONS_DETAIL, type RegionDetail } from "@/data/regions";

export interface PlatformStats {
  totalEntities: number;
  totalPlayers: number;
  totalCoaches: number;
  totalTeams: number;
  totalCommunities: number;
  totalVenues: number;
  totalOrganizers?: number;
  totalCampuses: number;
  totalSchools: number;
  activeRegions: number;
  verifiedCount: number;
}

export interface RegionMapStat {
  regionId: string;
  regionName: string;
  regionCode: string;
  regionSlug: string;
  type: "kota" | "kabupaten";
  totalEntities: number;
  players: number;
  coaches: number;
  teams: number;
  communities: number;
  venues: number;
  organizers: number;
  campuses: number;
  schools: number;
  verified: number;
}

const EMPTY_PLATFORM_STATS: PlatformStats = {
  totalEntities: 0,
  totalPlayers: 0,
  totalCoaches: 0,
  totalTeams: 0,
  totalCommunities: 0,
  totalVenues: 0,
  totalOrganizers: 0,
  totalCampuses: 0,
  totalSchools: 0,
  activeRegions: 19,
  verifiedCount: 0,
};

function createZeroRegionStat(reg: RegionDetail): RegionMapStat {
  return {
    regionId: reg.id,
    regionName: reg.name,
    regionCode: reg.code,
    regionSlug: reg.slug,
    type: reg.type,
    totalEntities: 0,
    players: 0,
    coaches: 0,
    teams: 0,
    communities: 0,
    venues: 0,
    organizers: 0,
    campuses: 0,
    schools: 0,
    verified: 0,
  };
}

function seedMissingRegions(
  map: Record<string, RegionMapStat>
): Record<string, RegionMapStat> {
  for (const reg of REGIONS_DETAIL) {
    if (!map[reg.code]) {
      map[reg.code] = createZeroRegionStat(reg);
    }
  }
  return map;
}

/**
 * Mengambil ringkasan statistik platform dengan skalabilitas jutaan akun (O(1) payload).
 * 1. Jalur utama: Postgres RPC `get_platform_stats_agg` (1 baris agregasi, ~1ms, bebas batas 1.000 baris PostgREST).
 * 2. Fallback otomatis: parallel head-only `COUNT(*)` (`head: true`) tanpa menarik baris data.
 */
export async function getPlatformStats(): Promise<PlatformStats> {
  if (FLAGS.USE_DIRECTORY_SERVICE && process.env.NODE_ENV === "test") {
    const dirStats = await getDirectoryStats();
    if (dirStats.totalEntities > 0 || !FLAGS.SHOW_DEMO_DATA) {
      return {
        totalEntities: dirStats.totalEntities,
        totalPlayers: dirStats.totalPlayers,
        totalCoaches: dirStats.totalCoaches,
        totalTeams: dirStats.totalTeams,
        totalCommunities: dirStats.totalCommunities,
        totalVenues: dirStats.totalVenues,
        totalOrganizers: Number((dirStats as any).totalOrganizers) || 0,
        totalCampuses: dirStats.totalCampuses,
        totalSchools: dirStats.totalSchools,
        activeRegions: dirStats.activeRegions,
        verifiedCount: dirStats.verifiedCount,
      };
    }
  }

  try {
    const supabase = createPublicServerClient() as any;

    const countQuery = (filter?: { col: string; val: string }) => {
      let q = supabase.from("public_profiles").select("id", { count: "exact", head: true });
      if (!FLAGS.SHOW_DEMO_DATA) q = q.eq("is_demo", false);
      if (filter) q = q.eq(filter.col, filter.val);
      return q.then((r: any) => Number(r?.count) || 0, () => 0);
    };

    // 1. Jalur O(1) RPC agregasi database (skala jutaan baris, < 2ms)
    const rpcRes = await supabase
      .rpc("get_platform_stats_agg", { p_include_demo: FLAGS.SHOW_DEMO_DATA })
      .then((res: any) => res, () => ({ data: null, error: { message: "rpc_unavailable" } }));

    if (!rpcRes.error && rpcRes.data) {
      const row = Array.isArray(rpcRes.data) ? rpcRes.data[0] : rpcRes.data;
      if (row) {
        const totalOrganizers =
          typeof row.total_organizers !== "undefined"
            ? Number(row.total_organizers) || 0
            : await countQuery({ col: "entity_type", val: "organizer" });

        return {
          totalEntities: Number(row.total_entities) || 0,
          totalPlayers: Number(row.total_players) || 0,
          totalCoaches: Number(row.total_coaches) || 0,
          totalTeams: Number(row.total_teams) || 0,
          totalCommunities: Number(row.total_communities) || 0,
          totalVenues: Number(row.total_venues) || 0,
          totalOrganizers,
          totalCampuses: Number(row.total_campuses) || 0,
          totalSchools: Number(row.total_schools) || 0,
          activeRegions: Number(row.active_regions) || 19,
          verifiedCount: Number(row.verified_count) || 0,
        };
      }
    }

    // 2. Fallback bebas batas 1.000 baris: head-only exact counts (0 data rows transferred)
    const [
      totalEntities,
      totalPlayers,
      totalCoaches,
      totalTeams,
      totalCommunities,
      totalVenues,
      totalOrganizers,
      totalCampuses,
      totalSchools,
      verifiedCount,
    ] = await Promise.all([
      countQuery(),
      countQuery({ col: "entity_type", val: "player" }),
      countQuery({ col: "entity_type", val: "coach" }),
      countQuery({ col: "entity_type", val: "team" }),
      countQuery({ col: "entity_type", val: "community" }),
      countQuery({ col: "entity_type", val: "venue" }),
      countQuery({ col: "entity_type", val: "organizer" }),
      countQuery({ col: "entity_type", val: "campus" }),
      countQuery({ col: "entity_type", val: "school" }),
      countQuery({ col: "verification_status", val: "verified" }),
    ]);

    return {
      totalEntities,
      totalPlayers,
      totalCoaches,
      totalTeams,
      totalCommunities,
      totalVenues,
      totalOrganizers,
      totalCampuses,
      totalSchools,
      activeRegions: 19,
      verifiedCount,
    };
  } catch (err) {
    console.warn("Database stats query warning (falling back to baseline numbers):", err);
  }

  return EMPTY_PLATFORM_STATS;
}

/**
 * Mengambil statistik seluruh 8 bidang entitas per-wilayah untuk peta Sumatera Barat (19 kota/kabupaten).
 * Memprioritaskan RPC V12 `get_region_map_stats_agg` O(19) baris, dengan fallback otomatis jika DB
 * masih menjalankan skema V11 agar seluruh 8 entitas tetap tampil akurat secara live.
 */
export async function getRegionMapStats(): Promise<Record<string, RegionMapStat>> {
  const result: Record<string, RegionMapStat> = {};

  try {
    const supabase = createPublicServerClient() as any;

    const rpcRes = await supabase
      .rpc("get_region_map_stats_agg", { p_include_demo: FLAGS.SHOW_DEMO_DATA })
      .then((res: any) => res, () => ({ data: null, error: { message: "rpc_unavailable" } }));

    if (!rpcRes.error && Array.isArray(rpcRes.data) && rpcRes.data.length > 0) {
      const sampleRow = rpcRes.data[0];
      const hasAllEightEntityColumns =
        sampleRow &&
        typeof sampleRow.communities !== "undefined" &&
        typeof sampleRow.organizers !== "undefined" &&
        typeof sampleRow.coaches !== "undefined" &&
        typeof sampleRow.campuses !== "undefined" &&
        typeof sampleRow.schools !== "undefined";

      if (hasAllEightEntityColumns) {
        for (const row of rpcRes.data) {
          result[row.region_code] = {
            regionId: row.region_id,
            regionName: row.region_name,
            regionCode: row.region_code,
            regionSlug: row.region_slug,
            type: row.region_type === "kota" ? "kota" : "kabupaten",
            totalEntities: Number(row.total_entities) || 0,
            players: Number(row.players) || 0,
            coaches: Number(row.coaches) || 0,
            teams: Number(row.teams) || 0,
            communities: Number(row.communities) || 0,
            venues: Number(row.venues) || 0,
            organizers: Number(row.organizers) || 0,
            campuses: Number(row.campuses) || 0,
            schools: Number(row.schools) || 0,
            verified: Number(row.verified) || 0,
          };
        }
        return seedMissingRegions(result);
      }
    }

    // Fallback query: hitung seluruh 8 entitas langsung dari public_profiles + regions
    const { data: regionsData } = await supabase
      .from("regions")
      .select("id, name, code, slug, type")
      .order("name");

    let profilesQuery = supabase
      .from("public_profiles")
      .select("region_id, region_code, entity_type, verification_status, approval_status, is_demo");

    if (!FLAGS.SHOW_DEMO_DATA) {
      profilesQuery = profilesQuery.eq("is_demo", false);
    }

    let { data: profilesData, error: profilesError } = await profilesQuery;

    // Graceful retry jika kolom approval_status belum tersedia di view lama
    if (profilesError && profilesError.code === "42703") {
      let legacyQuery = supabase
        .from("public_profiles")
        .select("region_id, region_code, entity_type, verification_status, is_demo");
      if (!FLAGS.SHOW_DEMO_DATA) {
        legacyQuery = legacyQuery.eq("is_demo", false);
      }
      const legacyRes = await legacyQuery;
      profilesData = legacyRes.data;
    }

    const approvedProfiles = (profilesData || []).filter(
      (p: any) =>
        p.approval_status === undefined ||
        p.approval_status === null ||
        p.approval_status === "approved"
    );

    const regionSource =
      Array.isArray(regionsData) && regionsData.length > 0
        ? regionsData
        : REGIONS_DETAIL.map((r) => ({
            id: r.id,
            name: r.name,
            code: r.code,
            slug: r.slug,
            type: r.type,
          }));

    for (const reg of regionSource) {
      const regProfiles = approvedProfiles.filter(
        (p: any) => p.region_id === reg.id || p.region_code === reg.code
      );

      result[reg.code] = {
        regionId: reg.id,
        regionName: reg.name,
        regionCode: reg.code,
        regionSlug: reg.slug,
        type: reg.type === "kota" ? "kota" : "kabupaten",
        totalEntities: regProfiles.length,
        players: regProfiles.filter((p: any) => p.entity_type === "player").length,
        coaches: regProfiles.filter((p: any) => p.entity_type === "coach").length,
        teams: regProfiles.filter((p: any) => p.entity_type === "team").length,
        communities: regProfiles.filter((p: any) => p.entity_type === "community").length,
        venues: regProfiles.filter((p: any) => p.entity_type === "venue").length,
        organizers: regProfiles.filter((p: any) => p.entity_type === "organizer").length,
        campuses: regProfiles.filter((p: any) => p.entity_type === "campus").length,
        schools: regProfiles.filter((p: any) => p.entity_type === "school").length,
        verified: regProfiles.filter((p: any) => p.verification_status === "verified").length,
      };
    }

    return seedMissingRegions(result);
  } catch (err) {
    console.warn("Region map stats query warning:", err);
  }

  return seedMissingRegions(result);
}
