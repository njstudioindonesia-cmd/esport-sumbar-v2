import React from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { RegionDetailClient, type RegionViewerState } from "@/components/regions/RegionDetailClient";
import { REGIONS_DETAIL } from "@/data/regions";
import { getPublicProfilesList } from "@/lib/services/public-profiles";
import { getLatestArticles } from "@/lib/services/news";
import { getRegionMapStats, type RegionMapStat } from "@/lib/services/stats";
import { listPublicTournaments } from "@/lib/services/tournaments";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { safeAsync } from "@/lib/resilience/safe-async";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export function generateStaticParams() {
  return REGIONS_DETAIL.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const region = REGIONS_DETAIL.find((r) => r.slug === slug);
  if (!region) {
    return {
      title: "Wilayah Tidak Ditemukan",
      robots: { index: false, follow: false },
    };
  }
  const title = `${region.name} (${region.code}) - Direktori Esport`;
  return {
    title,
    description: region.description,
    alternates: {
      canonical: `/regions/${region.slug}`,
    },
    openGraph: {
      title,
      description: region.description,
      url: `/regions/${region.slug}`,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: region.description,
    },
  };
}

async function resolveRegionViewer(): Promise<RegionViewerState> {
  try {
    const cookieStore = await cookies();
    const hasAuthCookie = cookieStore
      .getAll()
      .some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token") && c.value.length > 10);
    if (!hasAuthCookie) {
      return { isAuthenticated: false, hasProfile: false, hasOrganizerProfile: false };
    }

    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) {
      return { isAuthenticated: false, hasProfile: false, hasOrganizerProfile: false };
    }

    const managed = await getManagedProfilesForAccount(authData.user.id);
    return {
      isAuthenticated: true,
      hasProfile: managed.length > 0,
      hasOrganizerProfile: managed.some((p) => p.entityType === "organizer"),
      primaryProfileName: managed[0]?.displayName || null,
    };
  } catch {
    return { isAuthenticated: false, hasProfile: false, hasOrganizerProfile: false };
  }
}

export default async function RegionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ type?: string }>;
}) {
  const [{ slug }, resolvedSearchParams] = await Promise.all([params, searchParams]);
  const region = REGIONS_DETAIL.find((r) => r.slug === slug);

  if (!region) {
    notFound();
  }

  const fallbackStat: RegionMapStat = {
    regionId: region.id,
    regionName: region.name,
    regionCode: region.code,
    regionSlug: region.slug,
    type: region.type,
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

  const [allMapStats, profilesResult, allTournaments, localNews, viewerState] = await Promise.all([
    safeAsync(() => getRegionMapStats(), {}, `RegionDetail.mapStats:${region.code}`, 5000),
    safeAsync(
      () => getPublicProfilesList({ regionCode: region.code, limit: 48 }),
      { profiles: [], total: 0, page: 1, limit: 48, totalPages: 0 },
      `RegionDetail.profiles:${region.code}`,
      5000
    ),
    safeAsync(
      () => listPublicTournaments({ limit: 30 }),
      [],
      `RegionDetail.tournaments:${region.code}`,
      5000
    ),
    safeAsync(
      () => getLatestArticles({ regionId: region.id, limit: 4 }),
      [],
      `RegionDetail.news:${region.code}`,
      4500
    ),
    safeAsync(
      () => resolveRegionViewer(),
      { isAuthenticated: false, hasProfile: false, hasOrganizerProfile: false },
      `RegionDetail.viewer:${region.code}`,
      4000
    ),
  ]);

  const regionStat = allMapStats[region.code] || fallbackStat;

  const cleanRegionKeyword = region.name
    .toLowerCase()
    .replace(/^kab\.\s*|^kota\s*/i, "")
    .trim();

  const localTournaments = allTournaments
    .filter(
      (t) =>
        t.regionId === region.id ||
        t.regionId === regionStat.regionId ||
        (cleanRegionKeyword.length > 2 &&
          t.regionName.toLowerCase().includes(cleanRegionKeyword))
    )
    .slice(0, 6);

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans overflow-x-clip">
      <Navbar />

      <main className="flex-1 pb-16 lg:pb-0">
        <RegionDetailClient
          region={region}
          regionStat={regionStat}
          profiles={profilesResult.profiles}
          tournaments={localTournaments}
          localNews={localNews}
          initialTypeFilter={resolvedSearchParams?.type}
          viewerState={viewerState}
        />
      </main>

      <Footer />
    </div>
  );
}
