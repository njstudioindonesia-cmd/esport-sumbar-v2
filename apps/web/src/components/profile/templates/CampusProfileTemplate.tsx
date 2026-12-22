"use client";

import React from "react";
import { Lock } from "lucide-react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import { SharedProfileActions, VerificationStatusBadge } from "./SharedProfileHeader";
import { ProfileEcosystemSection } from "@/components/profile/ProfileEcosystemSection";
import { ConnectEntityButton } from "@/components/ecosystem/ConnectEntityButton";
import { EsportCard } from "@/components/card/EsportCard";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";

export function CampusProfileTemplate({ profile }: { profile: UnifiedProfileDetail }) {
  const { attributes, achievements = [] } = profile;
  const campusName = attributes.campus_name || profile.displayName;
  const ukmName = attributes.ukm_name || attributes.esport_club_name || profile.displayName;
  const card = mapProfileToCardVariantItem(profile);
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
    <div className="w-full flex flex-col gap-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-4 flex flex-col items-center">
          <div className="p-4 rounded-2xl bg-[#0C0C26] border border-[#242456] flex flex-col items-center">
            <EsportCard
              type={card.type}
              rarity={card.rarity}
              verification={card.verification}
              data={card.data}
              size="md"
              interactive={true}
            />
          </div>
        </div>

        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="p-6 rounded-2xl bg-[#0C0C26] border border-[#242456] flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-[#14143A] border border-[#242456] text-xs font-mono font-bold text-[#FF4D79] uppercase">
                UKM Kampus
              </span>
              <span className="text-xs font-mono text-[#8E97B4]">{profile.esportId}</span>
              <VerificationStatusBadge
                status={profile.verificationStatus}
                badgeNo={profile.verifiedBadgeNo}
              />
            </div>

            <div>
              <h1 className="font-heading text-3xl sm:text-4xl font-bold uppercase text-white tracking-tight">
                {ukmName}
              </h1>
              <p className="text-sm font-semibold text-[#C8CEEA] mt-0.5">{campusName}</p>
              <p className="text-xs font-mono text-[#8E97B4] mt-1">
                Wilayah {profile.regionName} • {profile.mainGameName || "Multi-Game"}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#242456]">
              <ConnectEntityButton targetProfile={profile} isOwner={profile.isOwner} />
              <SharedProfileActions profile={profile} isOwner={profile.isOwner} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-center">
              <div className="font-heading text-3xl font-bold text-white">{memberCount}</div>
              <div className="text-xs font-mono text-[#8E97B4] mt-1">Mahasiswa</div>
            </div>
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-center">
              <div className="font-heading text-3xl font-bold text-white">{divisionCount}</div>
              <div className="text-xs font-mono text-[#8E97B4] mt-1">Divisi Game</div>
            </div>
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-center">
              <div className="font-heading text-3xl font-bold text-[#D4AF37]">
                {achievements.length}
              </div>
              <div className="text-xs font-mono text-[#8E97B4] mt-1">Prestasi</div>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0C0C26] border border-[#242456] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-[#14143A] border border-[#242456]">
              <span className="font-mono text-[#8E97B4] block">Pembina UKM</span>
              <span className="font-bold text-white text-sm mt-0.5 block">{advisor}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-[#14143A] border border-[#242456]">
              <span className="font-mono text-[#8E97B4] block">Perlindungan Data</span>
              <span className="font-bold text-[#2BB673] text-sm mt-0.5 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" /> Kepatuhan UU PDP Aktif
              </span>
            </div>
          </div>

          <div>
            <h2 className="font-heading text-lg font-bold uppercase text-white mb-4">
              Ekosistem UKM Mahasiswa ({allRelations.length})
            </h2>
            <ProfileEcosystemSection profile={profile} isOwner={profile.isOwner} />
          </div>
        </div>
      </div>
    </div>
  );
}
