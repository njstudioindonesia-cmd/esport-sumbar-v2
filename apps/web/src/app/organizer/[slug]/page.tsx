import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getPublicProfileBySlug } from "@/lib/services/public-profiles";
import { listPublicTournaments } from "@/lib/services/tournaments";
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
      title: "Event Organizer Tidak Ditemukan",
      description: "Profil penyelenggara turnamen tidak ditemukan di ESPORT SUMBAR.",
    };
  }

  return {
    title: `${profile.displayName} | Event Organizer ESPORT SUMBAR`,
    description:
      profile.bio ||
      `Profil Event Organizer resmi ${profile.displayName} dari wilayah ${profile.regionName}.`,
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
    return (
      <div className="min-h-screen bg-[#060814] text-white flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-heading font-extrabold text-[#F7D774] mb-2">
          Event Organizer Tidak Ditemukan
        </h1>
        <p className="text-xs text-[#94A3B8] mb-5 max-w-sm">
          Profil penyelenggara turnamen ini tidak terdaftar atau belum dipublikasikan.
        </p>
        <Link
          href="/tournaments"
          className="px-5 py-2.5 rounded-xl bg-[#D91147] text-white font-bold text-xs"
        >
          Lihat Daftar Turnamen
        </Link>
      </div>
    );
  }

  const hostedTournaments = await listPublicTournaments({
    organizerProfileId: profile.id,
    limit: 20,
  });

  return (
    <EntityProfileDispatcher
      profile={profile}
      hostedTournaments={hostedTournaments}
    />
  );
}
