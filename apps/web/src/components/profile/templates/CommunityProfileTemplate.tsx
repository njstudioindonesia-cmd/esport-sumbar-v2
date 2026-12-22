"use client";

import React, { useState } from "react";
import { MessageCircle } from "lucide-react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import { SharedProfileActions, VerificationStatusBadge } from "./SharedProfileHeader";
import { ProfileEcosystemSection } from "@/components/profile/ProfileEcosystemSection";
import { ConnectEntityButton } from "@/components/ecosystem/ConnectEntityButton";
import { EsportCard } from "@/components/card/EsportCard";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";

export function CommunityProfileTemplate({ profile }: { profile: UnifiedProfileDetail }) {
  const [activeTab, setActiveTab] = useState<"ecosystem" | "about" | "gallery">("ecosystem");
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  const { attributes, gallery = [] } = profile;
  const card = mapProfileToCardVariantItem(profile);
  const allRelations = Object.values(profile.groupedRelations || {}).flat();
  const communityMembers = (profile.groupedRelations?.anggota || []).filter(
    (r) => r.otherProfile.entityType === "player"
  );
  const memberCount =
    typeof attributes.estimated_members === "number"
      ? attributes.estimated_members
      : communityMembers.length;
  const foundedYear = attributes.founded_year || "-";
  const activityFrequency = attributes.activity_frequency || "Rutin";
  const groupLink = attributes.public_group_link;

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
                Komunitas
              </span>
              <span className="text-xs font-mono text-[#8E97B4]">{profile.esportId}</span>
              <VerificationStatusBadge
                status={profile.verificationStatus}
                badgeNo={profile.verifiedBadgeNo}
              />
            </div>

            <div>
              <h1 className="font-heading text-3xl sm:text-4xl font-bold uppercase text-white tracking-tight">
                {profile.displayName}
              </h1>
              <p className="text-xs font-mono text-[#C8CEEA] mt-1">
                Wilayah {profile.regionName} • Fokus:{" "}
                <strong className="text-white">
                  {profile.mainGameName || attributes.primary_game || "Multi-Game"}
                </strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#242456]">
              <div className="flex flex-wrap items-center gap-2">
                <ConnectEntityButton targetProfile={profile} isOwner={profile.isOwner} />
                {groupLink && (
                  <a
                    href={groupLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#14143A] border border-[#242456] hover:bg-[#1D1D4A] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#2BB673]" />
                    <span>Grup Komunitas</span>
                  </a>
                )}
              </div>
              <SharedProfileActions profile={profile} isOwner={profile.isOwner} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-center">
              <div className="font-heading text-3xl font-bold text-white">{memberCount}</div>
              <div className="text-xs font-mono text-[#8E97B4] mt-1">Anggota Terhubung</div>
            </div>
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-center">
              <div className="font-heading text-3xl font-bold text-white">{foundedYear}</div>
              <div className="text-xs font-mono text-[#8E97B4] mt-1">Tahun Berdiri</div>
            </div>
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-center">
              <div className="font-heading text-2xl font-bold text-[#D4AF37] capitalize">
                {activityFrequency}
              </div>
              <div className="text-xs font-mono text-[#8E97B4] mt-1">Agenda Rutin</div>
            </div>
          </div>

          <div className="flex items-center gap-1 border-b border-[#242456] overflow-x-auto">
            {(
              [
                { id: "ecosystem", label: `Ekosistem (${allRelations.length})` },
                { id: "about", label: "Tentang Komunitas" },
                { id: "gallery", label: `Galeri (${gallery.length})` },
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

            {activeTab === "about" && (
              <div className="p-6 rounded-2xl bg-[#0C0C26] border border-[#242456] flex flex-col gap-4 text-sm text-[#C8CEEA]">
                <p className="leading-relaxed">
                  {profile.bio ||
                    "Komunitas esport penggerak kegiatan mabar, turnamen lokal, dan pembinaan ekosistem Sumatera Barat."}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#242456] text-xs">
                  <div className="p-3 rounded-xl bg-[#14143A] border border-[#242456]">
                    <span className="font-mono text-[#8E97B4] block">Game Fokus</span>
                    <span className="font-bold text-white mt-0.5 block">
                      {profile.mainGameName || attributes.primary_game || "Multi-Platform"}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#14143A] border border-[#242456]">
                    <span className="font-mono text-[#8E97B4] block">Cakupan Wilayah</span>
                    <span className="font-bold text-white mt-0.5 block">
                      {attributes.coverage_area || profile.regionName}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#14143A] border border-[#242456]">
                    <span className="font-mono text-[#8E97B4] block">Koordinator</span>
                    <span className="font-bold text-white mt-0.5 block">
                      {attributes.manager_name || "-"}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "gallery" && (
              <div>
                {gallery.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {gallery.map((photo) => (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => setSelectedPhoto(photo.url)}
                        className="relative aspect-video rounded-xl overflow-hidden border border-[#242456] cursor-pointer"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.url}
                          alt={photo.caption || "Galeri komunitas"}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 rounded-2xl bg-[#0C0C26] border border-[#242456] text-center text-xs text-[#8E97B4]">
                    Belum ada dokumentasi foto kegiatan di galeri.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedPhoto && (
        <div
          onClick={() => setSelectedPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#05051A]/90 cursor-pointer"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selectedPhoto}
            alt="Dokumentasi"
            className="max-w-full max-h-[85vh] rounded-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
