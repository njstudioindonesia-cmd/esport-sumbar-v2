import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicProfileBySlug } from "@/lib/services/public-profiles";
import { listPublicTournaments } from "@/lib/services/tournaments";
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
      title: "Event Organizer Tidak Ditemukan",
      description: "Profil penyelenggara turnamen tidak ditemukan di ESPORT SUMBAR.",
      robots: { index: false, follow: false },
    };
  }

  const title = `${profile.displayName} - Event Organizer`;
  const description =
    profile.bio ||
    `Profil Event Organizer resmi ${profile.displayName} dari wilayah ${profile.regionName}, Sumatera Barat.`;
  const ogImage = profile.avatarUrl || "/brand/og-image.png";

  return {
    title,
    description,
    alternates: {
      canonical: `/organizer/${profile.slug}`,
    },
    openGraph: {
      title,
      description,
      url: `/organizer/${profile.slug}`,
      images: [ogImage],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function OrganizerProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
  const profile = await getPublicProfileBySlug(slug, authData?.user?.id);

  if (!profile) {
    notFound();
  }

  const hostedTournaments = await listPublicTournaments({
    organizerProfileId: profile.id,
    limit: 20,
  });

  const siteUrl = BRAND_CONTACT.siteUrl.replace(/\/$/, "");
  const eoJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Organization",
    name: profile.displayName,
    identifier: profile.esportId,
    url: `${siteUrl}/organizer/${profile.slug}`,
    description:
      profile.bio ||
      `Penyelenggara turnamen esport resmi di ${profile.regionName}, Sumatera Barat.`,
    ...(profile.avatarUrl ? { logo: profile.avatarUrl, image: profile.avatarUrl } : {}),
    areaServed: `${profile.regionName}, Sumatera Barat, Indonesia`,
  }).replace(/</g, "\\u003c");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: eoJsonLd }}
      />
      <EntityProfileDispatcher
        profile={profile}
        hostedTournaments={hostedTournaments}
      />
    </>
  );
}
