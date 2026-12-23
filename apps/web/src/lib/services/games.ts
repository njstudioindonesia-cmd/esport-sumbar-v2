import { createClient, createPublicServerClient } from "@/lib/supabase/server";
import { OFFICIAL_GAMES, GameCategory } from "@/data/games";

export type GameInfo = GameCategory;

export interface DynamicGameWithDetails extends GameCategory {
  rolesList: { id: string; roleName: string; description: string | null; sortOrder: number }[];
  ranksList: { id: string; tierName: string; tierLevel: number; sortOrder: number }[];
}

const GENERIC_COMPETITIVE_ROLES = [
  "Captain / IGL",
  "Carry / Striker",
  "Support / Flex",
  "All-Rounder",
];

const GENERIC_COMPETITIVE_RANKS = ["Rookie", "Intermediate", "Pro / Top Tier"];

function buildGameWithDetailsFromStatic(og: GameCategory): DynamicGameWithDetails {
  const roles = og.roles && og.roles.length > 0 ? og.roles : GENERIC_COMPETITIVE_ROLES;
  const ranks = og.ranks && og.ranks.length > 0 ? og.ranks : GENERIC_COMPETITIVE_RANKS;

  return {
    ...og,
    roles,
    ranks,
    rolesList: roles.map((r, i) => ({
      id: `${og.id}-role-${i}`,
      roleName: r,
      description: null,
      sortOrder: i + 1,
    })),
    ranksList: ranks.map((rk, i) => ({
      id: `${og.id}-rank-${i}`,
      tierName: rk,
      tierLevel: i + 1,
      sortOrder: i + 1,
    })),
  };
}

function hydrateDbGameRow(
  g: Record<string, any>,
  dbRoles: { id: string; roleName: string; description: string | null; sortOrder: number }[],
  dbRanks: { id: string; tierName: string; tierLevel: number; sortOrder: number }[]
): DynamicGameWithDetails {
  const idLower = String(g.id || "").toLowerCase();
  const slugLower = String(g.slug || "").toLowerCase();
  const baseline = OFFICIAL_GAMES.find(
    (og) => og.id.toLowerCase() === idLower || og.slug.toLowerCase() === slugLower
  );

  const fallbackRoles =
    baseline?.roles && baseline.roles.length > 0 ? baseline.roles : GENERIC_COMPETITIVE_ROLES;
  const fallbackRanks =
    baseline?.ranks && baseline.ranks.length > 0 ? baseline.ranks : GENERIC_COMPETITIVE_RANKS;

  const finalRolesList =
    dbRoles.length > 0
      ? dbRoles
      : fallbackRoles.map((r, i) => ({
          id: `${g.id}-role-${i}`,
          roleName: r,
          description: null,
          sortOrder: i + 1,
        }));

  const finalRanksList =
    dbRanks.length > 0
      ? dbRanks
      : fallbackRanks.map((rk, i) => ({
          id: `${g.id}-rank-${i}`,
          tierName: rk,
          tierLevel: i + 1,
          sortOrder: i + 1,
        }));

  const resolvedGenre = (g.genre || baseline?.genre || "other") as GameCategory["genre"];
  const resolvedPlatform = (g.platform || baseline?.platform || "mobile") as GameCategory["platform"];

  return {
    id: String(g.id),
    name: String(g.name || baseline?.name || g.id),
    shortName: String(g.short_name || baseline?.shortName || g.name || g.id),
    slug: String(g.slug || baseline?.slug || g.id),
    publisher: g.publisher || baseline?.publisher || "ESPORT SUMBAR",
    category: g.category || baseline?.category || undefined,
    genre: resolvedGenre,
    platform: resolvedPlatform,
    isActive: g.is_active !== false,
    roles: finalRolesList.map((r) => r.roleName),
    ranks: finalRanksList.map((rk) => rk.tierName),
    rolesList: finalRolesList,
    ranksList: finalRanksList,
  };
}

/**
 * Mengambil katalog game aktif secara dinamis dari tabel public.games via public server client.
 * Mendukung fallback ke OFFICIAL_GAMES jika database offline/placeholder serta role & rank bawaan
 * agar game baru dari Admin langsung berfungsi penuh di onboarding dan filter publik.
 */
export async function getGamesCatalog(): Promise<DynamicGameWithDetails[]> {
  const isTestOrPlaceholder =
    process.env.NODE_ENV === "test" ||
    (process.env.NEXT_PUBLIC_SUPABASE_URL || "").includes("placeholder");

  if (isTestOrPlaceholder) {
    return OFFICIAL_GAMES.map(buildGameWithDetailsFromStatic);
  }

  try {
    const supabase = createPublicServerClient();
    let { data: games, error } = await supabase
      .from("games")
      .select("id, name, short_name, slug, publisher, category, genre, platform, is_active")
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (error && error.code === "42703") {
      const retry = await supabase
        .from("games")
        .select("id, name, short_name, slug, genre, platform, is_active")
        .eq("is_active", true)
        .order("name", { ascending: true });
      games = retry.data as any;
      error = retry.error;
    }

    if (error || !games || games.length === 0) {
      return OFFICIAL_GAMES.map(buildGameWithDetailsFromStatic);
    }

    const gameIds = games.map((g) => g.id);
    const [rolesRes, ranksRes] = await Promise.all([
      supabase
        .from("game_roles")
        .select("id, game_id, role_name, description, sort_order")
        .in("game_id", gameIds)
        .order("sort_order", { ascending: true })
        .then(
          (res) => res,
          () => ({ data: [] as any[] })
        ),
      supabase
        .from("game_ranks")
        .select("id, game_id, tier_name, tier_level, sort_order")
        .in("game_id", gameIds)
        .order("sort_order", { ascending: true })
        .then(
          (res) => res,
          () => ({ data: [] as any[] })
        ),
    ]);

    const rolesByGame = (rolesRes.data || []).reduce(
      (
        acc: Record<string, { id: string; roleName: string; description: string | null; sortOrder: number }[]>,
        r: any
      ) => {
        acc[r.game_id] = acc[r.game_id] || [];
        acc[r.game_id].push({
          id: r.id,
          roleName: r.role_name,
          description: r.description,
          sortOrder: r.sort_order,
        });
        return acc;
      },
      {}
    );

    const ranksByGame = (ranksRes.data || []).reduce(
      (
        acc: Record<string, { id: string; tierName: string; tierLevel: number; sortOrder: number }[]>,
        rk: any
      ) => {
        acc[rk.game_id] = acc[rk.game_id] || [];
        acc[rk.game_id].push({
          id: rk.id,
          tierName: rk.tier_name,
          tierLevel: rk.tier_level,
          sortOrder: rk.sort_order,
        });
        return acc;
      },
      {}
    );

    return games.map((g: any) =>
      hydrateDbGameRow(g, rolesByGame[g.id] || [], ranksByGame[g.id] || [])
    );
  } catch {
    return OFFICIAL_GAMES.map(buildGameWithDetailsFromStatic);
  }
}

/**
 * Mengambil seluruh katalog game untuk panel admin (termasuk yang non-aktif).
 */
export async function getAllGamesForAdmin(): Promise<any[]> {
  try {
    const supabase = await createClient();
    const { data: games, error } = await supabase
      .from("games")
      .select(`
        id, name, short_name, slug, genre, platform, publisher, category, is_active,
        game_roles(id, role_name, description, sort_order),
        game_ranks(id, tier_name, tier_level, sort_order)
      `)
      .order("name", { ascending: true });

    if (!error && games) {
      return games;
    }
    return [];
  } catch (err) {
    console.warn("getAllGamesForAdmin fallback:", err);
    return [];
  }
}

/**
 * Mengambil detail 1 cabang game aktif berdasarkan ID atau slug secara live dari public.games
 * dengan fallback aman ke OFFICIAL_GAMES.
 */
export async function getGameByIdOrSlug(idOrSlug: string): Promise<DynamicGameWithDetails | null> {
  if (!idOrSlug || !idOrSlug.trim()) return null;
  let clean = idOrSlug.trim();
  try {
    clean = decodeURIComponent(clean).trim();
  } catch {
    // Keep original trimmed value if malformed URI encoding
  }
  const cleanLower = clean.toLowerCase();

  const isTestOrPlaceholder =
    process.env.NODE_ENV === "test" ||
    (process.env.NEXT_PUBLIC_SUPABASE_URL || "").includes("placeholder");

  if (isTestOrPlaceholder) {
    const matched = OFFICIAL_GAMES.find(
      (og) =>
        og.id.toLowerCase() === cleanLower ||
        og.slug.toLowerCase() === cleanLower ||
        og.shortName.toLowerCase() === cleanLower
    );
    return matched ? buildGameWithDetailsFromStatic(matched) : null;
  }

  try {
    const supabase = createPublicServerClient();
    const fetchRowByColumn = async (column: "slug" | "id", value: string) => {
      let { data, error } = await supabase
        .from("games")
        .select("id, name, short_name, slug, publisher, category, genre, platform, is_active")
        .eq(column, value)
        .maybeSingle();

      if (error && error.code === "42703") {
        const retry = await supabase
          .from("games")
          .select("id, name, short_name, slug, genre, platform, is_active")
          .eq(column, value)
          .maybeSingle();
        data = retry.data as any;
        error = retry.error;
      }
      return { data, error };
    };

    let res = await fetchRowByColumn("slug", cleanLower);
    if (!res.data) {
      res = await fetchRowByColumn("id", clean);
    }
    if (!res.data && clean !== cleanLower) {
      res = await fetchRowByColumn("id", cleanLower);
    }

    if (res.data) {
      if (res.data.is_active === false) {
        return null;
      }

      const [rolesRes, ranksRes] = await Promise.all([
        supabase
          .from("game_roles")
          .select("id, role_name, description, sort_order")
          .eq("game_id", res.data.id)
          .order("sort_order", { ascending: true })
          .then(
            (r) => r,
            () => ({ data: [] as any[] })
          ),
        supabase
          .from("game_ranks")
          .select("id, tier_name, tier_level, sort_order")
          .eq("game_id", res.data.id)
          .order("sort_order", { ascending: true })
          .then(
            (r) => r,
            () => ({ data: [] as any[] })
          ),
      ]);

      const dbRoles = (rolesRes.data || []).map((r: any) => ({
        id: r.id,
        roleName: r.role_name,
        description: r.description,
        sortOrder: r.sort_order,
      }));
      const dbRanks = (ranksRes.data || []).map((rk: any) => ({
        id: rk.id,
        tierName: rk.tier_name,
        tierLevel: rk.tier_level,
        sortOrder: rk.sort_order,
      }));

      return hydrateDbGameRow(res.data, dbRoles, dbRanks);
    }

    // Fallback ke katalog aktif penuh (termasuk pencocokan short_name/name case-insensitive)
    const catalog = await getGamesCatalog();
    const fromCatalog = catalog.find(
      (g) =>
        g.id.toLowerCase() === cleanLower ||
        g.slug.toLowerCase() === cleanLower ||
        g.shortName.toLowerCase() === cleanLower ||
        g.name.toLowerCase() === cleanLower
    );
    if (fromCatalog) return fromCatalog;

    return null;
  } catch {
    const matched = OFFICIAL_GAMES.find(
      (og) =>
        og.id.toLowerCase() === cleanLower ||
        og.slug.toLowerCase() === cleanLower ||
        og.shortName.toLowerCase() === cleanLower
    );
    return matched ? buildGameWithDetailsFromStatic(matched) : null;
  }
}

/**
 * Mengambil detail game beserta role dan rank berdasarkan ID atau slug.
 */
export async function getGameById(gameId: string): Promise<DynamicGameWithDetails | null> {
  return getGameByIdOrSlug(gameId);
}
