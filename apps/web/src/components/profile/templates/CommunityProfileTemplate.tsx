"use client";

import React, { useState } from "react";
import { MessageCircle } from "lucide-react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import {
  ProfileViewLayout,
  EditorialEcosystemSection,
} from "@/components/profile/ProfileViewLayout";

function getSafeHttpsLink(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function CommunityProfileTemplate({ profile }: { profile: UnifiedProfileDetail }) {
  const [activeTab, setActiveTab] = useState<string>("ecosystem");
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  const { attributes, gallery = [] } = profile;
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
  const groupLink = getSafeHttpsLink(attributes.public_group_link);

  return (
    <>
      <ProfileViewLayout
        profile={profile}
        entityBadge="Komunitas"
        title={profile.displayName}
        subtitle={
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs">
            <span className="text-[#D8A93A]">Wilayah {profile.regionName}</span>
            <span className="text-white/25">/</span>
            <span>
              Fokus:{" "}
              <strong className="text-[#F7F6F2]">
                {profile.mainGameName || attributes.primary_game || "Multi-Game"}
              </strong>
            </span>
          </div>
        }
        heroBio={profile.bio || undefined}
        heroMetrics={[
          { label: "Anggota Terhubung", value: memberCount },
          { label: "Tahun Berdiri", value: foundedYear },
          { label: "Agenda Rutin", value: activityFrequency, accent: "gold" },
        ]}
        extraActions={
          groupLink ? (
            <a
              href={groupLink}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-v5-outline-dark min-h-[42px] px-4 py-2 text-xs"
            >
              <MessageCircle className="w-4 h-4 text-[#2BB673]" aria-hidden="true" />
              <span>Grup Komunitas</span>
            </a>
          ) : undefined
        }
        tabs={[
          { id: "ecosystem", label: `Ekosistem (${allRelations.length})` },
          { id: "about", label: "Tentang Komunitas" },
          { id: "gallery", label: `Galeri (${gallery.length})` },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      >
        {activeTab === "ecosystem" && (
          <EditorialEcosystemSection profile={profile} isOwner={profile.isOwner} />
        )}

        {activeTab === "about" && (
          <div className="flex flex-col gap-8">
            <p className="text-sm sm:text-base text-[#4E5260] leading-relaxed max-w-3xl">
              {profile.bio ||
                "Komunitas esport penggerak kegiatan mabar, turnamen lokal, dan pembinaan ekosistem Sumatera Barat."}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#111216]/14 border-y border-[#111216]/14 py-5">
              <div className="pb-4 sm:pb-0 sm:pr-6">
                <span className="font-mono text-xs uppercase text-[#4E5260] block">Game Fokus</span>
                <span className="font-heading text-xl font-black uppercase text-[#111216] mt-1 block">
                  {profile.mainGameName || attributes.primary_game || "Multi-Platform"}
                </span>
              </div>
              <div className="py-4 sm:py-0 sm:px-6">
                <span className="font-mono text-xs uppercase text-[#4E5260] block">
                  Cakupan Wilayah
                </span>
                <span className="font-heading text-xl font-black uppercase text-[#111216] mt-1 block">
                  {attributes.coverage_area || profile.regionName}
                </span>
              </div>
              <div className="pt-4 sm:pt-0 sm:pl-6">
                <span className="font-mono text-xs uppercase text-[#4E5260] block">
                  Koordinator
                </span>
                <span className="font-heading text-xl font-black uppercase text-[#111216] mt-1 block">
                  {attributes.manager_name || "-"}
                </span>
              </div>
            </div>
          </div>
        )}

        {activeTab === "gallery" && (
          <div>
            {gallery.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {gallery.map((photo) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setSelectedPhoto(photo.url)}
                    className="relative aspect-video rounded-md overflow-hidden border border-[#111216]/14 cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.url}
                      alt={photo.caption || "Galeri komunitas"}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </button>
                ))}
              </div>
            ) : (
              <div className="py-10 border-y border-[#111216]/14 text-sm text-[#4E5260]">
                Belum ada dokumentasi foto kegiatan di galeri.
              </div>
            )}
          </div>
        )}
      </ProfileViewLayout>

      {selectedPhoto && (
        <div
          onClick={() => setSelectedPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0C10]/90 cursor-pointer"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selectedPhoto}
            alt="Dokumentasi"
            className="max-w-full max-h-[85vh] rounded-lg object-contain"
          />
        </div>
      )}
    </>
  );
}
