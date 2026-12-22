"use client";

import React from "react";
import { Lock } from "lucide-react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import { SharedProfileActions, VerificationStatusBadge } from "./SharedProfileHeader";
import { ProfileEcosystemSection } from "@/components/profile/ProfileEcosystemSection";
import { ConnectEntityButton } from "@/components/ecosystem/ConnectEntityButton";
import { EsportCard } from "@/components/card/EsportCard";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";

export function SchoolProfileTemplate({ profile }: { profile: UnifiedProfileDetail }) {
  const { attributes, achievements = [] } = profile;
  const schoolName = attributes.school_name || profile.displayName;
  const eduLevel = attributes.education_level || "SMA";
  const extraName = attributes.extracurricular_name || profile.displayName;
  const card = mapProfileToCardVariantItem(profile);
  const allRelations = Object.values(profile.groupedRelations || {}).flat();

  const registeredStudents = allRelations.filter((r) => r.otherProfile.entityType === "player");
  const studentCount =
    typeof attributes.student_count === "number"
      ? attributes.student_count
      : registeredStudents.length;
  const advisor = attributes.advisor_name || "Guru Pembina Ekskul";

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
                Ekskul {eduLevel}
              </span>
              <span className="text-xs font-mono text-[#8E97B4]">{profile.esportId}</span>
              <VerificationStatusBadge
                status={profile.verificationStatus}
                badgeNo={profile.verifiedBadgeNo}
              />
            </div>

            <div>
              <h1 className="font-heading text-3xl sm:text-4xl font-bold uppercase text-white tracking-tight">
                {extraName}
              </h1>
              <p className="text-sm font-semibold text-[#C8CEEA] mt-0.5">{schoolName}</p>
              <p className="text-xs font-mono text-[#8E97B4] mt-1">
                Pembinaan Pelajar • {profile.regionName}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#242456]">
              <ConnectEntityButton targetProfile={profile} isOwner={profile.isOwner} />
              <SharedProfileActions profile={profile} isOwner={profile.isOwner} />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#14143A] border border-[#D4AF37]/30 flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
            <div className="text-xs text-[#C8CEEA] leading-relaxed">
              <strong className="text-white block mb-0.5">
                Perlindungan Data Pelajar (UU PDP No. 27/2022)
              </strong>
              ESPORT SUMBAR tidak mempublikasikan identitas pribadi maupun kontak siswa di bawah 18
              tahun tanpa persetujuan tertulis wali murid.
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-center">
              <div className="font-heading text-3xl font-bold text-white">{studentCount}</div>
              <div className="text-xs font-mono text-[#8E97B4] mt-1">Siswa Terdata</div>
            </div>
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-center">
              <div className="font-heading text-3xl font-bold text-white">{eduLevel}</div>
              <div className="text-xs font-mono text-[#8E97B4] mt-1">Jenjang</div>
            </div>
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-center">
              <div className="font-heading text-3xl font-bold text-[#D4AF37]">
                {achievements.length}
              </div>
              <div className="text-xs font-mono text-[#8E97B4] mt-1">Prestasi</div>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0C0C26] border border-[#242456] text-xs text-[#C8CEEA]">
            <span className="font-mono text-[#8E97B4] block">Guru Pembina Ekskul</span>
            <span className="text-sm font-bold text-white block mt-0.5 mb-3">{advisor}</span>
            <p className="leading-relaxed">
              {profile.bio ||
                `Pembinaan ekstrakurikuler esport ${schoolName} yang berorientasi pada sportivitas, prestasi, dan keseimbangan akademik.`}
            </p>
          </div>

          <div>
            <h2 className="font-heading text-lg font-bold uppercase text-white mb-4">
              Ekosistem Ekskul Pelajar ({allRelations.length})
            </h2>
            <ProfileEcosystemSection profile={profile} isOwner={profile.isOwner} />
          </div>
        </div>
      </div>
    </div>
  );
}
