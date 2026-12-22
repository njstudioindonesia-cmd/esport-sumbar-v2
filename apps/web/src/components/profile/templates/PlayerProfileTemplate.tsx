"use client";

import React, { useState } from "react";
import { Gamepad2, Trophy, Users, MapPin, Shield, Globe, Play } from "lucide-react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import { SharedProfileActions, VerificationStatusBadge } from "./SharedProfileHeader";
import { ProfileEcosystemSection } from "@/components/profile/ProfileEcosystemSection";
import { ConnectEntityButton } from "@/components/ecosystem/ConnectEntityButton";
import { EsportCard } from "@/components/card/EsportCard";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";

export function PlayerProfileTemplate({ profile }: { profile: UnifiedProfileDetail }) {
  const [activeTab, setActiveTab] = useState<"ecosystem" | "summary" | "achievements">("ecosystem");
  const { attributes, achievements = [] } = profile;
  const isLookingForTeam = Boolean(attributes.is_looking_for_team);
  const social = attributes.social_media || {};
  const card = mapProfileToCardVariantItem(profile);
  const relationCount = Object.values(profile.groupedRelations || {}).flat().length;
  const activeTeamName = card.data.team?.name || "Free Agent";

  return (
    <div className="w-full flex flex-col gap-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Official 5:7 Interactive EsportCard */}
        <div className="lg:col-span-4 flex flex-col items-center gap-3">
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

        {/* Right: Identity, Ecosystem CTA & Tabs */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="p-6 rounded-2xl bg-[#0C0C26] border border-[#242456] flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-[#14143A] border border-[#242456] text-xs font-mono font-bold text-[#FF4D79] uppercase">
                Atlet
              </span>
              <span className="text-xs font-mono text-[#8E97B4]">{profile.esportId}</span>
              <VerificationStatusBadge
                status={profile.verificationStatus}
                badgeNo={profile.verifiedBadgeNo}
              />
              {isLookingForTeam && (
                <span className="px-2.5 py-1 rounded-full bg-[#2BB673]/10 border border-[#2BB673]/30 text-[#2BB673] text-xs font-mono font-semibold">
                  Mencari Tim (LFT)
                </span>
              )}
            </div>

            <div>
              <h1 className="font-heading text-3xl sm:text-4xl font-bold uppercase text-white tracking-tight">
                {profile.ign || profile.displayName}
              </h1>
              <p className="text-sm text-[#8E97B4] mt-0.5">{profile.displayName}</p>
            </div>

            {profile.bio && (
              <p className="text-sm text-[#C8CEEA] leading-relaxed border-l-2 border-[#D91147] pl-3.5">
                {profile.bio}
              </p>
            )}

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#242456]">
              <ConnectEntityButton targetProfile={profile} isOwner={profile.isOwner} />
              <SharedProfileActions profile={profile} isOwner={profile.isOwner} />
            </div>
          </div>

          {/* Key Specs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456]">
              <div className="flex items-center justify-between text-[#8E97B4] mb-1.5">
                <span className="text-xs font-mono uppercase">Game</span>
                <Gamepad2 className="w-4 h-4 text-[#FF4D79]" />
              </div>
              <div className="text-sm font-bold text-white truncate">{profile.mainGameName}</div>
            </div>

            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456]">
              <div className="flex items-center justify-between text-[#8E97B4] mb-1.5">
                <span className="text-xs font-mono uppercase">Peran</span>
                <Shield className="w-4 h-4 text-[#D4AF37]" />
              </div>
              <div className="text-sm font-bold text-white truncate">
                {profile.roleName || attributes.role || "Flex"}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456]">
              <div className="flex items-center justify-between text-[#8E97B4] mb-1.5">
                <span className="text-xs font-mono uppercase">Tim Aktif</span>
                <Users className="w-4 h-4 text-[#2BB673]" />
              </div>
              <div className="text-sm font-bold text-white truncate">{activeTeamName}</div>
            </div>

            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456]">
              <div className="flex items-center justify-between text-[#8E97B4] mb-1.5">
                <span className="text-xs font-mono uppercase">Wilayah</span>
                <MapPin className="w-4 h-4 text-[#D4AF37]" />
              </div>
              <div className="text-sm font-bold text-white truncate">{profile.regionName}</div>
            </div>
          </div>

          {/* Social Links */}
          {(social.instagram || social.youtube) && (
            <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-[#C8CEEA]">
              {social.instagram && (
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-[#FF4D79]" />
                  <span>{social.instagram}</span>
                </span>
              )}
              {social.youtube && (
                <span className="inline-flex items-center gap-1.5">
                  <Play className="w-4 h-4 text-[#FF4D79]" />
                  <span>{social.youtube}</span>
                </span>
              )}
            </div>
          )}

          {/* Tabs */}
          <div className="flex items-center gap-1 border-b border-[#242456] overflow-x-auto">
            {(
              [
                { id: "ecosystem", label: `Ekosistem (${relationCount})` },
                { id: "summary", label: "Ringkasan" },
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
            {activeTab === "ecosystem" && (
              <ProfileEcosystemSection profile={profile} isOwner={profile.isOwner} />
            )}

            {activeTab === "summary" && (
              <div className="p-5 rounded-2xl bg-[#0C0C26] border border-[#242456] grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-[#8E97B4] font-mono block mb-1">Rank Tertinggi</span>
                  <span className="font-bold text-white text-sm">{attributes.rank || "-"}</span>
                </div>
                <div>
                  <span className="text-[#8E97B4] font-mono block mb-1">Tahun Mulai</span>
                  <span className="font-bold text-white text-sm">
                    {attributes.year_started || "-"}
                  </span>
                </div>
                <div>
                  <span className="text-[#8E97B4] font-mono block mb-1">Kelengkapan Data</span>
                  <span className="font-bold text-[#D4AF37] text-sm">
                    {profile.completenessScore}%
                  </span>
                </div>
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
                          <div className="text-xs font-mono text-[#8E97B4] truncate">
                            {ach.eventName} • {ach.placement} ({ach.year})
                          </div>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#14143A] border border-[#242456] text-xs font-mono uppercase text-[#C8CEEA] shrink-0">
                        {ach.level}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="p-8 rounded-2xl bg-[#0C0C26] border border-[#242456] text-center text-xs text-[#8E97B4]">
                    Belum ada prestasi tervalidasi yang tercatat.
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
