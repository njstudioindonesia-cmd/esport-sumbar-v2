import type { MetadataRoute } from "next";
import { REGIONS_DETAIL } from "@/data/regions";
import { OFFICIAL_GAMES } from "@/data/games";
import { FLAGS } from "@/lib/config/flags";
import { BRAND_CONTACT } from "@/lib/config/brand-contact";
import { createPublicServerClient } from "@/lib/supabase/server";

const ALLOWED_ENTITY_ROUTES = new Set([
  "player",
  "team",
  "coach",
  "community",
  "venue",
  "campus",
  "school",
  "organizer",
]);

function toValidDate(raw?: string | null, fallback: Date = new Date()): Date {
  if (!raw) return fallback;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = BRAND_CONTACT.siteUrl.replace(/\/$/, "");
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/explore`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/tournaments`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/leaderboard`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/news`, lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: `${baseUrl}/regions`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${baseUrl}/games`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${baseUrl}/players`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/teams`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/coaches`, lastModified: now, changeFrequency: "weekly", priority: 0.75 },
    { url: `${baseUrl}/communities`, lastModified: now, changeFrequency: "weekly", priority: 0.75 },
    { url: `${baseUrl}/venues`, lastModified: now, changeFrequency: "weekly", priority: 0.75 },
    { url: `${baseUrl}/campuses`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/schools`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/how-it-works`, lastModified: now, changeFrequency: "monthly", priority: 0.75 },
    { url: `${baseUrl}/rating-rules`, lastModified: now, changeFrequency: "monthly", priority: 0.75 },
    { url: `${baseUrl}/verify`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    {
      url: `${baseUrl}/verification-standard`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    { url: `${baseUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.65 },
    { url: `${baseUrl}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.65 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/content-policy`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    ...(FLAGS.ENABLE_MAP
      ? [{ url: `${baseUrl}/map`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 }]
      : []),
  ];

  const regionRoutes: MetadataRoute.Sitemap = REGIONS_DETAIL.map((r) => ({
    url: `${baseUrl}/regions/${r.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  let gameRoutes: MetadataRoute.Sitemap = OFFICIAL_GAMES.map((g) => ({
    url: `${baseUrl}/games/${g.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const newsRoutes: MetadataRoute.Sitemap = [];
  const tournamentRoutes: MetadataRoute.Sitemap = [];
  const profileRoutes: MetadataRoute.Sitemap = [];

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  const canQuerySupabase =
    Boolean(supabaseUrl) &&
    Boolean(supabaseAnonKey) &&
    !supabaseUrl.includes("placeholder");

  if (canQuerySupabase) {
    try {
      const supabase = createPublicServerClient() as any;

      const [gamesRes, articlesRes, tournamentsRes, profilesRes] = await Promise.allSettled([
        supabase
          .from("games")
          .select("slug, updated_at")
          .eq("is_active", true)
          .limit(100),
        supabase
          .from("articles")
          .select("slug, published_at, updated_at")
          .eq("status", "published")
          .order("published_at", { ascending: false })
          .limit(200),
        supabase
          .from("tournaments")
          .select("id, updated_at, start_at")
          .neq("status", "draft")
          .order("start_at", { ascending: false })
          .limit(200),
        supabase
          .from("public_profiles")
          .select("entity_type, slug, updated_at, created_at")
          .order("updated_at", { ascending: false })
          .limit(500),
      ]);

      if (
        gamesRes.status === "fulfilled" &&
        !gamesRes.value.error &&
        Array.isArray(gamesRes.value.data) &&
        gamesRes.value.data.length > 0
      ) {
        const seenGames = new Set<string>();
        const dynamicGames: MetadataRoute.Sitemap = [];
        for (const g of gamesRes.value.data) {
          if (!g?.slug || seenGames.has(g.slug)) continue;
          seenGames.add(g.slug);
          dynamicGames.push({
            url: `${baseUrl}/games/${encodeURIComponent(String(g.slug))}`,
            lastModified: toValidDate(g.updated_at, now),
            changeFrequency: "weekly",
            priority: 0.75,
          });
        }
        if (dynamicGames.length > 0) {
          gameRoutes = dynamicGames;
        }
      }

      if (
        articlesRes.status === "fulfilled" &&
        !articlesRes.value.error &&
        Array.isArray(articlesRes.value.data)
      ) {
        for (const a of articlesRes.value.data) {
          if (!a?.slug) continue;
          newsRoutes.push({
            url: `${baseUrl}/news/${encodeURIComponent(String(a.slug))}`,
            lastModified: toValidDate(a.updated_at || a.published_at, now),
            changeFrequency: "weekly",
            priority: 0.75,
          });
        }
      }

      if (
        tournamentsRes.status === "fulfilled" &&
        !tournamentsRes.value.error &&
        Array.isArray(tournamentsRes.value.data)
      ) {
        for (const t of tournamentsRes.value.data) {
          if (!t?.id) continue;
          tournamentRoutes.push({
            url: `${baseUrl}/tournaments/${encodeURIComponent(String(t.id))}`,
            lastModified: toValidDate(t.updated_at || t.start_at, now),
            changeFrequency: "daily",
            priority: 0.8,
          });
        }
      }

      if (
        profilesRes.status === "fulfilled" &&
        !profilesRes.value.error &&
        Array.isArray(profilesRes.value.data)
      ) {
        for (const p of profilesRes.value.data) {
          const entityType = String(p?.entity_type || "");
          const slug = String(p?.slug || "");
          if (!slug || !ALLOWED_ENTITY_ROUTES.has(entityType)) continue;
          profileRoutes.push({
            url: `${baseUrl}/${entityType}/${encodeURIComponent(slug)}`,
            lastModified: toValidDate(p.updated_at || p.created_at, now),
            changeFrequency: "weekly",
            priority: 0.7,
          });
        }
      }
    } catch {
      // Graceful fallback to static, region, and default game routes if DB is unreachable during build
    }
  }

  const allEntries = [
    ...staticRoutes,
    ...regionRoutes,
    ...gameRoutes,
    ...newsRoutes,
    ...tournamentRoutes,
    ...profileRoutes,
  ];

  const deduped: MetadataRoute.Sitemap = [];
  const seenUrls = new Set<string>();
  for (const entry of allEntries) {
    if (seenUrls.has(entry.url)) continue;
    seenUrls.add(entry.url);
    deduped.push(entry);
  }

  return deduped;
}
