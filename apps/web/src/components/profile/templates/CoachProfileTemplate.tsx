"use client";

import React, { useState } from "react";
import { Trophy, Quote } from "lucide-react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import { SharedProfileActions, VerificationStatusBadge } from "./SharedProfileHeader";
import { ProfileEcosystemSection } from "@/components/profile/ProfileEcosystemSection";
import { ConnectEntityButton } from "@/components/ecosystem/ConnectEntityButton";
import { EsportCard } from "@/components/card/EsportCard";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";

export function CoachProfileTemplate({ profile }: { profile: UnifiedProfileDetail }) {
  const [activeTab, setActiveTab] = useState<"teams" | "summary" | "achievements">("teams");
  const { attributes, achievements = [] } = profile;
  const experienceYears =
    typeof attributes.experience_years === "number" ? attributes.experience_years : 0;
  const isAvailable = attributes.is_active_coaching ?? true;
  const philosophy = attributes.coaching_philosophy;
  const card = mapProfileToCardVariantItem(profile);
  const allRelations = Object.values(profile.groupedRelations || {}).flat();
  const coachedTeamsCount = allRelations.filter((r) => r.otherProfile.entityType === "team").length;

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
                Pelatih
              </span>
              <span className="text-xs font-mono text-[#8E97B4]">{profile.esportId}</span>
              <VerificationStatusBadge
                status={profile.verificationStatus}
                badgeNo={profile.verifiedBadgeNo}
              />
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-mono font-semibold border ${
                  isAvailable
                    ? "bg-[#2BB673]/10 border-[#2BB673]/30 text-[#2BB673]"
                    : "bg-[#14143A] border-[#242456] text-[#8E97B4]"
                }`}
              >
                {isAvailable ? "Tersedia Melatih" : "Tidak Aktif Melatih"}
              </span>
            </div>

            <div>
              <h1 className="font-heading text-3xl sm:text-4xl font-bold uppercase text-white tracking-tight">
                {profile.displayName}
              </h1>
              <p className="text-sm text-[#8E97B4] mt-0.5">
                {profile.mainGameName} • {profile.regionName}
              </p>
            </div>

            {philosophy && (
              <div className="p-4 rounded-xl bg-[#14143A] border border-[#242456] flex items-start gap-3">
                <Quote className="w-4 h-4 text-[#FF4D79] shrink-0 mt-0.5" />
                <p className="text-sm text-[#C8CEEA] leading-relaxed">{philosophy}</p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#242456]">
              <ConnectEntityButton targetProfile={profile} isOwner={profile.isOwner} />
              <SharedProfileActions profile={profile} isOwner={profile.isOwner} />
            </div>
          </div>

          {/* Honest Stats (zero hardcoded || 1) */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-center">
              <div className="font-heading text-3xl font-bold text-white">{experienceYears}</div>
              <div className="text-xs font-mono text-[#8E97B4] mt-1">Tahun Melatih</div>
            </div>
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-center">
              <div className="font-heading text-3xl font-bold text-[#FF4D79]">
                {coachedTeamsCount}
              </div>
              <div className="text-xs font-mono text-[#8E97B4] mt-1">Tim Dibina</div>
            </div>
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-center">
              <div className="font-heading text-3xl font-bold text-[#D4AF37]">
                {achievements.length}
              </div>
              <div className="text-xs font-mono text-[#8E97B4] mt-1">Prestasi</div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-1 border-b border-[#242456] overflow-x-auto">
            {(
              [
                { id: "teams", label: `Tim & Pembinaan (${allRelations.length})` },
                { id: "summary", label: "Kredensial" },
                { id: "achievements", label: `Prestasi (${achievements.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? "border-[#D91147] text-white"
                    : "border-transparent text-[#8E97B4] hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div>
            {activeTab === "teams" && (
              <ProfileEcosystemSection profile={profile} isOwner={profile.isOwner} />
            )}

            {activeTab === "summary" && (
              <div className="p-5 rounded-2xl bg-[#0C0C26] border border-[#242456] text-sm text-[#C8CEEA] leading-relaxed">
                <p>
                  {profile.bio ||
                    `Pelatih esport terdaftar di wilayah ${profile.regionName} pada cabang ${profile.mainGameName}. Status verifikasi mengikuti hasil telaah resmi ESPORT SUMBAR.`}
                </p>
              </div>
            )}

            {activeTab === "achievements" && (
              <div className="flex flex-col gap-3">
                {achievements.length > 0 ? (
                  achievements.map((ach) => (
                    <div
                      key={ach.id}
                      className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Trophy className="w-5 h-5 text-[#D4AF37] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate">{ach.title}</div>
                          <div className="text-xs font-mono text-[#8E97B4]">
                            {ach.eventName} • {ach.year}
                          </div>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#14143A] border border-[#242456] text-xs font-mono uppercase text-[#C8CEEA]">
                        {ach.level}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="p-8 rounded-2xl bg-[#0C0C26] border border-[#242456] text-center text-xs text-[#8E97B4]">
                    Belum ada prestasi kepelatihan tervalidasi.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
