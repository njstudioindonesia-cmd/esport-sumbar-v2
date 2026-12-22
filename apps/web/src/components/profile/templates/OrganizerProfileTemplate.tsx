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
} from "lucide-react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import type { TournamentSummary } from "@/lib/services/tournaments";
import {
  ProfileViewLayout,
  EditorialEcosystemSection,
} from "@/components/profile/ProfileViewLayout";

interface OrganizerProfileTemplateProps {
  profile: UnifiedProfileDetail;
  hostedTournaments?: TournamentSummary[];
}

export function OrganizerProfileTemplate({
  profile,
  hostedTournaments = [],
}: OrganizerProfileTemplateProps) {
  const [activeTab, setActiveTab] = useState<string>("events");
  const attrs = profile.attributes || {};
  const isVerified = profile.verificationStatus === "verified";

  const totalEvents = hostedTournaments.length || Number(attrs.total_events_hosted) || 0;
  const ratedEvents =
    hostedTournaments.filter((t) => t.isRated).length || Number(attrs.rated_events_hosted) || 0;
  const totalParticipants = Number(attrs.total_participants_served) || 0;

  return (
    <ProfileViewLayout
      profile={profile}
      entityBadge="Event Organizer (EO)"
      title={profile.displayName}
      subtitle={
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs">
          <span className="inline-flex items-center gap-1.5 text-[#D8A93A]">
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            {profile.regionName}
          </span>
          {attrs.organization_type && (
            <>
              <span className="text-white/25">/</span>
              <span className="text-[#F7F6F2]">{attrs.organization_type}</span>
            </>
          )}
        </div>
      }
      statusNote={
        isVerified ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#191409] border border-[#D8A93A]/55 text-[#F6D776] text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>EO Terverifikasi Resmi (Berhak Turnamen Rated)</span>
          </span>
        ) : (
          <span className="px-2.5 py-0.5 rounded-md bg-[#0F241B] border border-[#2BB673]/40 text-[#6EE7B7] text-xs font-semibold">
            EO Disetujui Admin (Open &amp; Ajukan Rated)
          </span>
        )
      }
      heroBio={profile.bio || undefined}
      heroMetrics={[
        { label: "Reputasi OVR", value: profile.rating?.ovr ?? 58, accent: "gold" },
        { label: "Total Event", value: totalEvents },
        { label: "Event Rated", value: ratedEvents, accent: "crimson" },
        { label: "Total Peserta", value: totalParticipants },
      ]}
      extraActions={
        profile.isOwner ? (
          <Link
            href={`/me/organizer/tournaments/new?org=${profile.id}`}
            className="btn-v5-primary min-h-[42px] px-4 py-2 text-xs"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>Buat Turnamen Baru</span>
          </Link>
        ) : undefined
      }
      tabs={[
        { id: "events", label: `Turnamen Diselenggarakan (${hostedTournaments.length})` },
        { id: "ecosystem", label: "Jaringan Mitra Ekosistem" },
        { id: "about", label: "Profil Penyelenggara" },
      ]}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {activeTab === "events" && (
        <section>
          {hostedTournaments.length === 0 ? (
            <div className="py-12 border-y border-[#111216]/14 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <Trophy className="w-7 h-7 text-[#8A6208] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="font-heading text-2xl font-black uppercase text-[#111216]">
                    Belum Ada Turnamen Diterbitkan
                  </h2>
                  <p className="text-sm text-[#4E5260] mt-1">
                    Penyelenggara ini belum menerbitkan jadwal turnamen publik.
                  </p>
                </div>
              </div>
              {profile.isOwner && (
                <Link
                  href={`/me/organizer/tournaments/new?org=${profile.id}`}
                  className="btn-v5-primary text-xs uppercase tracking-wider shrink-0"
                >
                  <PlusCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Terbitkan Turnamen Pertama</span>
                </Link>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[#111216]/14 border-y border-[#111216]/14">
              {hostedTournaments.map((t) => (
                <Link
                  key={t.id}
                  href={`/tournaments/${t.slug}`}
                  className="group py-6 grid grid-cols-1 md:grid-cols-12 gap-4 md:items-center hover:bg-[#111216]/[0.03] px-2 -mx-2 transition-colors"
                >
                  <div className="md:col-span-6">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-wider mb-1.5">
                      <span className="font-bold text-[#8A6208]">{t.gameShort}</span>
                      <span className="text-[#4E5260]">/</span>
                      {t.isRated ? (
                        <span className="font-bold text-[#157A4B]">Resmi Ber-Rating</span>
                      ) : (
                        <span className="text-[#4E5260]">Open / Non-Rated</span>
                      )}
                    </div>
                    <h3 className="font-heading text-2xl font-black uppercase text-[#111216] group-hover:text-[#B80D3B] transition-colors">
                      {t.title}
                    </h3>
                  </div>

                  <div className="md:col-span-3 flex flex-wrap md:flex-col gap-x-4 gap-y-1 text-xs font-mono text-[#4E5260]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#8A6208]" aria-hidden="true" />
                      {new Date(t.startAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        timeZone: "Asia/Jakarta",
                      })}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#B80D3B]" aria-hidden="true" />
                      {t.registeredCount}/{t.maxParticipants} Slot
                    </span>
                  </div>

                  <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-4">
                    <span className="font-heading text-xl font-black text-[#111216] tabular-nums">
                      {t.prizePoolIdr > 0
                        ? `Rp ${t.prizePoolIdr.toLocaleString("id-ID")}`
                        : "Turnamen Komunitas"}
                    </span>
                    <ArrowRight className="w-4 h-4 text-[#4E5260] group-hover:text-[#B80D3B] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === "ecosystem" && (
        <EditorialEcosystemSection
          profile={profile}
          isOwner={Boolean(profile.isOwner)}
        />
      )}

      {activeTab === "about" && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-x-12 border-y border-[#111216]/14">
          <div className="py-5 border-b border-[#111216]/14">
            <span className="font-mono text-xs uppercase text-[#4E5260] block">
              Jenis Penyelenggara
            </span>
            <p className="font-heading text-xl font-black uppercase text-[#111216] mt-1">
              {attrs.organization_type || "Event Organizer Esport"}
            </p>
          </div>
          <div className="py-5 border-b border-[#111216]/14">
            <span className="font-mono text-xs uppercase text-[#4E5260] block">
              Cakupan Operasional
            </span>
            <p className="font-heading text-xl font-black uppercase text-[#111216] mt-1">
              {attrs.coverage_area || profile.regionName}
            </p>
          </div>
          <div className="py-5 border-b md:border-b-0 border-[#111216]/14">
            <span className="font-mono text-xs uppercase text-[#4E5260] block">Tahun Berdiri</span>
            <p className="font-heading text-xl font-black text-[#111216] mt-1 tabular-nums">
              {attrs.founded_year || "2026"}
            </p>
          </div>
          <div className="py-5">
            <span className="font-mono text-xs uppercase text-[#4E5260] block">
              Status Hak Rating Turnamen
            </span>
            <p className="text-sm font-semibold text-[#111216] mt-1 leading-relaxed">
              {isVerified
                ? "Terverifikasi Emas: Otomatis Ber-Rating (Tier 3 hingga Tier 4) dan dapat mengajukan Tier 1 atau Tier 2 ke Admin."
                : "Disetujui Admin: Dapat langsung membuat Turnamen Open dan mengajukan Turnamen Tier 1 sampai Tier 4 Ber-Rating ke Admin ESPORT SUMBAR."}
            </p>
          </div>
        </section>
      )}
    </ProfileViewLayout>
  );
}
