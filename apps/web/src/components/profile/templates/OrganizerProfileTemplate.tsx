"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Trophy,
  Users,
  ShieldCheck,
  PlusCircle,
  MapPin,
  ArrowRight,
  Award,
  Sparkles,
} from "lucide-react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import type { TournamentSummary } from "@/lib/services/tournaments";
import { EsportCard } from "@/components/card/EsportCard";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";
import { ConnectEntityButton } from "@/components/ecosystem/ConnectEntityButton";
import { ProfileEcosystemSection } from "@/components/profile/ProfileEcosystemSection";
import { ShareCardModal } from "@/components/card/ShareCardModal";

interface OrganizerProfileTemplateProps {
  profile: UnifiedProfileDetail;
  hostedTournaments?: TournamentSummary[];
}

export function OrganizerProfileTemplate({
  profile,
  hostedTournaments = [],
}: OrganizerProfileTemplateProps) {
  const [activeTab, setActiveTab] = useState<"events" | "ecosystem" | "about">("events");
  const [shareOpen, setShareOpen] = useState(false);

  const cardItem = mapProfileToCardVariantItem(profile);
  const attrs = profile.attributes || {};
  const isVerified = profile.verificationStatus === "verified";

  return (
    <div className="flex flex-col gap-8">
      {/* HERO SHOWCASE WITH TIER-MATCHED STUDIO HALO */}
      <section className="relative rounded-3xl overflow-hidden border border-white/10 bg-gradient-to-br from-[#12162E] via-[#0B0E1F] to-[#080A16] p-6 sm:p-8 lg:p-10">
        <div
          className="absolute -top-24 -right-24 w-96 h-96 rounded-full pointer-events-none opacity-35 blur-3xl"
          style={{
            background: isVerified
              ? "radial-gradient(circle, rgba(212,175,55,0.45), transparent 70%)"
              : "radial-gradient(circle, rgba(217,17,71,0.4), transparent 70%)",
          }}
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* EA FC Collector Crest Card */}
          <div className="lg:col-span-4 flex flex-col items-center">
            <EsportCard
              type="organizer"
              rarity={cardItem.rarity}
              verification={cardItem.verification}
              data={cardItem.data}
              size="md"
              interactive={true}
            />
          </div>

          {/* Organizer Identity & Reputation Metrics */}
          <div className="lg:col-span-8 flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-[#D91147]/20 border border-[#D91147]/40 text-[#FF4D79] text-xs font-mono font-bold uppercase">
                Event Organizer (EO)
              </span>
              {isVerified ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/50 text-[#F7D774] text-xs font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>EO Terverifikasi Resmi (Berhak Turnamen Rated)</span>
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full bg-white/5 border border-white/15 text-[#94A3B8] text-xs font-medium">
                  EO Terdaftar (Mode Komunitas / Non-Rated)
                </span>
              )}
            </div>

            <div>
              <h1 className="font-heading text-3xl sm:text-5xl font-extrabold uppercase text-white tracking-tight leading-none">
                {profile.displayName}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#94A3B8] mt-3 font-mono">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#F7D774]" />
                  {profile.regionName}
                </span>
                <span>{profile.esportId}</span>
                {attrs.organization_type && (
                  <span className="text-[#CBD5E1]">{attrs.organization_type}</span>
                )}
              </div>
              {profile.bio && (
                <p className="text-sm text-[#CBD5E1] mt-3 leading-relaxed max-w-2xl">
                  {profile.bio}
                </p>
              )}
            </div>

            {/* Live EO KPI Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                <span className="text-[11px] font-mono text-[#94A3B8] block">Reputasi OVR</span>
                <span className="font-heading text-2xl font-extrabold text-[#F7D774]">
                  {profile.rating?.ovr ?? 58}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                <span className="text-[11px] font-mono text-[#94A3B8] block">Total Event</span>
                <span className="font-heading text-2xl font-extrabold text-white">
                  {hostedTournaments.length || Number(attrs.total_events_hosted) || 0}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                <span className="text-[11px] font-mono text-[#94A3B8] block">Event Rated</span>
                <span className="font-heading text-2xl font-extrabold text-[#2BB673]">
                  {hostedTournaments.filter((t) => t.isRated).length ||
                    Number(attrs.rated_events_hosted) ||
                    0}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                <span className="text-[11px] font-mono text-[#94A3B8] block">Total Peserta</span>
                <span className="font-heading text-2xl font-extrabold text-white">
                  {Number(attrs.total_participants_served) || 0}
                </span>
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {profile.isOwner && (
                <Link
                  href={`/me/organizer/tournaments/new?org=${profile.id}`}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors shadow-lg"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Buat Turnamen Baru</span>
                </Link>
              )}

              <ConnectEntityButton
                targetProfile={profile}
                isOwner={Boolean(profile.isOwner)}
              />

              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Bagikan Kartu EO
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* TABS */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-3 overflow-x-auto">
        {[
          { id: "events", label: `Turnamen Diselenggarakan (${hostedTournaments.length})` },
          { id: "ecosystem", label: "Jaringan Mitra Ekosistem" },
          { id: "about", label: "Profil Penyelenggara" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === tab.id
                ? "bg-[#D91147] text-white"
                : "bg-white/[0.04] text-[#94A3B8] hover:text-white border border-white/10"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB CONTENT */}
      {activeTab === "events" && (
        <section className="flex flex-col gap-4">
          {hostedTournaments.length === 0 ? (
            <div className="p-10 rounded-3xl bg-white/[0.03] border border-white/10 text-center flex flex-col items-center gap-3">
              <Trophy className="w-10 h-10 text-[#F7D774]/50" />
              <h2 className="font-heading text-xl font-bold uppercase text-white">
                Belum Ada Turnamen Diterbitkan
              </h2>
              <p className="text-xs text-[#94A3B8] max-w-md">
                Penyelenggara ini belum menerbitkan jadwal turnamen publik.
              </p>
              {profile.isOwner && (
                <Link
                  href={`/me/organizer/tournaments/new?org=${profile.id}`}
                  className="mt-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Terbitkan Turnamen Pertama</span>
                </Link>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {hostedTournaments.map((t) => (
                <Link
                  key={t.id}
                  href={`/tournaments/${t.slug}`}
                  className="p-5 rounded-2xl bg-gradient-to-b from-[#131830] to-[#0B0E1D] border border-white/10 hover:border-[#F7D774]/50 transition-all flex flex-col justify-between gap-4 group"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-white/10 text-[#F7D774] text-[11px] font-mono font-bold uppercase">
                        {t.gameShort}
                      </span>
                      {t.isRated ? (
                        <span className="px-2.5 py-0.5 rounded-md bg-[#2BB673]/15 border border-[#2BB673]/40 text-[#2BB673] text-[11px] font-semibold">
                          Resmi Ber-Rating
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-md bg-white/5 border border-white/10 text-[#94A3B8] text-[11px]">
                          Open / Non-Rated
                        </span>
                      )}
                    </div>
                    <h3 className="font-heading text-xl font-bold text-white group-hover:text-[#F7D774] transition-colors">
                      {t.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#94A3B8] mt-2">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#F7D774]" />
                        {new Date(t.startAt).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          timeZone: "Asia/Jakarta",
                        })}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-[#FF4D79]" />
                        {t.registeredCount}/{t.maxParticipants} Slot
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/10">
                    <span className="font-heading text-lg font-extrabold text-[#F7D774]">
                      {t.prizePoolIdr > 0
                        ? `Rp ${t.prizePoolIdr.toLocaleString("id-ID")}`
                        : "Turnamen Komunitas"}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-white group-hover:text-[#FF4D79]">
                      Detail <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === "ecosystem" && (
        <ProfileEcosystemSection
          profile={profile}
          isOwner={Boolean(profile.isOwner)}
        />
      )}

      {activeTab === "about" && (
        <section className="p-6 rounded-3xl bg-white/[0.03] border border-white/10 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-xs font-mono text-[#94A3B8] uppercase">Jenis Penyelenggara</span>
            <p className="text-white font-semibold mt-1">
              {attrs.organization_type || "Event Organizer Esport"}
            </p>
          </div>
          <div>
            <span className="text-xs font-mono text-[#94A3B8] uppercase">Cakupan Operasional</span>
            <p className="text-white font-semibold mt-1">
              {attrs.coverage_area || profile.regionName}
            </p>
          </div>
          <div>
            <span className="text-xs font-mono text-[#94A3B8] uppercase">Tahun Berdiri</span>
            <p className="text-white font-semibold mt-1">{attrs.founded_year || "2026"}</p>
          </div>
          <div>
            <span className="text-xs font-mono text-[#94A3B8] uppercase">
              Status Hak Rating Turnamen
            </span>
            <p className="text-white font-semibold mt-1">
              {isVerified
                ? "Terverifikasi: Otomatis Ber-Rating (Tier 3-4) & Dapat Mengajukan Tier 1-2"
                : "Terdaftar: Dapat Menyelenggarakan Turnamen Open / Non-Rated"}
            </p>
          </div>
        </section>
      )}

      <ShareCardModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        cardData={{
          type: "organizer",
          rarity: cardItem.rarity,
          verification: cardItem.verification,
          data: cardItem.data,
        }}
      />
    </div>
  );
}
