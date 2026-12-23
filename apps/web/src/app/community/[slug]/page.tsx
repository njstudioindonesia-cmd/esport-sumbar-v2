import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicProfileBySlug } from "@/lib/services/public-profiles";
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
      title: "Komunitas Tidak Ditemukan",
      description: "Komunitas esport tidak ditemukan di pangkalan data ESPORT SUMBAR.",
      robots: { index: false, follow: false },
    };
  }

  const title = `${profile.displayName} - Komunitas Esport`;
  const description =
    profile.bio ||
    `Profil komunitas esport ${profile.displayName} di wilayah ${profile.regionName}, Sumatera Barat.`;
  const ogImage = profile.avatarUrl || "/brand/og-image.png";

  return {
    title,
    description,
    alternates: {
      canonical: `/community/${profile.slug}`,
    },
    openGraph: {
      title,
      description,
      url: `/community/${profile.slug}`,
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

export default async function CommunityProfilePage({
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

  const siteUrl = BRAND_CONTACT.siteUrl.replace(/\/$/, "");
  const orgJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Organization",
    name: profile.displayName,
    identifier: profile.esportId,
    url: `${siteUrl}/community/${profile.slug}`,
    description:
      profile.bio ||
      `Komunitas esport terdaftar di ${profile.regionName}, Sumatera Barat.`,
    ...(profile.avatarUrl ? { logo: profile.avatarUrl, image: profile.avatarUrl } : {}),
    areaServed: `${profile.regionName}, Sumatera Barat, Indonesia`,
  }).replace(/</g, "\\u003c");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: orgJsonLd }}
      />
      <EntityProfileDispatcher profile={profile} />
    </>
  );
}
