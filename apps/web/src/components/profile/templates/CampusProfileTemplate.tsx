"use client";

import React from "react";
import { Lock } from "lucide-react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import {
  ProfileViewLayout,
  EditorialEcosystemSection,
} from "@/components/profile/ProfileViewLayout";

export function CampusProfileTemplate({ profile }: { profile: UnifiedProfileDetail }) {
  const { attributes, achievements = [] } = profile;
  const campusName = attributes.campus_name || profile.displayName;
  const ukmName = attributes.ukm_name || attributes.esport_club_name || profile.displayName;
  const allRelations = Object.values(profile.groupedRelations || {}).flat();

  const registeredStudents = allRelations.filter((r) => r.otherProfile.entityType === "player");
  const memberCount =
    typeof attributes.member_count === "number"
      ? attributes.member_count
      : registeredStudents.length;

  const divisionCount =
    typeof attributes.division_count === "number"
      ? attributes.division_count
      : Array.isArray(attributes.divisions)
      ? attributes.divisions.length
      : Array.isArray(attributes.game_divisions)
      ? attributes.game_divisions.length
      : 0;

  const advisor = attributes.advisor_name || "Dosen Pembina UKM";

  return (
    <ProfileViewLayout
      profile={profile}
      entityBadge="UKM Kampus"
      title={ukmName}
      subtitle={
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-[#F7F6F2] font-semibold">{campusName}</span>
          <span className="text-white/25">/</span>
          <span className="font-mono text-xs text-[#D8A93A]">
            Wilayah {profile.regionName} ({profile.mainGameName || "Multi-Game"})
          </span>
        </div>
      }
      heroBio={profile.bio || undefined}
      heroMetrics={[
        { label: "Mahasiswa", value: memberCount },
        { label: "Divisi Game", value: divisionCount },
        { label: "Prestasi", value: achievements.length, accent: "gold" },
      ]}
    >
      <div className="flex flex-col gap-10">
        {/* Advisor & UU PDP Metadata Split */}
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#111216]/14 border-y border-[#111216]/14 py-6">
          <div className="pb-5 md:pb-0 md:pr-8">
            <span className="font-mono text-xs uppercase tracking-wider text-[#4E5260] block">
              Pembina UKM
            </span>
            <span className="font-heading text-2xl font-black uppercase text-[#111216] mt-1 block">
              {advisor}
            </span>
            <p className="text-sm text-[#4E5260] mt-2 leading-relaxed">
              {profile.bio ||
                `Unit Kegiatan Mahasiswa esport ${campusName} untuk pembinaan prestasi mahasiswa Sumatera Barat.`}
            </p>
          </div>
          <div className="pt-5 md:pt-0 md:pl-8 flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#157A4B] shrink-0 mt-1" aria-hidden="true" />
            <div>
              <span className="font-mono text-xs uppercase tracking-wider text-[#4E5260] block">
                Perlindungan Data
              </span>
              <span className="font-heading text-xl font-black uppercase text-[#157A4B] mt-1 block">
                Perlindungan Data UU PDP Aktif
              </span>
              <p className="text-sm text-[#4E5260] mt-1.5 leading-relaxed">
                Data kontak pribadi mahasiswa dan pengurus tersimpan privat sesuai prinsip
                minimisasi data UU No. 27/2022.
              </p>
            </div>
          </div>
        </div>

        {/* Connected UKM Ecosystem */}
        <EditorialEcosystemSection profile={profile} isOwner={profile.isOwner} />
      </div>
    </ProfileViewLayout>
  );
}
