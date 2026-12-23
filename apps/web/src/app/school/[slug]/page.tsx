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
      title: "Sekolah Tidak Ditemukan",
      description: "Ekskul esport sekolah tidak ditemukan di pangkalan data ESPORT SUMBAR.",
      robots: { index: false, follow: false },
    };
  }

  const title = `${profile.displayName} - Ekskul Esport Sekolah`;
  const description =
    profile.bio ||
    `Ekskul pembinaan esport pelajar ${profile.displayName} wilayah ${profile.regionName}, Sumatera Barat.`;
  const ogImage = profile.avatarUrl || "/brand/og-image.png";

  return {
    title,
    description,
    alternates: {
      canonical: `/school/${profile.slug}`,
    },
    openGraph: {
      title,
      description,
      url: `/school/${profile.slug}`,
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

export default async function SchoolProfilePage({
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
  const schoolJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: profile.displayName,
    identifier: profile.esportId,
    url: `${siteUrl}/school/${profile.slug}`,
    description:
      profile.bio ||
      `Ekskul pembinaan esport pelajar di ${profile.regionName}, Sumatera Barat.`,
    ...(profile.avatarUrl ? { logo: profile.avatarUrl, image: profile.avatarUrl } : {}),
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
        dangerouslySetInnerHTML={{ __html: schoolJsonLd }}
      />
      <EntityProfileDispatcher profile={profile} />
    </>
  );
}
