"use client";

import React from "react";
import Link from "next/link";
import { MapPin, Trophy, CheckCircle2, Monitor } from "lucide-react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import {
  ProfileViewLayout,
  EditorialEcosystemSection,
} from "@/components/profile/ProfileViewLayout";
import { VenueBookingWidget } from "@/components/venue/VenueBookingWidget";
import type { VenueZoneItem } from "@/lib/services/venue-booking";

export function VenueProfileTemplate({ profile }: { profile: UnifiedProfileDetail }) {
  const { attributes, gallery = [] } = profile;
  const venueType = attributes.venue_type || "Arena Gaming";
  const capacity = typeof attributes.capacity_units === "number" ? attributes.capacity_units : 0;
  const isTournamentReady = Boolean(attributes.is_tournament_ready);
  const businessAddress = attributes.business_address || profile.regionName;
  const operatingHours = attributes.operating_hours || "Sesuai jadwal pengelola venue";
  const facilities = Array.isArray(attributes.facilities) ? (attributes.facilities as string[]) : [];
  const initialZones = Array.isArray(attributes.__venueZones)
    ? (attributes.__venueZones as VenueZoneItem[])
    : undefined;

  return (
    <ProfileViewLayout
      profile={profile}
      entityBadge="Venue / Arena"
      title={profile.displayName}
      subtitle={
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs uppercase">
          <span className="text-[#F7F6F2] font-semibold">{venueType}</span>
          <span className="text-white/25">/</span>
          <span className="text-[#D8A93A]">{profile.regionName}</span>
        </div>
      }
      statusNote={
        isTournamentReady ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#191409] border border-[#D8A93A]/55 text-[#D8A93A] text-xs font-mono font-semibold">
            <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Siap Turnamen</span>
          </span>
        ) : undefined
      }
      heroBio={profile.bio || undefined}
      heroMetrics={[
        { label: "Unit Station", value: capacity, accent: "gold" },
        { label: "Jam Operasional", value: operatingHours },
        { label: "Wilayah", value: profile.regionName || "Sumbar" },
      ]}
      extraActions={
        profile.isOwner ? (
          <Link
            href={`/me/venue?venue=${profile.id}`}
            className="btn-v5-primary min-h-[42px] px-4 py-2 text-xs"
          >
            <Monitor className="w-4 h-4" aria-hidden="true" />
            <span>Kelola Zona PC &amp; Booking</span>
          </Link>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-12">
        {/* Address & Map Strip */}
        <div className="pb-8 border-b border-[#111216]/14 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#B80D3B] block">
              Lokasi &amp; Operasional Arena
            </span>
            <p className="font-heading text-2xl font-black uppercase text-[#111216] mt-1">
              {businessAddress}
            </p>
            <p className="text-sm text-[#4E5260] mt-0.5">
              Jam buka: <strong className="text-[#111216]">{operatingHours}</strong>
            </p>
          </div>
          <a
            href={`https://maps.google.com/?q=${encodeURIComponent(`${businessAddress}, ${profile.regionName}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-v5-outline-light text-xs uppercase tracking-wider shrink-0"
          >
            <MapPin className="w-4 h-4" aria-hidden="true" />
            <span>Buka Peta</span>
          </a>
        </div>

        {/* Interactive PC Rental / Warnet / Bootcamp Booking Section */}
        <VenueBookingWidget
          venueProfileId={profile.id}
          venueName={profile.displayName}
          venueSlug={profile.slug}
          isOwner={Boolean(profile.isOwner)}
          initialZones={initialZones}
        />

        {/* Facilities Hairline List */}
        {facilities.length > 0 && (
          <div className="pb-8 border-b border-[#111216]/14">
            <h2 className="font-heading text-2xl font-black uppercase text-[#111216] pb-3 border-b-2 border-[#111216] mb-5">
              Fasilitas Arena
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-3">
              {facilities.map((fac) => (
                <div
                  key={fac}
                  className="inline-flex items-center gap-2.5 text-sm font-medium text-[#111216] capitalize"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#157A4B] shrink-0" aria-hidden="true" />
                  <span>{fac.replace(/_/g, " ")}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Connected Ecosystem */}
        <EditorialEcosystemSection profile={profile} isOwner={profile.isOwner} />

        {/* Gallery */}
        {gallery.length > 0 && (
          <div>
            <h2 className="font-heading text-2xl font-black uppercase text-[#111216] pb-3 border-b-2 border-[#111216] mb-5">
              Galeri Venue
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {gallery.map((photo) => (
                <div
                  key={photo.id}
                  className="relative aspect-video rounded-md overflow-hidden border border-[#111216]/14"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.url} alt="Venue" className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </ProfileViewLayout>
  );
}
