import React from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getPlatformStats, type PlatformStats } from "@/lib/services/stats";
import { getLatestArticles } from "@/lib/services/news";
import { getPublicProfilesList, getPublicProfileByAccountId } from "@/lib/services/public-profiles";
import { getContentBlocks } from "@/lib/services/cms";
import { getActiveAdsByPlacement, getActiveSponsorLogos } from "@/lib/services/ads";
import { listPublicTournaments } from "@/lib/services/tournaments";
import { getLiveRatingLeaderboard } from "@/lib/services/ratings";
import { safeAsync } from "@/lib/resilience/safe-async";
import { HomePageClient } from "@/components/home/HomePageClient";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "ESPORT SUMBAR | Ekosistem, Turnamen & Rating Esport Sumatera Barat",
  description:
    "Platform pusat data, kartu kolektor ESPORT ID, penyelenggaraan turnamen Event Organizer, dan sistem rating OVR terhubung Sumatera Barat.",
};

const FALLBACK_STATS: PlatformStats = {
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

async function resolveOptionalMyProfile() {
  try {
    const cookieStore = await cookies();
    const hasAuthCookie = cookieStore
      .getAll()
      .some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token") && c.value.length > 10);
    if (!hasAuthCookie) return null;

    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) return null;
    return await getPublicProfileByAccountId(authData.user.id);
  } catch {
    return null;
  }
}

export default async function HomePage() {
  // Strict per-domain fault isolation: an error or timeout in ANY single module
  // (tournaments, ads, sponsors, news, leaderboard, CMS) NEVER crashes the Home Page!
  const [
    stats,
    articles,
    allProfilesResult,
    sponsors,
    premiumAds,
    standardAds,
    homeBlocks,
    myProfile,
    tournaments,
    topRatedPlayers,
  ] = await Promise.all([
    safeAsync(() => getPlatformStats(), FALLBACK_STATS, "Home.stats", 5000),
    safeAsync(() => getLatestArticles({ limit: 4 }), [], "Home.articles", 5000),
    safeAsync(
      () => getPublicProfilesList({ limit: 8 }),
      { profiles: [], total: 0, page: 1, limit: 8, totalPages: 0 },
      "Home.profiles",
      5000
    ),
    safeAsync(() => getActiveSponsorLogos(), [], "Home.sponsors", 4500),
    safeAsync(
      () => getActiveAdsByPlacement(["home_premium_prime", "home_top"]),
      [],
      "Home.premiumAds",
      4500
    ),
    safeAsync(
      () => getActiveAdsByPlacement(["home_standard_mid", "home_middle"]),
      [],
      "Home.standardAds",
      4500
    ),
    safeAsync(() => getContentBlocks("home"), [], "Home.blocks", 4500),
    safeAsync(() => resolveOptionalMyProfile(), null, "Home.myProfile", 4000),
    safeAsync(() => listPublicTournaments({ limit: 4 }), [], "Home.tournaments", 5000),
    safeAsync(
      () => getLiveRatingLeaderboard({ entityType: "player", limit: 5 }),
      [],
      "Home.leaderboard",
      5000
    ),
  ]);

  const heroBlock = homeBlocks.find((b) => b.slot === "hero") || null;

  return (
    <HomePageClient
      stats={stats}
      articles={articles}
      profiles={allProfilesResult.profiles}
      sponsors={sponsors}
      premiumAds={premiumAds}
      standardAds={standardAds}
      heroBlock={heroBlock}
      initialMyProfile={myProfile}
      tournaments={tournaments}
      topRatedPlayers={topRatedPlayers}
    />
  );
}
