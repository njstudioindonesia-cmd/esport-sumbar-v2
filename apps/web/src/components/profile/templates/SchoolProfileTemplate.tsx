"use client";

import React from "react";
import { Lock } from "lucide-react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import {
  ProfileViewLayout,
  EditorialEcosystemSection,
} from "@/components/profile/ProfileViewLayout";

export function SchoolProfileTemplate({ profile }: { profile: UnifiedProfileDetail }) {
  const { attributes, achievements = [] } = profile;
  const schoolName = attributes.school_name || profile.displayName;
  const eduLevel = attributes.education_level || "SMA";
  const extraName = attributes.extracurricular_name || profile.displayName;
  const allRelations = Object.values(profile.groupedRelations || {}).flat();

  const registeredStudents = allRelations.filter((r) => r.otherProfile.entityType === "player");
  const studentCount =
    typeof attributes.student_count === "number"
      ? attributes.student_count
      : registeredStudents.length;
  const advisor = attributes.advisor_name || "Guru Pembina Ekskul";

  return (
    <ProfileViewLayout
      profile={profile}
      entityBadge={`Ekskul ${eduLevel}`}
      title={extraName}
      subtitle={
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-[#F7F6F2] font-semibold">{schoolName}</span>
          <span className="text-white/25">/</span>
          <span className="font-mono text-xs text-[#D8A93A]">
            Pembinaan Pelajar ({profile.regionName})
          </span>
        </div>
      }
      heroMetrics={[
        { label: "Siswa Terdata", value: studentCount },
        { label: "Jenjang", value: eduLevel },
        { label: "Prestasi", value: achievements.length, accent: "gold" },
      ]}
    >
      <div className="flex flex-col gap-10">
        {/* Mandatory Student Privacy Notice (UU PDP No. 27/2022) */}
        <div className="border-l-[3px] border-[#8A6208] pl-5 py-1 flex items-start gap-3.5">
          <Lock className="w-5 h-5 text-[#8A6208] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="font-heading text-xl font-black uppercase text-[#111216]">
              Perlindungan Data Pelajar (UU PDP No. 27/2022)
            </h2>
            <p className="text-sm text-[#4E5260] mt-1 leading-relaxed max-w-3xl">
              ESPORT SUMBAR tidak mempublikasikan identitas pribadi maupun kontak siswa di bawah 18
              tahun tanpa persetujuan tertulis wali murid. Halaman publik hanya menampilkan data
              agregat (<strong className="text-[#111216]">{studentCount} Siswa Terdata</strong>).
            </p>
          </div>
        </div>

        {/* Advisor & Program Description */}
        <div className="py-6 border-y border-[#111216]/14 grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-4">
            <span className="font-mono text-xs uppercase tracking-wider text-[#4E5260] block">
              Guru Pembina Ekskul
            </span>
            <span className="font-heading text-2xl font-black uppercase text-[#111216] mt-1 block">
              {advisor}
            </span>
          </div>
          <div className="md:col-span-8">
            <p className="text-sm sm:text-base text-[#4E5260] leading-relaxed">
              {profile.bio ||
                `Pembinaan ekstrakurikuler esport ${schoolName} yang berorientasi pada sportivitas, prestasi, dan keseimbangan akademik.`}
            </p>
          </div>
        </div>

        {/* Connected School Ecosystem */}
        <EditorialEcosystemSection profile={profile} isOwner={profile.isOwner} />
      </div>
    </ProfileViewLayout>
  );
}
