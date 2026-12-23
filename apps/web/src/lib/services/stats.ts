import { createPublicServerClient } from "@/lib/supabase/server";
import { FLAGS } from "@/lib/config/flags";
import { getDirectoryStats } from "@/lib/services/directory";

export interface PlatformStats {
  totalEntities: number;
  totalPlayers: number;
  totalCoaches: number;
  totalTeams: number;
  totalCommunities: number;
  totalVenues: number;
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
  teams: number;
  venues: number;
  verified: number;
}

const EMPTY_PLATFORM_STATS: PlatformStats = {
  totalEntities: 0,
  totalPlayers: 0,
  totalCoaches: 0,
  totalTeams: 0,
  totalCommunities: 0,
  totalVenues: 0,
  totalCampuses: 0,
  totalSchools: 0,
  activeRegions: 19,
  verifiedCount: 0,
};

/**
 * Mengambil ringkasan statistik platform dengan skalabilitas jutaan akun (O(1) payload).
 * 1. Jalur utama: Postgres RPC `get_platform_stats_agg` (1 baris agregasi, ~1ms, bebas batas 1.000 baris PostgREST).
 * 2. Fallback otomatis (sebelum migrasi V11): parallel head-only `COUNT(*)` (`head: true`) tanpa menarik baris data.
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
        totalCampuses: dirStats.totalCampuses,
        totalSchools: dirStats.totalSchools,
        activeRegions: dirStats.activeRegions,
        verifiedCount: dirStats.verifiedCount,
      };
    }
  }

  try {
    const supabase = createPublicServerClient() as any;

    // 1. Jalur O(1) RPC agregasi database (skala jutaan baris, < 2ms)
    const rpcRes = await supabase
      .rpc("get_platform_stats_agg", { p_include_demo: FLAGS.SHOW_DEMO_DATA })
      .then((res: any) => res, () => ({ data: null, error: { message: "rpc_unavailable" } }));

    if (!rpcRes.error && rpcRes.data) {
      const row = Array.isArray(rpcRes.data) ? rpcRes.data[0] : rpcRes.data;
      if (row) {
        return {
          totalEntities: Number(row.total_entities) || 0,
          totalPlayers: Number(row.total_players) || 0,
          totalCoaches: Number(row.total_coaches) || 0,
          totalTeams: Number(row.total_teams) || 0,
          totalCommunities: Number(row.total_communities) || 0,
          totalVenues: Number(row.total_venues) || 0,
          totalCampuses: Number(row.total_campuses) || 0,
          totalSchools: Number(row.total_schools) || 0,
          activeRegions: Number(row.active_regions) || 19,
          verifiedCount: Number(row.verified_count) || 0,
        };
      }
    }

    // 2. Fallback bebas batas 1.000 baris: head-only exact counts (0 data rows transferred!)
    const countQuery = (filter?: { col: string; val: string }) => {
      let q = supabase.from("public_profiles").select("id", { count: "exact", head: true });
      if (!FLAGS.SHOW_DEMO_DATA) q = q.eq("is_demo", false);
      if (filter) q = q.eq(filter.col, filter.val);
      return q.then((r: any) => Number(r?.count) || 0, () => 0);
    };

    const [
      totalEntities,
      totalPlayers,
      totalCoaches,
      totalTeams,
      totalCommunities,
      totalVenues,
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
 * Mengambil statistik per-wilayah untuk visualisasi peta Sumatera Barat (19 kota/kabupaten).
 * Memprioritaskan RPC `get_region_map_stats_agg` agar tetap O(19) baris walau ada ratusan ribu akun.
 */
export async function getRegionMapStats(): Promise<Record<string, RegionMapStat>> {
  const result: Record<string, RegionMapStat> = {};

  try {
    const supabase = createPublicServerClient() as any;

    const rpcRes = await supabase
      .rpc("get_region_map_stats_agg", { p_include_demo: FLAGS.SHOW_DEMO_DATA })
      .then((res: any) => res, () => ({ data: null, error: { message: "rpc_unavailable" } }));

    if (!rpcRes.error && Array.isArray(rpcRes.data) && rpcRes.data.length > 0) {
      for (const row of rpcRes.data) {
        result[row.region_code] = {
          regionId: row.region_id,
          regionName: row.region_name,
          regionCode: row.region_code,
          regionSlug: row.region_slug,
          type: row.region_type,
          totalEntities: Number(row.total_entities) || 0,
          players: Number(row.players) || 0,
          teams: Number(row.teams) || 0,
          venues: Number(row.venues) || 0,
          verified: Number(row.verified) || 0,
        };
      }
      return result;
    }

    const { data: regionsData } = await supabase
      .from("regions")
      .select("id, name, code, slug, type")
      .order("name");

    let profilesQuery = supabase
      .from("public_profiles")
      .select("region_id, region_code, entity_type, verification_status, is_demo");

    if (!FLAGS.SHOW_DEMO_DATA) {
      profilesQuery = profilesQuery.eq("is_demo", false);
    }

    const { data: profilesData } = await profilesQuery;

    if (regionsData) {
      for (const reg of regionsData) {
        const regProfiles = (profilesData || []).filter(
          (p: any) => p.region_id === reg.id || p.region_code === reg.code
        );

        result[reg.code] = {
          regionId: reg.id,
          regionName: reg.name,
          regionCode: reg.code,
          regionSlug: reg.slug,
          type: reg.type,
          totalEntities: regProfiles.length,
          players: regProfiles.filter((p: any) => p.entity_type === "player").length,
          teams: regProfiles.filter((p: any) => p.entity_type === "team").length,
          venues: regProfiles.filter((p: any) => p.entity_type === "venue").length,
          verified: regProfiles.filter((p: any) => p.verification_status === "verified").length,
        };
      }
      return result;
    }
  } catch (err) {
    console.warn("Region map stats query warning:", err);
  }

  return result;
}
