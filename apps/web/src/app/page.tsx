import React from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getPlatformStats } from "@/lib/services/stats";
import { getLatestArticles } from "@/lib/services/news";
import { getPublicProfilesList, getPublicProfileByAccountId } from "@/lib/services/public-profiles";
import { getContentBlocks } from "@/lib/services/cms";
import { getActiveAdsByPlacement, getActiveSponsorLogos } from "@/lib/services/ads";
import { listPublicTournaments } from "@/lib/services/tournaments";
import { getLiveRatingLeaderboard } from "@/lib/services/ratings";
import { HomePageClient } from "@/components/home/HomePageClient";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "ESPORT SUMBAR | Ekosistem, Turnamen & Rating Esport Sumatera Barat",
  description:
    "Platform pusat data, kartu kolektor ESPORT ID, penyelenggaraan turnamen Event Organizer, dan sistem rating OVR terhubung Sumatera Barat.",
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
    getPlatformStats(),
    getLatestArticles({ limit: 4 }),
    getPublicProfilesList({ limit: 8 }),
    getActiveSponsorLogos(),
    getActiveAdsByPlacement(["home_premium_prime", "home_top"]),
    getActiveAdsByPlacement(["home_standard_mid", "home_middle"]),
    getContentBlocks("home"),
    resolveOptionalMyProfile(),
    listPublicTournaments({ limit: 4 }),
    getLiveRatingLeaderboard({ entityType: "player", limit: 5 }),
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
