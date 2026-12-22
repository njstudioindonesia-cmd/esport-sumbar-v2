"use client";

import React, { useState } from "react";
import { Trophy } from "lucide-react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import { SharedProfileActions, VerificationStatusBadge } from "./SharedProfileHeader";
import { ProfileEcosystemSection } from "@/components/profile/ProfileEcosystemSection";
import { ConnectEntityButton } from "@/components/ecosystem/ConnectEntityButton";
import { EsportCard } from "@/components/card/EsportCard";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";

export function TeamProfileTemplate({ profile }: { profile: UnifiedProfileDetail }) {
  const [activeTab, setActiveTab] = useState<"roster" | "achievements" | "about">("roster");

  const { attributes, achievements = [] } = profile;
  const isRecruiting = Boolean(attributes.is_recruiting);
  const teamTag = attributes.team_tag || "TIM";
  const foundedYear = attributes.founded_year || null;
  const homebase = attributes.homebase || profile.regionName;
  const card = mapProfileToCardVariantItem(profile);

  const rosterMembers = (profile.groupedRelations?.anggota || []).filter(
    (r) => r.otherProfile.entityType === "player"
  );
  const rosterCount = rosterMembers.length;
  const maxQuota = 7;

  return (
    <div className="w-full flex flex-col gap-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Official 5:7 Interactive Team EsportCard */}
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

        {/* Right: Team Header, Real Bidirectional Connect CTA & Tabs */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="p-6 rounded-2xl bg-[#0C0C26] border border-[#242456] flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-[#14143A] border border-[#242456] text-xs font-mono font-bold text-[#FF4D79]">
                [{teamTag}]
              </span>
              <span className="text-xs font-mono text-[#8E97B4]">{profile.esportId}</span>
              <VerificationStatusBadge
                status={profile.verificationStatus}
                badgeNo={profile.verifiedBadgeNo}
              />
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-mono font-semibold border ${
                  isRecruiting
                    ? "bg-[#2BB673]/10 border-[#2BB673]/30 text-[#2BB673]"
                    : "bg-[#14143A] border-[#242456] text-[#8E97B4]"
                }`}
              >
                {isRecruiting ? "Rekrutmen Terbuka" : "Roster Aktif"}
              </span>
            </div>

            <div>
              <h1 className="font-heading text-3xl sm:text-4xl font-bold uppercase text-white tracking-tight">
                {profile.displayName}
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-1 text-xs font-mono text-[#C8CEEA]">
                <span className="text-[#FF4D79] font-semibold">
                  {attributes.game_division || profile.mainGameName}
                </span>
                <span className="text-[#8E97B4]">•</span>
                <span>Homebase: {homebase}</span>
                {foundedYear && (
                  <>
                    <span className="text-[#8E97B4]">•</span>
                    <span>Berdiri {foundedYear}</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#242456]">
              <ConnectEntityButton targetProfile={profile} isOwner={profile.isOwner} />
              <SharedProfileActions profile={profile} isOwner={profile.isOwner} />
            </div>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-1 border-b border-[#242456] overflow-x-auto">
            {(
              [
                { id: "roster", label: `Roster & Ekosistem (${rosterCount}/${maxQuota})` },
                { id: "achievements", label: `Prestasi (${achievements.length})` },
                { id: "about", label: "Tentang Tim" },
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
            {activeTab === "roster" && (
              <ProfileEcosystemSection profile={profile} isOwner={profile.isOwner} />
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
                    Belum ada gelar juara tervalidasi.
                  </div>
                )}
              </div>
            )}

            {activeTab === "about" && (
              <div className="p-6 rounded-2xl bg-[#0C0C26] border border-[#242456] flex flex-col gap-5 text-sm text-[#C8CEEA]">
                <p className="leading-relaxed">
                  {profile.bio ||
                    "Organisasi esport kompetitif Sumatera Barat yang terdaftar di ekosistem ESPORT SUMBAR."}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#242456] text-xs">
                  <div>
                    <span className="font-mono text-[#8E97B4] block mb-1">Wilayah</span>
                    <span className="font-bold text-white">{profile.regionName}</span>
                  </div>
                  <div>
                    <span className="font-mono text-[#8E97B4] block mb-1">Tahun Berdiri</span>
                    <span className="font-bold text-white">{foundedYear || "-"}</span>
                  </div>
                  <div>
                    <span className="font-mono text-[#8E97B4] block mb-1">Divisi Utama</span>
                    <span className="font-bold text-white">
                      {attributes.game_division || profile.mainGameName}
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-[#8E97B4] block mb-1">Kuota Roster</span>
                    <span className="font-bold text-[#D4AF37]">
                      {rosterCount}/{maxQuota} Atlet
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
