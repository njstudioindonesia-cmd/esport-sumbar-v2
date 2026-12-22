"use client";

import React, { useState } from "react";
import { Globe, Play } from "lucide-react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";
import {
  ProfileViewLayout,
  EditorialEcosystemSection,
  EditorialAchievementsList,
} from "@/components/profile/ProfileViewLayout";

export function PlayerProfileTemplate({ profile }: { profile: UnifiedProfileDetail }) {
  const [activeTab, setActiveTab] = useState<string>("ecosystem");
  const { attributes, achievements = [] } = profile;
  const isLookingForTeam = Boolean(attributes.is_looking_for_team);
  const social = attributes.social_media || {};
  const card = mapProfileToCardVariantItem(profile);
  const relationCount = Object.values(profile.groupedRelations || {}).flat().length;
  const activeTeamName = card.data.team?.name || "Free Agent";

  return (
    <ProfileViewLayout
      profile={profile}
      entityBadge="Atlet"
      title={profile.ign || profile.displayName}
      subtitle={
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-[#F7F6F2] font-semibold">{profile.displayName}</span>
          <span className="text-white/25">/</span>
          <span className="font-mono text-xs text-[#D8A93A]">{profile.regionName}</span>
        </div>
      }
      statusNote={
        isLookingForTeam ? (
          <span className="px-2.5 py-0.5 rounded-md bg-[#2BB673]/15 border border-[#2BB673]/40 text-[#2BB673] text-xs font-mono font-semibold">
            Mencari Tim (LFT)
          </span>
        ) : undefined
      }
      heroBio={profile.bio || undefined}
      heroMetrics={[
        { label: "Game Utama", value: profile.mainGameName || "Esport" },
        { label: "Peran", value: profile.roleName || attributes.role || "Flex", accent: "crimson" },
        { label: "Tim Aktif", value: activeTeamName },
        { label: "Wilayah", value: profile.regionName || "Sumbar", accent: "gold" },
      ]}
      tabs={[
        { id: "ecosystem", label: `Ekosistem (${relationCount})` },
        { id: "summary", label: "Ringkasan" },
        { id: "achievements", label: `Prestasi (${achievements.length})` },
      ]}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {activeTab === "ecosystem" && (
        <EditorialEcosystemSection profile={profile} isOwner={profile.isOwner} />
      )}

      {activeTab === "summary" && (
        <div className="flex flex-col gap-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#111216]/14 border-y border-[#111216]/14 py-6">
            <div className="pb-4 sm:pb-0 sm:pr-6">
              <span className="font-mono text-xs uppercase tracking-wider text-[#4E5260] block">
                Rank Tertinggi
              </span>
              <span className="font-heading text-2xl font-black uppercase text-[#111216] mt-1 block">
                {attributes.rank || "-"}
              </span>
            </div>
            <div className="py-4 sm:py-0 sm:px-6">
              <span className="font-mono text-xs uppercase tracking-wider text-[#4E5260] block">
                Tahun Mulai
              </span>
              <span className="font-heading text-2xl font-black text-[#111216] mt-1 block tabular-nums">
                {attributes.year_started || "-"}
              </span>
            </div>
            <div className="pt-4 sm:pt-0 sm:pl-6">
              <span className="font-mono text-xs uppercase tracking-wider text-[#4E5260] block">
                Kelengkapan Data
              </span>
              <span className="font-heading text-2xl font-black text-[#8A6208] mt-1 block tabular-nums">
                {profile.completenessScore}%
              </span>
            </div>
          </div>

          {(social.instagram || social.youtube) && (
            <div className="flex flex-wrap items-center gap-6 text-xs font-mono text-[#111216]">
              {social.instagram && (
                <span className="inline-flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#B80D3B]" aria-hidden="true" />
                  <span>{social.instagram}</span>
                </span>
              )}
              {social.youtube && (
                <span className="inline-flex items-center gap-2">
                  <Play className="w-4 h-4 text-[#B80D3B]" aria-hidden="true" />
                  <span>{social.youtube}</span>
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === "achievements" && (
        <EditorialAchievementsList achievements={achievements} />
      )}
    </ProfileViewLayout>
  );
}
