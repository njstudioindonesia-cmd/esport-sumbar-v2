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
      title: "Pelatih Tidak Ditemukan",
      description: "Profil pelatih tidak ditemukan di pangkalan data ESPORT SUMBAR.",
      robots: { index: false, follow: false },
    };
  }

  const title = `${profile.displayName}${profile.ign ? ` (@${profile.ign})` : ""} - Pelatih Esport`;
  const description =
    profile.bio ||
    `Profil pelatih esport ${profile.displayName} dari wilayah ${profile.regionName} di ESPORT SUMBAR.`;
  const ogImage = profile.avatarUrl || "/brand/og-image.png";

  return {
    title,
    description,
    alternates: {
      canonical: `/coach/${profile.slug}`,
    },
    openGraph: {
      title,
      description,
      url: `/coach/${profile.slug}`,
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

export default async function CoachProfilePage({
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
  const coachJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.displayName,
    ...(profile.ign ? { alternateName: profile.ign } : {}),
    identifier: profile.esportId,
    url: `${siteUrl}/coach/${profile.slug}`,
    description:
      profile.bio ||
      `Pelatih esport terdaftar dari ${profile.regionName} di ekosistem ESPORT SUMBAR.`,
    ...(profile.avatarUrl ? { image: profile.avatarUrl } : {}),
    jobTitle: profile.roleName ? `Pelatih Esport (${profile.roleName})` : "Pelatih Esport",
    homeLocation: {
      "@type": "Place",
      name: `${profile.regionName}, Sumatera Barat, Indonesia`,
    },
  }).replace(/</g, "\\u003c");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: coachJsonLd }}
      />
      <EntityProfileDispatcher profile={profile} />
    </>
  );
}
