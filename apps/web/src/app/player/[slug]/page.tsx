import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getPublicProfileBySlug } from "@/lib/services/public-profiles";
import {
  createEmptySocialSnapshot,
  getProfileSocialSnapshot,
} from "@/lib/services/social";
import { safeAsync } from "@/lib/resilience/safe-async";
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
      title: "Atlet Tidak Ditemukan",
      description: "Profil atlet tidak ditemukan di pangkalan data ESPORT SUMBAR.",
    };
  }

  const title = `${profile.displayName} ${profile.ign ? `(@${profile.ign})` : ""} - Atlet`;
  const description = profile.bio || `Kartu profil atlet digital ${profile.displayName} dari wilayah ${profile.regionName}.`;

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
    return (
      <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-xl font-heading font-black text-[#D8A93A] mb-2">
          Atlet Tidak Ditemukan
        </h1>
        <p className="text-xs text-white/60 mb-5 max-w-sm">
          Profil atlet tidak terdaftar atau belum dipublikasikan.
        </p>
        <Link
          href="/players"
          className="px-5 py-2.5 rounded-lg bg-[#D91147] text-white font-heading font-bold text-xs uppercase hover:bg-[#B80D3B] transition-colors"
        >
          Lihat Direktori Atlet
        </Link>
      </div>
    );
  }

  const initialSocial = await safeAsync(
    () => getProfileSocialSnapshot(profile.id, authUserId),
    createEmptySocialSnapshot(profile.id),
    `PlayerProfilePage.social(${profile.id})`,
    4500
  );

  return <EntityProfileDispatcher profile={profile} initialSocial={initialSocial} />;
}
