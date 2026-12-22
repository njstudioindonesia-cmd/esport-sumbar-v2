"use client";

import React from "react";
import { MapPin, Trophy, CheckCircle2 } from "lucide-react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import { SharedProfileActions, VerificationStatusBadge } from "./SharedProfileHeader";
import { ProfileEcosystemSection } from "@/components/profile/ProfileEcosystemSection";
import { ConnectEntityButton } from "@/components/ecosystem/ConnectEntityButton";
import { EsportCard } from "@/components/card/EsportCard";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";

export function VenueProfileTemplate({ profile }: { profile: UnifiedProfileDetail }) {
  const { attributes, gallery = [] } = profile;
  const venueType = attributes.venue_type || "Arena Gaming";
  const capacity = typeof attributes.capacity_units === "number" ? attributes.capacity_units : 0;
  const isTournamentReady = Boolean(attributes.is_tournament_ready);
  const businessAddress = attributes.business_address || profile.regionName;
  const operatingHours = attributes.operating_hours || "Sesuai jadwal pengelola venue";
  const facilities = Array.isArray(attributes.facilities) ? (attributes.facilities as string[]) : [];
  const card = mapProfileToCardVariantItem(profile);
  const allRelations = Object.values(profile.groupedRelations || {}).flat();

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
                Venue / Arena
              </span>
              <span className="text-xs font-mono text-[#8E97B4]">{profile.esportId}</span>
              <VerificationStatusBadge
                status={profile.verificationStatus}
                badgeNo={profile.verifiedBadgeNo}
              />
              {isTournamentReady && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1D1A12] border border-[#D4AF37]/50 text-[#D4AF37] text-xs font-mono font-semibold">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Siap Turnamen</span>
                </span>
              )}
            </div>

            <div>
              <h1 className="font-heading text-3xl sm:text-4xl font-bold uppercase text-white tracking-tight">
                {profile.displayName}
              </h1>
              <p className="text-xs font-mono text-[#C8CEEA] mt-1 uppercase">
                {venueType} • {profile.regionName}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#242456]">
              <ConnectEntityButton targetProfile={profile} isOwner={profile.isOwner} />
              <SharedProfileActions profile={profile} isOwner={profile.isOwner} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-center">
              <div className="font-heading text-3xl font-bold text-white">{capacity}</div>
              <div className="text-xs font-mono text-[#8E97B4] mt-1">Unit Station</div>
            </div>
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-center flex flex-col justify-center">
              <div className="text-sm font-bold text-white">Jam Operasional</div>
              <div className="text-xs font-mono text-[#8E97B4] mt-1">{operatingHours}</div>
            </div>
            <div className="p-4 rounded-xl bg-[#0C0C26] border border-[#242456] text-center flex flex-col justify-center items-center">
              <div className="text-xs font-bold text-white truncate max-w-full">
                {businessAddress}
              </div>
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(`${businessAddress}, ${profile.regionName}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-[#FF4D79] hover:text-white inline-flex items-center gap-1 mt-1"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Buka Peta</span>
              </a>
            </div>
          </div>

          {facilities.length > 0 && (
            <div className="p-5 rounded-2xl bg-[#0C0C26] border border-[#242456]">
              <h2 className="text-xs font-mono uppercase text-[#8E97B4] mb-3">Fasilitas Arena</h2>
              <div className="flex flex-wrap gap-2">
                {facilities.map((fac) => (
                  <span
                    key={fac}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14143A] border border-[#242456] text-xs text-[#C8CEEA]"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#2BB673]" />
                    <span>{fac.replace(/_/g, " ")}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div>
            <h2 className="font-heading text-lg font-bold uppercase text-white mb-4">
              Ekosistem Terhubung ({allRelations.length})
            </h2>
            <ProfileEcosystemSection profile={profile} isOwner={profile.isOwner} />
          </div>

          {gallery.length > 0 && (
            <div>
              <h2 className="font-heading text-lg font-bold uppercase text-white mb-3">
                Galeri Venue
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {gallery.map((photo) => (
                  <div
                    key={photo.id}
                    className="relative aspect-video rounded-xl overflow-hidden border border-[#242456]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo.url} alt="Venue" className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
