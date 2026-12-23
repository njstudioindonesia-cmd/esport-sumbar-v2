import React from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import {
  getPlatformStats,
  getRegionMapStats,
  type PlatformStats,
  type RegionMapStat,
} from "@/lib/services/stats";
import { getLatestArticles } from "@/lib/services/news";
import {
  getPublicProfilesList,
  getPublicProfileBySlug,
  type UnifiedProfileDetail,
} from "@/lib/services/public-profiles";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { getContentBlocks } from "@/lib/services/cms";
import { getActiveAdsByPlacement, getActiveSponsorLogos } from "@/lib/services/ads";
import { listPublicTournaments } from "@/lib/services/tournaments";
import { getLiveRatingLeaderboard } from "@/lib/services/ratings";
import { getGamesCatalog } from "@/lib/services/games";
import { OFFICIAL_GAMES } from "@/data/games";
import { safeAsync } from "@/lib/resilience/safe-async";
import { HomePageClient, type HomeAuthViewer } from "@/components/home/HomePageClient";
import { createClient } from "@/lib/supabase/server";
import { REGIONS_DETAIL } from "@/data/regions";
import type { RarityTier, VerificationStatus } from "@/lib/supabase/database.types";

export const metadata: Metadata = {
  title: {
    absolute: "ESPORT SUMBAR | Ekosistem, Turnamen & Rating Esport Sumatera Barat",
  },
  description:
    "Platform pusat data, kartu identitas digital resmi (ESPORT ID), penyelenggaraan turnamen Event Organizer, dan sistem rating ESBR V2 untuk 19 kota dan kabupaten Sumatera Barat.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "ESPORT SUMBAR | Ekosistem, Turnamen & Rating Esport Sumatera Barat",
    description:
      "Terbitkan kartu identitas ESPORT ID, jelajahi 8 entitas ekosistem, ikuti turnamen resmi, dan pantau papan peringkat ESBR V2 Sumatera Barat.",
    url: "/",
    type: "website",
    images: [
      {
        url: "/brand/og-image.png",
        width: 1200,
        height: 630,
        alt: "ESPORT SUMBAR - Ekosistem, Turnamen & Rating Esport Sumatera Barat",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ESPORT SUMBAR | Ekosistem, Turnamen & Rating Esport Sumatera Barat",
    description:
      "Pusat kartu identitas ESPORT ID, turnamen Event Organizer, dan sistem rating ESBR V2 Sumatera Barat.",
    images: ["/brand/og-image.png"],
  },
};

const FALLBACK_STATS: PlatformStats = {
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

const GUEST_AUTH_VIEWER: HomeAuthViewer = {
  isAuthenticated: false,
  email: null,
  primaryProfile: null,
  managedProfilesCount: 0,
  hasOrganizerProfile: false,
  hasTeamProfile: false,
  ownedEntityTypes: [],
};

async function resolveHomeAuthViewer(): Promise<HomeAuthViewer> {
  try {
    const cookieStore = await cookies();
    const hasAuthCookie = cookieStore
      .getAll()
      .some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token") && c.value.length > 10);
    if (!hasAuthCookie) return GUEST_AUTH_VIEWER;

    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) return GUEST_AUTH_VIEWER;

    const managed = await getManagedProfilesForAccount(authData.user.id);
    const hasOrganizerProfile = managed.some((p) => p.entityType === "organizer");
    const hasTeamProfile = managed.some((p) => p.entityType === "team");
    const ownedEntityTypes = Array.from(new Set(managed.map((p) => p.entityType)));

    let primaryProfile: UnifiedProfileDetail | null = null;

    if (managed.length > 0) {
      const primary = managed[0];
      primaryProfile = primary.slug
        ? await getPublicProfileBySlug(primary.slug, authData.user.id)
        : null;

      // Fallback safely from managed profile summary (e.g. newly registered or pending org profile)
      if (!primaryProfile) {
        const reg = REGIONS_DETAIL.find((r) => r.id === primary.regionId);
        primaryProfile = {
          id: primary.id,
          accountId: primary.accountId,
          entityType: primary.entityType,
          esportId: primary.esportId,
          slug: primary.slug,
          displayName: primary.displayName,
          ign: primary.ign,
          regionId: primary.regionId,
          regionName: reg?.name || "Sumatera Barat",
          regionCode: reg?.code || "SB",
          regionType: reg?.type,
          mainGameId: primary.mainGameId,
          avatarUrl: primary.avatarUrl,
          approvalStatus: primary.approvalStatus,
          attributes: {},
          visibility: {},
          verificationStatus: primary.verificationStatus as VerificationStatus,
          rarityTier: primary.rarityTier as RarityTier,
          specialCardType: primary.specialCardType,
          specialCardLabel: primary.specialCardLabel,
          specialCardGrantedAt: primary.specialCardGrantedAt,
          completenessScore: primary.completenessScore,
          isDemo: false,
          createdAt: new Date().toISOString(),
          isOwner: primary.managerRole === "owner",
        };
      }
    }

    return {
      isAuthenticated: true,
      email: authData.user.email || null,
      primaryProfile,
      managedProfilesCount: managed.length,
      hasOrganizerProfile,
      hasTeamProfile,
      ownedEntityTypes,
    };
  } catch {
    return GUEST_AUTH_VIEWER;
  }
}

export default async function HomePage() {
  // Strict per-domain fault isolation: an error or timeout in ANY single module
  // (tournaments, ads, sponsors, news, leaderboard, mapStats, CMS) NEVER crashes the Home Page
  const [
    stats,
    mapStats,
    articles,
    allProfilesResult,
    sponsors,
    premiumAds,
    standardAds,
    homeBlocks,
    authViewer,
    tournaments,
    topRatedPlayers,
    activeGames,
  ] = await Promise.all([
    safeAsync(() => getPlatformStats(), FALLBACK_STATS, "Home.stats", 5000),
    safeAsync<Record<string, RegionMapStat>>(() => getRegionMapStats(), {}, "Home.mapStats", 5000),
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
    safeAsync(() => resolveHomeAuthViewer(), GUEST_AUTH_VIEWER, "Home.authViewer", 4500),
    safeAsync(() => listPublicTournaments({ limit: 4 }), [], "Home.tournaments", 5000),
    safeAsync(
      () => getLiveRatingLeaderboard({ entityType: "player", limit: 5 }),
      [],
      "Home.leaderboard",
      5000
    ),
    safeAsync(() => getGamesCatalog(), OFFICIAL_GAMES, "Home.games", 4000),
  ]);

  const heroBlock = homeBlocks.find((b) => b.slot === "hero") || null;

  return (
    <HomePageClient
      stats={stats}
      mapStats={mapStats}
      articles={articles}
      profiles={allProfilesResult.profiles}
      sponsors={sponsors}
      premiumAds={premiumAds}
      standardAds={standardAds}
      heroBlock={heroBlock}
      authViewer={authViewer}
      initialMyProfile={authViewer.primaryProfile}
      tournaments={tournaments}
      topRatedPlayers={topRatedPlayers}
      games={activeGames}
    />
  );
}
