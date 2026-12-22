import React from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LifecycleProgressStrip } from "@/components/journey/LifecycleProgressStrip";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { getUserEcosystem } from "@/lib/services/relations";
import { OFFICIAL_GAMES } from "@/data/games";
import { REGIONS_DETAIL } from "@/data/regions";
import {
  ProfileEditStudio,
  type ProfileEditStudioInitialData,
} from "@/components/profile/ProfileEditStudio";

export const metadata: Metadata = {
  title: "Studio Edit Profil & Sampul | ESPORT SUMBAR",
  description:
    "Perbarui foto sampul, foto profil, tagline, bio, cabang game, dan tautan media sosial resmi ESPORT SUMBAR Anda.",
};

export default async function EditMyProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ profile?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();

  if (!authData?.user) {
    redirect("/login?redirect=/me/edit");
  }

  const managed = await getManagedProfilesForAccount(authData.user.id);
  if (managed.length === 0) {
    redirect("/onboarding");
  }

  const active =
    (sp.profile ? managed.find((p) => p.id === sp.profile) : null) || managed[0];

  const admin = createAdminClient();
  const [fullRowRes, eco] = await Promise.all([
    admin.from("profiles").select("*").eq("id", active.id).maybeSingle(),
    getUserEcosystem(active.id).catch(() => ({
      incomingPending: [],
      outgoingPending: [],
      active: [],
      history: [],
    })),
  ]);

  const row = fullRowRes.data as Record<string, any> | null;
  const attrs = ((row?.attributes as Record<string, any>) || {});
  const socialJson =
    (row?.social_links_jsonb as Record<string, string>) ||
    (attrs.social_media as Record<string, string>) ||
    {};

  const currentRegionCode =
    String(attrs.region_code || "") ||
    REGIONS_DETAIL.find((r) => r.id === (row?.region_id || active.regionId))?.code ||
    "PDG";

  const currentGameName =
    String(attrs.game_division || attrs.primary_game || "") ||
    OFFICIAL_GAMES.find((g) => g.id === (row?.main_game_id || active.mainGameId))?.name ||
    OFFICIAL_GAMES[0].name;

  const approvalStatusRaw = String(row?.approval_status || "approved");
  const approvalStatus: "approved" | "pending_approval" | "rejected" =
    approvalStatusRaw === "pending_approval" || approvalStatusRaw === "rejected"
      ? approvalStatusRaw
      : "approved";

  const initialProfile: ProfileEditStudioInitialData = {
    id: active.id,
    entityType: active.entityType,
    slug: row?.slug || active.slug,
    esportId: row?.esport_id || active.esportId,
    displayName: row?.display_name || active.displayName,
    ign: row?.ign || active.ign || "",
    bio: row?.bio || "",
    tagline: String(attrs.tagline || ""),
    roleName: row?.role_name || "",
    regionCode: currentRegionCode,
    gameName: currentGameName,
    avatarUrl: row?.avatar_url || row?.avatar_path || active.avatarUrl || "",
    coverUrl: row?.cover_url || row?.cover_path || String(attrs.cover_url || ""),
    verificationStatus: row?.verification_status || active.verificationStatus,
    approvalStatus,
    approvalNotes: String(row?.approval_notes || ""),
    isLookingForTeam: Boolean(attrs.is_looking_for_team),
    teamTag: String(attrs.team_tag || ""),
    managerName: String(attrs.manager_name || ""),
    organizationType: String(attrs.organization_type || "Event Organizer Independen"),
    socialLinks: {
      instagram: socialJson.instagram || "",
      tiktok: socialJson.tiktok || "",
      youtube: socialJson.youtube || "",
      discord: socialJson.discord || "",
      website: socialJson.website || "",
    },
    attributes: attrs,
  };

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col">
      <Navbar />
      <LifecycleProgressStrip
        hasProfile={true}
        isVerified={active.verificationStatus === "verified"}
        hasRelations={eco.active.length > 0}
        tone="dark"
      />

      <main className="flex-1 flex flex-col">
        <ProfileEditStudio managedProfiles={managed} initialProfile={initialProfile} />
      </main>

      <Footer />
    </div>
  );
}
