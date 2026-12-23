import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicProfileBySlug } from "@/lib/services/public-profiles";
import { getPublicVenueZones } from "@/lib/services/venue-booking";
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
      title: "Venue Tidak Ditemukan",
      description: "Venue gaming tidak ditemukan di pangkalan data ESPORT SUMBAR.",
      robots: { index: false, follow: false },
    };
  }

  const title = `${profile.displayName} - Gaming Venue & iCafe`;
  const description =
    profile.bio ||
    `Fasilitas gaming, PC rental, iCafe, dan arena esport ${profile.displayName} di ${profile.regionName}, Sumatera Barat.`;
  const ogImage = profile.coverUrl || profile.avatarUrl || "/brand/og-image.png";

  return {
    title,
    description,
    alternates: {
      canonical: `/venue/${profile.slug}`,
    },
    openGraph: {
      title,
      description,
      url: `/venue/${profile.slug}`,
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

export default async function VenueProfilePage({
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

  const venueZones = await getPublicVenueZones(profile.id).catch(() => []);
  const enrichedProfile = {
    ...profile,
    attributes: {
      ...(profile.attributes || {}),
      __venueZones: venueZones,
    },
  };

  const siteUrl = BRAND_CONTACT.siteUrl.replace(/\/$/, "");
  const localBusinessJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: profile.displayName,
    identifier: profile.esportId,
    url: `${siteUrl}/venue/${profile.slug}`,
    description:
      profile.bio ||
      `Venue gaming dan arena esport terdaftar di ${profile.regionName}, Sumatera Barat.`,
    ...(profile.coverUrl || profile.avatarUrl
      ? { image: profile.coverUrl || profile.avatarUrl }
      : {}),
    address: {
      "@type": "PostalAddress",
      addressLocality: profile.regionName,
      addressRegion: "Sumatera Barat",
      addressCountry: "ID",
    },
  }).replace(/</g, "\\u003c");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: localBusinessJsonLd }}
      />
      <EntityProfileDispatcher profile={enrichedProfile} />
    </>
  );
}
