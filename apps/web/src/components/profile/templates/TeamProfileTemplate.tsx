"use client";

import React, { useState } from "react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import {
  ProfileViewLayout,
  EditorialEcosystemSection,
  EditorialAchievementsList,
} from "@/components/profile/ProfileViewLayout";

export function TeamProfileTemplate({ profile }: { profile: UnifiedProfileDetail }) {
  const [activeTab, setActiveTab] = useState<string>("roster");

  const { attributes, achievements = [] } = profile;
  const isRecruiting = Boolean(attributes.is_recruiting);
  const teamTag = attributes.team_tag || "TIM";
  const foundedYear = attributes.founded_year || null;
  const homebase = attributes.homebase || profile.regionName;

  const rosterMembers = (profile.groupedRelations?.anggota || []).filter(
    (r) => r.otherProfile.entityType === "player"
  );
  const rosterCount = rosterMembers.length;
  const maxQuota = 7;

  return (
    <ProfileViewLayout
      profile={profile}
      entityBadge={`[${teamTag}] Tim`}
      title={profile.displayName}
      subtitle={
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs">
          <span className="text-[#FF4D79] font-bold">
            {attributes.game_division || profile.mainGameName}
          </span>
          <span className="text-white/25">/</span>
          <span>Homebase: {homebase}</span>
          {foundedYear && (
            <>
              <span className="text-white/25">/</span>
              <span>Berdiri {foundedYear}</span>
            </>
          )}
        </div>
      }
      statusNote={
        <span
          className={`px-2.5 py-0.5 rounded-md text-xs font-mono font-semibold border ${
            isRecruiting
              ? "bg-[#2BB673]/15 border-[#2BB673]/40 text-[#2BB673]"
              : "bg-[#1C1F29] border-white/14 text-[#A8ABB6]"
          }`}
        >
          {isRecruiting ? "Rekrutmen Terbuka" : "Roster Aktif"}
        </span>
      }
      heroBio={profile.bio || undefined}
      heroMetrics={[
        { label: "Divisi Utama", value: attributes.game_division || profile.mainGameName || "Esport" },
        { label: "Kuota Roster", value: `${rosterCount}/${maxQuota}`, accent: "gold" },
        { label: "Prestasi", value: achievements.length, accent: "crimson" },
        { label: "Wilayah", value: profile.regionName || "Sumbar" },
      ]}
      tabs={[
        { id: "roster", label: `Roster & Ekosistem (${rosterCount}/${maxQuota})` },
        { id: "achievements", label: `Prestasi (${achievements.length})` },
        { id: "about", label: "Tentang Tim" },
      ]}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {activeTab === "roster" && (
        <EditorialEcosystemSection profile={profile} isOwner={profile.isOwner} />
      )}

      {activeTab === "achievements" && (
        <EditorialAchievementsList
          achievements={achievements}
          emptyLabel="Belum ada gelar juara tervalidasi."
        />
      )}

      {activeTab === "about" && (
        <div className="flex flex-col gap-8">
          <p className="text-sm sm:text-base text-[#4E5260] leading-relaxed max-w-3xl">
            {profile.bio ||
              "Organisasi esport kompetitif Sumatera Barat yang terdaftar di ekosistem ESPORT SUMBAR."}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#111216]/14 border-y border-[#111216]/14 py-5">
            <div className="pb-4 sm:pb-0 sm:pr-5">
              <span className="font-mono text-xs uppercase text-[#4E5260] block">Wilayah</span>
              <span className="font-heading text-xl font-black uppercase text-[#111216] mt-1 block">
                {profile.regionName}
              </span>
            </div>
            <div className="py-4 sm:py-0 sm:px-5">
              <span className="font-mono text-xs uppercase text-[#4E5260] block">
                Tahun Berdiri
              </span>
              <span className="font-heading text-xl font-black text-[#111216] mt-1 block tabular-nums">
                {foundedYear || "-"}
              </span>
            </div>
            <div className="py-4 sm:py-0 sm:px-5">
              <span className="font-mono text-xs uppercase text-[#4E5260] block">Divisi Utama</span>
              <span className="font-heading text-xl font-black uppercase text-[#111216] mt-1 block">
                {attributes.game_division || profile.mainGameName}
              </span>
            </div>
            <div className="pt-4 sm:pt-0 sm:pl-5">
              <span className="font-mono text-xs uppercase text-[#4E5260] block">Kuota Roster</span>
              <span className="font-heading text-xl font-black text-[#8A6208] mt-1 block tabular-nums">
                {rosterCount}/{maxQuota} Atlet
              </span>
            </div>
          </div>
        </div>
      )}
    </ProfileViewLayout>
  );
}
