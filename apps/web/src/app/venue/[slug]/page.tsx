import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getPublicProfileBySlug } from "@/lib/services/public-profiles";
import { getPublicVenueZones } from "@/lib/services/venue-booking";
import { createClient } from "@/lib/supabase/server";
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
      title: "Venue Tidak Ditemukan | ESPORT SUMBAR™",
      description: "Venue gaming tidak ditemukan di pangkalan data ESPORT SUMBAR™.",
    };
  }

  const title = `${profile.displayName} | Gaming Venue Sumbar`;
  const description = profile.bio || `Fasilitas gaming dan arena esport ${profile.displayName} di ${profile.regionName}.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: profile.avatarUrl ? [profile.avatarUrl] : [],
      type: "profile",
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
    return (
      <div className="min-h-screen bg-[#05051A] text-white flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-xl font-heading font-black text-[#D4AF37] mb-2">
          Venue Tidak Ditemukan
        </h1>
        <p className="text-xs text-white/50 mb-5 max-w-sm">
          Venue gaming tidak terdaftar atau belum dipublikasikan.
        </p>
        <Link
          href="/venues"
          className="px-5 py-2.5 rounded-full bg-[#161A24] border border-white/10 text-white font-heading font-bold text-xs uppercase hover:bg-white/10 transition-colors"
        >
          Lihat Direktori Venue
        </Link>
      </div>
    );
  }

  const venueZones = await getPublicVenueZones(profile.id).catch(() => []);
  const enrichedProfile = {
    ...profile,
    attributes: {
      ...(profile.attributes || {}),
      __venueZones: venueZones,
    },
  };

  return <EntityProfileDispatcher profile={enrichedProfile} />;
}
