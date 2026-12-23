import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { createClient } from "@/lib/supabase/server";
import { getTournamentDetail } from "@/lib/services/tournaments";
import {
  getManagedProfilesForAccount,
  type ManagedProfileSummary,
} from "@/lib/services/managed-profiles";
import { getPublicProfileRelations } from "@/lib/services/relations";
import { BRAND_CONTACT } from "@/lib/config/brand-contact";
import { TournamentDetailView } from "@/components/tournaments/TournamentDetailView";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const tournament = await getTournamentDetail(id);

  if (!tournament) {
    return {
      title: "Turnamen Tidak Ditemukan",
      description: "Turnamen esport tidak ditemukan di pangkalan data ESPORT SUMBAR.",
      robots: { index: false, follow: false },
    };
  }

  const title = `${tournament.title} (${tournament.gameShort})`;
  const prizeLabel =
    tournament.prizePoolIdr > 0
      ? `Total hadiah Rp ${tournament.prizePoolIdr.toLocaleString("id-ID")}. `
      : "";
  const description =
    tournament.description?.trim().slice(0, 160) ||
    `${prizeLabel}Turnamen resmi ${tournament.gameName} di ${tournament.regionName} oleh ${tournament.organizer.displayName} pada ekosistem ESPORT SUMBAR.`;
  const ogImage = tournament.bannerUrl || "/brand/og-image.png";

  return {
    title,
    description,
    alternates: {
      canonical: `/tournaments/${tournament.id}`,
    },
    openGraph: {
      title,
      description,
      url: `/tournaments/${tournament.id}`,
      type: "website",
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function TournamentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
  const currentUserId = auth?.user?.id;

  const tournament = await getTournamentDetail(id, currentUserId);
  if (!tournament) {
    notFound();
  }

  let eligibleProfiles: ManagedProfileSummary[] = [];
  const teamRosters: Record<
    string,
    {
      teamProfileId: string;
      players: Array<{ id: string; displayName: string; ign: string | null }>;
      coaches: Array<{ id: string; displayName: string; ign: string | null }>;
    }
  > = {};

  if (currentUserId) {
    const managed = await getManagedProfilesForAccount(currentUserId);
    eligibleProfiles = managed.filter((p) =>
      tournament.entryType === "solo" ? p.entityType === "player" : p.entityType === "team"
    );

    if (tournament.entryType !== "solo") {
      await Promise.all(
        eligibleProfiles.map(async (team) => {
          try {
            const rels = await getPublicProfileRelations(team.id);
            const flat = Object.values(rels).flat();
            teamRosters[team.id] = {
              teamProfileId: team.id,
              players: flat
                .filter(
                  (r) => r.relationType === "anggota" && r.otherProfile.entityType === "player"
                )
                .map((r) => ({
                  id: r.otherProfile.id,
                  displayName: r.otherProfile.displayName,
                  ign: r.otherProfile.ign || null,
                })),
              coaches: flat
                .filter(
                  (r) => r.relationType === "pelatih" && r.otherProfile.entityType === "coach"
                )
                .map((r) => ({
                  id: r.otherProfile.id,
                  displayName: r.otherProfile.displayName,
                  ign: r.otherProfile.ign || null,
                })),
            };
          } catch {
            teamRosters[team.id] = { teamProfileId: team.id, players: [], coaches: [] };
          }
        })
      );
    }
  }

  const siteUrl = BRAND_CONTACT.siteUrl.replace(/\/$/, "");
  const tournamentUrl = `${siteUrl}/tournaments/${tournament.id}`;
  const eventAttendanceMode =
    tournament.mode === "offline"
      ? "https://schema.org/OfflineEventAttendanceMode"
      : tournament.mode === "online"
      ? "https://schema.org/OnlineEventAttendanceMode"
      : "https://schema.org/MixedEventAttendanceMode";

  const sportsEventJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: tournament.title,
    description:
      tournament.description ||
      `Turnamen resmi ${tournament.gameName} (${tournament.regionName}) oleh ${tournament.organizer.displayName}.`,
    url: tournamentUrl,
    image: tournament.bannerUrl || `${siteUrl}/brand/og-image.png`,
    startDate: tournament.startAt,
    ...(tournament.endAt ? { endDate: tournament.endAt } : {}),
    eventAttendanceMode,
    eventStatus:
      tournament.status === "cancelled"
        ? "https://schema.org/EventCancelled"
        : "https://schema.org/EventScheduled",
    sport: tournament.gameName,
    location:
      tournament.mode === "online"
        ? {
            "@type": "VirtualLocation",
            url: tournamentUrl,
          }
        : {
            "@type": "Place",
            name: tournament.venueName || tournament.regionName,
            address: {
              "@type": "PostalAddress",
              addressRegion: "Sumatera Barat",
              addressCountry: "ID",
              addressLocality: tournament.regionName,
            },
          },
    organizer: {
      "@type": "Organization",
      name: tournament.organizer.displayName,
      ...(tournament.organizer.slug
        ? { url: `${siteUrl}/organizer/${tournament.organizer.slug}` }
        : {}),
    },
    offers: {
      "@type": "Offer",
      price: tournament.entryFeeIdr,
      priceCurrency: "IDR",
      url: tournamentUrl,
      availability:
        tournament.status === "registration_open"
          ? "https://schema.org/InStock"
          : "https://schema.org/SoldOut",
    },
  }).replace(/</g, "\\u003c");

  return (
    <div className="min-h-screen bg-[#060814] text-[#F5F7FF] flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: sportsEventJsonLd }}
      />
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 lg:pb-16">
        <TournamentDetailView
          tournament={tournament}
          eligibleProfiles={eligibleProfiles}
          teamRosters={teamRosters}
          isAuthenticated={Boolean(currentUserId)}
        />
      </main>
      <Footer />
    </div>
  );
}
