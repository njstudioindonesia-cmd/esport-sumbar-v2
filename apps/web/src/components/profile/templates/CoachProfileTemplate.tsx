"use client";

import React, { useState } from "react";
import { Quote } from "lucide-react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import {
  ProfileViewLayout,
  EditorialEcosystemSection,
  EditorialAchievementsList,
} from "@/components/profile/ProfileViewLayout";

export function CoachProfileTemplate({ profile }: { profile: UnifiedProfileDetail }) {
  const [activeTab, setActiveTab] = useState<string>("teams");
  const { attributes, achievements = [] } = profile;
  const experienceYears =
    typeof attributes.experience_years === "number" ? attributes.experience_years : 0;
  const isAvailable = attributes.is_active_coaching ?? true;
  const philosophy = attributes.coaching_philosophy;
  const allRelations = Object.values(profile.groupedRelations || {}).flat();
  const coachedTeamsCount = allRelations.filter(
    (r) => r.otherProfile.entityType === "team"
  ).length;

  return (
    <ProfileViewLayout
      profile={profile}
      entityBadge="Pelatih"
      title={profile.displayName}
      subtitle={
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs">
          <span className="text-[#F7F6F2] font-semibold">{profile.mainGameName}</span>
          <span className="text-white/25">/</span>
          <span className="text-[#D8A93A]">{profile.regionName}</span>
        </div>
      }
      statusNote={
        <span
          className={`px-2.5 py-0.5 rounded-md text-xs font-mono font-semibold border ${
            isAvailable
              ? "bg-[#2BB673]/15 border-[#2BB673]/40 text-[#2BB673]"
              : "bg-[#1C1F29] border-white/14 text-[#A8ABB6]"
          }`}
        >
          {isAvailable ? "Tersedia Melatih" : "Tidak Aktif Melatih"}
        </span>
      }
      heroBio={
        philosophy ? (
          <span className="inline-flex items-start gap-2">
            <Quote className="w-4 h-4 text-[#FF4D79] shrink-0 mt-1" aria-hidden="true" />
            <span>{philosophy}</span>
          </span>
        ) : undefined
      }
      heroMetrics={[
        { label: "Tahun Melatih", value: experienceYears },
        { label: "Tim Dibina", value: coachedTeamsCount, accent: "crimson" },
        { label: "Prestasi", value: achievements.length, accent: "gold" },
      ]}
      tabs={[
        { id: "teams", label: `Tim & Pembinaan (${allRelations.length})` },
        { id: "summary", label: "Kredensial" },
        { id: "achievements", label: `Prestasi (${achievements.length})` },
      ]}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {activeTab === "teams" && (
        <EditorialEcosystemSection profile={profile} isOwner={profile.isOwner} />
      )}

      {activeTab === "summary" && (
        <div className="py-6 border-y border-[#111216]/14 max-w-3xl">
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#B80D3B] block mb-2">
            Kredensial &amp; Rekam Kepelatihan
          </span>
          <p className="text-sm sm:text-base text-[#4E5260] leading-relaxed">
            {profile.bio ||
              `Pelatih esport terdaftar di wilayah ${profile.regionName} pada cabang ${profile.mainGameName}. Status verifikasi mengikuti hasil telaah resmi ESPORT SUMBAR.`}
          </p>
        </div>
      )}

      {activeTab === "achievements" && (
        <EditorialAchievementsList
          achievements={achievements}
          emptyLabel="Belum ada prestasi kepelatihan tervalidasi."
        />
      )}
    </ProfileViewLayout>
  );
}
