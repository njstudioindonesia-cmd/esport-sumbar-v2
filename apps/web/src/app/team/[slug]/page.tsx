import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getPublicProfileBySlug,
  getSiblingTeamDivisions,
} from "@/lib/services/public-profiles";
import { createClient } from "@/lib/supabase/server";
import { EntityProfileDispatcher } from "@/components/profile/EntityProfileDispatcher";

export const instant = false;

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://esport-sumbar-v2.vercel.app"
).replace(/\/$/, "");

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getPublicProfileBySlug(slug);

  if (!profile || profile.entityType !== "team") {
    return {
      title: "Tim Tidak Ditemukan",
      description: "Profil tim tidak ditemukan di pangkalan data ESPORT SUMBAR.",
      robots: { index: false, follow: false },
    };
  }

  const gameLabel =
    profile.mainGameName ||
    (profile.attributes?.game_division as string) ||
    "Esport";
  const title = `${profile.displayName} (Divisi ${gameLabel}) - Tim Esport ${profile.regionName}`;
  const description =
    profile.bio ||
    `Profil resmi tim esport ${profile.displayName} divisi ${gameLabel} wilayah ${profile.regionName} di ESPORT SUMBAR. Lihat kartu Marawa, roster aktif, dan rating ESBR OVR independen.`;
  const canonicalPath = `/team/${profile.slug}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: `${profile.displayName} (Divisi ${gameLabel})`,
      description,
      url: `${SITE_URL}${canonicalPath}`,
      images: profile.avatarUrl ? [profile.avatarUrl] : [],
      type: "profile",
    },
  };
}

export default async function TeamProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: authData } = await supabase.auth
    .getUser()
    .catch(() => ({ data: { user: null } }));
  const profile = await getPublicProfileBySlug(slug, authData?.user?.id);

  if (!profile || profile.entityType !== "team") {
    notFound();
  }

  const siblingDivisions = await getSiblingTeamDivisions(
    profile.teamGroupId || profile.id,
    profile.id
  );

  const enrichedProfile = {
    ...profile,
    siblingDivisions,
  };

  const gameLabel =
    profile.mainGameName ||
    (profile.attributes?.game_division as string) ||
    "Esport";
  const rosterPlayers = (profile.groupedRelations?.anggota || [])
    .filter((rel) => rel.otherProfile.entityType === "player")
    .map((rel) => ({
      "@type": "Person",
      name: rel.otherProfile.displayName,
      alternateName: rel.otherProfile.ign || undefined,
      url: `${SITE_URL}/player/${rel.otherProfile.slug}`,
    }));

  const sportsTeamJsonLd = {
    "@context": "https://schema.org",
    "@type": "SportsTeam",
    name: `${profile.displayName} (${gameLabel})`,
    alternateName: profile.displayName,
    sport: gameLabel,
    url: `${SITE_URL}/team/${profile.slug}`,
    identifier: profile.esportId,
    logo: profile.avatarUrl || undefined,
    image: profile.avatarUrl || undefined,
    description:
      profile.bio ||
      `Tim esport ${profile.displayName} divisi ${gameLabel} dari ${profile.regionName}, Sumatera Barat.`,
    location: {
      "@type": "Place",
      name: `${profile.regionName}, Sumatera Barat`,
      address: {
        "@type": "PostalAddress",
        addressLocality: profile.regionName,
        addressRegion: "Sumatera Barat",
        addressCountry: "ID",
      },
    },
    ...(rosterPlayers.length > 0 ? { member: rosterPlayers } : {}),
  };

  const serializedJsonLd = JSON.stringify(sportsTeamJsonLd).replace(
    /</g,
    "\\u003c"
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializedJsonLd }}
      />
      <EntityProfileDispatcher profile={enrichedProfile} />
    </>
  );
}
