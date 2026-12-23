import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicProfileBySlug } from "@/lib/services/public-profiles";
import {
  createEmptySocialSnapshot,
  getProfileSocialSnapshot,
} from "@/lib/services/social";
import { safeAsync } from "@/lib/resilience/safe-async";
import { createClient } from "@/lib/supabase/server";
import { BRAND_CONTACT } from "@/lib/config/brand-contact";
import { EntityProfileDispatcher } from "@/components/profile/EntityProfileDispatcher";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getPublicProfileBySlug(slug);

  if (!profile) {
    return {
      title: "Atlet Tidak Ditemukan",
      description: "Profil atlet tidak ditemukan di pangkalan data ESPORT SUMBAR.",
      robots: { index: false, follow: false },
    };
  }

  const title = `${profile.displayName}${profile.ign ? ` (@${profile.ign})` : ""} - Atlet Esport`;
  const description =
    profile.bio ||
    `Kartu identitas digital atlet ${profile.displayName}${profile.mainGameName ? ` (${profile.mainGameName})` : ""} dari ${profile.regionName} di ESPORT SUMBAR.`;
  const ogImage = profile.avatarUrl || "/brand/og-image.png";

  return {
    title,
    description,
    alternates: {
      canonical: `/player/${profile.slug}`,
    },
    openGraph: {
      title,
      description,
      url: `/player/${profile.slug}`,
      images: [ogImage],
      type: "profile",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function PlayerProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const authUserId = await safeAsync(
    async () => {
      const supabase = await createClient();
      const { data: authData } = await supabase.auth.getUser();
      return authData?.user?.id || undefined;
    },
    undefined,
    "PlayerProfilePage.auth"
  );
  const profile = await safeAsync(
    () => getPublicProfileBySlug(slug, authUserId),
    null,
    `PlayerProfilePage.profile(${slug})`
  );

  if (!profile) {
    notFound();
  }

  const initialSocial = await safeAsync(
    () => getProfileSocialSnapshot(profile.id, authUserId),
    createEmptySocialSnapshot(profile.id),
    `PlayerProfilePage.social(${profile.id})`,
    4500
  );

  const siteUrl = BRAND_CONTACT.siteUrl.replace(/\/$/, "");
  const personJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.displayName,
    ...(profile.ign ? { alternateName: profile.ign } : {}),
    identifier: profile.esportId,
    url: `${siteUrl}/player/${profile.slug}`,
    description:
      profile.bio ||
      `Atlet esport terdaftar dari ${profile.regionName} di ekosistem ESPORT SUMBAR.`,
    ...(profile.avatarUrl ? { image: profile.avatarUrl } : {}),
    jobTitle: profile.roleName ? `Atlet Esport (${profile.roleName})` : "Atlet Esport",
    homeLocation: {
      "@type": "Place",
      name: `${profile.regionName}, Sumatera Barat, Indonesia`,
    },
  }).replace(/</g, "\\u003c");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: personJsonLd }}
      />
      <EntityProfileDispatcher profile={profile} initialSocial={initialSocial} />
    </>
  );
}
