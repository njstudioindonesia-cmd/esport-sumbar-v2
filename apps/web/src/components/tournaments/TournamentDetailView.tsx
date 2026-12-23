"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Calendar,
  MapPin,
  Users,
  ShieldCheck,
  Award,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Settings,
  ExternalLink,
  ArrowLeft,
  Sparkles,
} from "lucide-react";
import { getSpecialCardMeta, TOURNAMENT_TIER_CONFIG } from "@esport-sumbar/domain";
import type { TournamentDetail } from "@/lib/services/tournaments";
import type { ManagedProfileSummary } from "@/lib/services/managed-profiles";
import { registerForTournamentAction } from "@/app/actions/tournaments";
import { RevealBlock } from "@/components/motion/EditorialMotion";

interface TeamRosterOption {
  teamProfileId: string;
  players: Array<{ id: string; displayName: string; ign: string | null }>;
  coaches: Array<{ id: string; displayName: string; ign: string | null }>;
}

interface TournamentDetailViewProps {
  tournament: TournamentDetail;
  eligibleProfiles: ManagedProfileSummary[];
  teamRosters: Record<string, TeamRosterOption>;
  isAuthenticated: boolean;
}

const FORMAT_LABELS: Record<string, string> = {
  single_elimination: "Single Elimination",
  double_elimination: "Double Elimination",
  group_playoff: "Group Stage + Playoff",
  round_robin: "Liga / Round Robin",
  swiss: "Swiss System",
  battle_royale_points: "Battle Royale Points",
};

function getSafeTournamentContactLink(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || /[\r\n\u0000-\u001F\u007F]/.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") {
      return parsed.toString();
    }
    if (parsed.protocol === "mailto:") {
      const recipient = parsed.pathname.trim();
      if (recipient && recipient.includes("@") && !recipient.includes(" ")) {
        return parsed.toString();
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function TournamentDetailView({
  tournament,
  eligibleProfiles,
  teamRosters,
  isAuthenticated,
}: TournamentDetailViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"overview" | "participants" | "matches">("overview");

  // Registration State (100% preserved)
  const [selectedProfileId, setSelectedProfileId] = useState(eligibleProfiles[0]?.id || "");
  const [selectedRosterIds, setSelectedRosterIds] = useState<string[]>(() => {
    const first = eligibleProfiles[0];
    if (first && first.entityType === "team" && teamRosters[first.id]) {
      return teamRosters[first.id].players
        .slice(0, tournament.maxRosterSize)
        .map((p) => p.id);
    }
    return [];
  });
  const [selectedCoachId, setSelectedCoachId] = useState<string>("");
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>({});
  const [isRegistering, setIsRegistering] = useState(false);
  const [regResult, setRegResult] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const tierSpec =
    TOURNAMENT_TIER_CONFIG[tournament.tier] || TOURNAMENT_TIER_CONFIG.unrated;

  const selectedProfile = eligibleProfiles.find((p) => p.id === selectedProfileId);
  const activeTeamRoster = selectedProfile ? teamRosters[selectedProfile.id] : undefined;

  const handleProfileSwitch = (pid: string) => {
    setSelectedProfileId(pid);
    const roster = teamRosters[pid];
    if (roster) {
      setSelectedRosterIds(
        roster.players.slice(0, tournament.maxRosterSize).map((p) => p.id)
      );
      setSelectedCoachId(roster.coaches[0]?.id || "");
    } else {
      setSelectedRosterIds([]);
      setSelectedCoachId("");
    }
  };

  const toggleRosterPlayer = (pid: string) => {
    setSelectedRosterIds((prev) =>
      prev.includes(pid) ? prev.filter((id) => id !== pid) : [...prev, pid]
    );
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProfileId) return;
    setRegResult(null);
    setIsRegistering(true);
    try {
      const res = await registerForTournamentAction({
        tournamentId: tournament.id,
        participantProfileId: selectedProfileId,
        rosterPlayerIds:
          tournament.entryType === "solo" ? [selectedProfileId] : selectedRosterIds,
        coachProfileId: selectedCoachId || null,
        customAnswers,
      });

      if (!res.success) {
        setRegResult({ type: "err", text: res.error || "Gagal mendaftar turnamen." });
      } else {
        setRegResult({
          type: "ok",
          text: res.message || "Pendaftaran berhasil dikirim!",
        });
        router.refresh();
      }
    } finally {
      setIsRegistering(false);
    }
  };

  const regById = new Map(tournament.registrations.map((r) => [r.id, r]));
  const safeContactLink = getSafeTournamentContactLink(tournament.contactLink);

  const tabs = [
    { id: "overview" as const, label: "Klasifikasi & Aturan" },
    {
      id: "participants" as const,
      label: `Peserta (${tournament.registeredCount}/${tournament.maxParticipants})`,
    },
    {
      id: "matches" as const,
      label: `Pertandingan & Skor (${tournament.matches.length})`,
    },
  ];

  return (
    <div className="-mx-4 sm:-mx-6 lg:-mx-8 -mt-8 flex flex-col">
      {/* ================================================================ */}
      {/* SECTION 1: ARENA OBSIDIAN (#0B0C10) EDITORIAL MASTHEAD           */}
      {/* ================================================================ */}
      <section className="relative bg-[#0B0C10] text-[#F7F6F2] px-4 sm:px-6 lg:px-10 pt-8 pb-10 border-b border-white/12 overflow-hidden">
        {tournament.bannerUrl && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={tournament.bannerUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0B0C10] via-[#0B0C10]/85 to-[#0B0C10]/70 pointer-events-none"
            />
          </>
        )}

        <div className="relative z-10 flex flex-col gap-6">
          {/* Top Navigation + EO Control Link */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
            <Link
              href="/tournaments"
              className="inline-flex items-center gap-2 text-xs font-mono text-[#A8ABB6] hover:text-[#F7F6F2] min-h-[40px] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Kembali ke Daftar Turnamen</span>
            </Link>

            {tournament.canManage && (
              <Link
                href={`/me/organizer/tournaments/${tournament.id}`}
                className="btn-v5-outline-dark text-xs py-2 min-h-[42px]"
              >
                <Settings className="w-4 h-4 text-[#D8A93A]" aria-hidden="true" />
                <span>Panel Kontrol EO (Kelola Peserta &amp; Skor)</span>
              </Link>
            )}
          </div>

          {/* Metadata Line + Bold Title */}
          <div className="max-w-4xl">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-xs uppercase">
              <span className="font-bold text-[#FF4D79]">{tournament.gameName}</span>
              <span aria-hidden="true" className="text-white/25">
                /
              </span>
              <span className="font-bold text-[#D8A93A]">
                {tierSpec.shortLabel} ({tierSpec.tierWeight}x Rating)
              </span>
              <span aria-hidden="true" className="text-white/25">
                /
              </span>
              {tournament.isRated ? (
                <span className="inline-flex items-center gap-1 font-bold text-[#34D399]">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  Resmi Ber-Rating ESBR
                </span>
              ) : tournament.ratingApprovalStatus === "pending_admin" ? (
                <span className="font-bold text-[#FBBF24]">Menunggu Pengesahan Rating Admin</span>
              ) : (
                <span className="text-[#A8ABB6]">Open / Non-Rated</span>
              )}
            </div>

            <h1 className="font-heading text-3xl sm:text-5xl lg:text-6xl font-black uppercase text-[#F7F6F2] tracking-tight leading-[0.96] mt-3">
              {tournament.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[#A8ABB6] mt-4">
              <Link
                href={
                  tournament.organizer.slug
                    ? `/organizer/${tournament.organizer.slug}`
                    : "/tournaments"
                }
                className="inline-flex items-center gap-1.5 hover:text-[#D8A93A] transition-colors"
              >
                <Award className="w-4 h-4 text-[#D8A93A]" aria-hidden="true" />
                <span>
                  EO:{" "}
                  <strong className="font-bold text-[#F7F6F2]">
                    {tournament.organizer.displayName}
                  </strong>
                </span>
                {(() => {
                  const orgSpecial = tournament.organizer.specialCardType
                    ? getSpecialCardMeta(tournament.organizer.specialCardType)
                    : null;
                  if (!orgSpecial) return null;
                  return (
                    <span
                      title={tournament.organizer.specialCardLabel || orgSpecial.name}
                      className="inline-flex items-center gap-1 px-1.5 py-[1px] rounded font-mono text-[9.5px] font-extrabold uppercase border"
                      style={{
                        borderColor: `${orgSpecial.primaryAccent}85`,
                        color: orgSpecial.primaryAccent,
                        backgroundColor: `${orgSpecial.primaryAccent}1A`,
                      }}
                    >
                      <Sparkles className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                      <span>{orgSpecial.shortLabel}</span>
                    </span>
                  );
                })()}
              </Link>

              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#D8A93A]" aria-hidden="true" />
                <span>
                  {new Date(tournament.startAt).toLocaleString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "Asia/Jakarta",
                  })}{" "}
                  WIB
                </span>
              </span>

              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#FF4D79]" aria-hidden="true" />
                <span>
                  {tournament.mode.toUpperCase()} / {tournament.venueName || tournament.regionName}
                </span>
              </span>
            </div>
          </div>

          {/* Open Divided Masthead Telemetry Strip (Zero Floating Box) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-white/12 pt-6 gap-y-5">
            <div className="pr-4">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#A8ABB6] block">
                Total Prize Pool
              </span>
              <span className="font-heading text-2xl sm:text-3xl font-black text-[#D8A93A] tabular-nums block mt-1 leading-none">
                {tournament.prizePoolIdr > 0
                  ? `Rp ${tournament.prizePoolIdr.toLocaleString("id-ID")}`
                  : "Gratis / Trophy"}
              </span>
            </div>

            <div className="pl-4 pr-4 border-l border-white/12">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#A8ABB6] block">
                Biaya Pendaftaran
              </span>
              <span className="font-heading text-2xl sm:text-3xl font-black text-[#F7F6F2] tabular-nums block mt-1 leading-none">
                {tournament.entryFeeIdr > 0
                  ? `Rp ${tournament.entryFeeIdr.toLocaleString("id-ID")}`
                  : "GRATIS"}
              </span>
            </div>

            <div className="pr-4 lg:pl-4 lg:border-l lg:border-white/12">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#A8ABB6] block">
                Kuota Peserta
              </span>
              <span className="font-heading text-2xl sm:text-3xl font-black text-[#F7F6F2] tabular-nums block mt-1 leading-none">
                {tournament.registeredCount} / {tournament.maxParticipants}
              </span>
            </div>

            <div className="pl-4 border-l border-white/12">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#A8ABB6] block">
                Bobot ESBR Tier
              </span>
              <span className="font-heading text-2xl sm:text-3xl font-black text-[#F7F6F2] tabular-nums block mt-1 leading-none">
                {tournament.isRated ? `${tierSpec.tierWeight}x (K=${tierSpec.kFactor})` : "0x Open"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* SECTION 2: GRAPHITE OBSIDIAN (#13151C) CONTROL TAB BAR           */}
      {/* ================================================================ */}
      <div className="bg-[#13151C] border-b border-white/12 px-4 sm:px-6 lg:px-10">
        <div
          role="tablist"
          aria-label="Navigasi informasi turnamen"
          className="flex items-center gap-6 sm:gap-8 overflow-x-auto scrollbar-none"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`relative min-h-[52px] py-3.5 text-xs sm:text-sm whitespace-nowrap transition-colors cursor-pointer flex items-center ${
                  isActive
                    ? "text-[#F7F6F2] font-extrabold"
                    : "text-[#A8ABB6] hover:text-[#F7F6F2] font-semibold"
                }`}
              >
                <span>{tab.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="tournament-detail-tab"
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#D91147]"
                    transition={{ type: "spring", stiffness: 440, damping: 34 }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ================================================================ */}
      {/* SECTION 3: WARM EDITORIAL STONE (#F3F0E8) STRUCTURED CONTENT     */}
      {/* ================================================================ */}
      <section className="bg-[#F3F0E8] text-[#111216] px-4 sm:px-6 lg:px-10 py-10 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* LEFT 8 COLS: OPEN HAIRLINE SECTIONS */}
          <div className="lg:col-span-8 flex flex-col gap-10">
            {activeTab === "overview" && (
              <RevealBlock className="flex flex-col gap-10">
                {tournament.description && (
                  <div className="pb-8 border-b border-[#111216]/14">
                    <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#B80D3B]">
                      01 / Ringkasan
                    </span>
                    <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216] mt-1 mb-3">
                      Tentang Turnamen
                    </h2>
                    <p className="text-sm sm:text-base text-[#4E5260] leading-relaxed whitespace-pre-line">
                      {tournament.description}
                    </p>
                  </div>
                )}

                {/* COMPLETE CLASSIFICATION & ESBR TIER WEIGHT MATRIX (OPEN DIVIDED GRID) */}
                <div className="pb-8 border-b border-[#111216]/14">
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#8A6208]">
                    Klasifikasi &amp; Bobot Rating
                  </span>
                  <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216] mt-1 mb-5">
                    Klasifikasi Resmi Turnamen
                  </h2>

                  <dl className="grid grid-cols-2 sm:grid-cols-3 border-y border-[#111216]/16 divide-y divide-[#111216]/12">
                    <div className="py-4 pr-4">
                      <dt className="font-mono text-[10px] uppercase tracking-wider text-[#4E5260]">
                        Format Bagan
                      </dt>
                      <dd className="text-sm font-bold text-[#111216] mt-1">
                        {FORMAT_LABELS[tournament.format] || tournament.format}
                      </dd>
                    </div>
                    <div className="py-4 px-4 border-l border-[#111216]/12">
                      <dt className="font-mono text-[10px] uppercase tracking-wider text-[#4E5260]">
                        Format Seri
                      </dt>
                      <dd className="text-sm font-bold text-[#111216] mt-1 uppercase">
                        {tournament.seriesFormat}
                      </dd>
                    </div>
                    <div className="py-4 sm:pl-4 sm:border-l border-[#111216]/12">
                      <dt className="font-mono text-[10px] uppercase tracking-wider text-[#4E5260]">
                        Tipe Pendaftaran
                      </dt>
                      <dd className="text-sm font-bold text-[#111216] mt-1 uppercase">
                        {tournament.entryType === "solo"
                          ? "Solo (Individu)"
                          : `${tournament.entryType} (${tournament.minRosterSize}-${tournament.maxRosterSize} Inti)`}
                      </dd>
                    </div>
                    <div className="py-4 pr-4 border-l sm:border-l-0 border-[#111216]/12 pl-4 sm:pl-0">
                      <dt className="font-mono text-[10px] uppercase tracking-wider text-[#4E5260]">
                        Kategori Peserta
                      </dt>
                      <dd className="text-sm font-bold text-[#111216] mt-1 capitalize">
                        {tournament.ageCategory.replace("_", " ")}
                      </dd>
                    </div>
                    <div className="py-4 sm:px-4 sm:border-l border-[#111216]/12 pr-4">
                      <dt className="font-mono text-[10px] uppercase tracking-wider text-[#4E5260]">
                        Batas Rating OVR
                      </dt>
                      <dd className="text-sm font-bold text-[#111216] mt-1 tabular-nums">
                        {tournament.minOvr || tournament.maxOvr
                          ? `${tournament.minOvr ?? 40} - ${tournament.maxOvr ?? 99} OVR`
                          : "Terbuka Semua OVR"}
                      </dd>
                    </div>
                    <div className="py-4 pl-4 border-l border-[#111216]/12">
                      <dt className="font-mono text-[10px] uppercase tracking-wider text-[#4E5260]">
                        Syarat Verifikasi
                      </dt>
                      <dd className="text-sm font-bold text-[#111216] mt-1">
                        {tournament.requireVerifiedAccount ? "Wajib Verified Emas" : "Terbuka"}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4E5260]">
                    <span>
                      Kelas ESBR:{" "}
                      <strong className="font-bold text-[#111216]">{tierSpec.label}</strong>{" "}
                      (K-Factor {tierSpec.kFactor}, Bobot {tierSpec.tierWeight}x, Bonus Juara 1 +
                      {tierSpec.podiumBonus.first} pts)
                    </span>
                    <Link
                      href="/rating-rules"
                      className="link-editorial text-xs text-[#B80D3B] hover:text-[#111216]"
                    >
                      Lihat Rumus ESBR
                    </Link>
                  </div>
                </div>

                {/* PRIZE DISTRIBUTION (OPEN HAIRLINE ROWS) */}
                {tournament.prizeDistribution.length > 0 && (
                  <div className="pb-8 border-b border-[#111216]/14">
                    <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#8A6208]">
                      Apresiasi Juara
                    </span>
                    <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216] mt-1 mb-4">
                      Distribusi Hadiah
                    </h2>
                    <div className="divide-y divide-[#111216]/14 border-y border-[#111216]/16">
                      {tournament.prizeDistribution.map((p, i) => (
                        <div
                          key={i}
                          className="py-3.5 flex items-center justify-between gap-4"
                        >
                          <span className="text-sm font-bold text-[#111216]">{p.label}</span>
                          <span className="font-heading text-xl font-black text-[#8A6208] tabular-nums">
                            Rp {Number(p.amountIdr || 0).toLocaleString("id-ID")}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* RULES & TECHNICAL PROSE */}
                {(tournament.rulesMarkdown || safeContactLink) && (
                  <div>
                    {tournament.rulesMarkdown && (
                      <>
                        <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#B80D3B]">
                          Regulasi Teknis
                        </span>
                        <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216] mt-1 mb-3">
                          Peraturan &amp; Teknis Pertandingan
                        </h2>
                        <p className="text-sm text-[#4E5260] leading-relaxed whitespace-pre-line">
                          {tournament.rulesMarkdown}
                        </p>
                      </>
                    )}
                    {safeContactLink && (
                      <a
                        href={safeContactLink}
                        target={safeContactLink.startsWith("mailto:") ? undefined : "_blank"}
                        rel={
                          safeContactLink.startsWith("mailto:")
                            ? undefined
                            : "noopener noreferrer"
                        }
                        className="btn-v5-outline-light text-xs mt-5"
                      >
                        <span>Buka Grup Koordinasi Panitia</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                )}
              </RevealBlock>
            )}

            {activeTab === "participants" && (
              <div>
                <div className="flex items-baseline justify-between gap-4 pb-4 border-b-2 border-[#111216]">
                  <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216]">
                    Daftar Peserta Terdaftar
                  </h2>
                  <span className="font-mono text-xs font-bold text-[#4E5260] tabular-nums">
                    {tournament.registeredCount} / {tournament.maxParticipants} Slot
                  </span>
                </div>

                {tournament.registrations.length === 0 ? (
                  <p className="text-sm text-[#4E5260] py-10 border-b border-[#111216]/14">
                    Belum ada peserta terdaftar. Gunakan formulir pendaftaran di sisi kanan untuk
                    mendaftarkan profil Anda pertama kali.
                  </p>
                ) : (
                  <div className="divide-y divide-[#111216]/14 border-b border-[#111216]/16">
                    {tournament.registrations.map((reg, idx) => {
                      const partSpecial = reg.participantSpecialCardType
                        ? getSpecialCardMeta(reg.participantSpecialCardType)
                        : null;

                      return (
                        <div
                          key={reg.id}
                          className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#111216]/[0.025] px-2 -mx-2 transition-colors"
                        >
                          <div className="flex items-baseline gap-4 min-w-0">
                            <span className="font-mono text-xs font-bold text-[#B80D3B] tabular-nums w-8 shrink-0">
                              {String(idx + 1).padStart(2, "0")}/
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Link
                                  href={`/${reg.participantEntityType}/${reg.participantSlug}`}
                                  className="font-heading text-xl font-black uppercase text-[#111216] hover:text-[#B80D3B] truncate transition-colors"
                                >
                                  {reg.participantName}
                                </Link>
                                {partSpecial && (
                                  <span
                                    title={reg.participantSpecialCardLabel || partSpecial.name}
                                    className="inline-flex items-center gap-1 px-1.5 py-[1.5px] rounded bg-[#0B0C10] font-mono text-[9px] font-extrabold uppercase tracking-wider shrink-0"
                                    style={{
                                      color: partSpecial.primaryAccent,
                                      border: `1px solid ${partSpecial.primaryAccent}85`,
                                    }}
                                  >
                                    <Sparkles className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                                    <span>{partSpecial.shortLabel}</span>
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#4E5260] mt-0.5">
                                <span className="font-bold text-[#8A6208]">
                                  OVR {reg.participantOvr}
                                </span>
                                {reg.rosterPlayers.length > 0 && reg.entryType !== "solo" && (
                                  <span className="inline-flex flex-wrap items-center gap-1.5">
                                    <span>Roster:</span>
                                    {reg.rosterPlayers.map((rp, rpIdx) => {
                                      const rpMeta = rp.specialCardType
                                        ? getSpecialCardMeta(rp.specialCardType)
                                        : null;
                                      return (
                                        <span
                                          key={rp.id}
                                          className="inline-flex items-center gap-1"
                                        >
                                          <span>{rp.ign || rp.displayName}</span>
                                          {rpMeta && (
                                            <span
                                              className="px-1 py-[0.5px] rounded bg-[#0B0C10] text-[8.5px] font-bold uppercase"
                                              style={{ color: rpMeta.primaryAccent }}
                                            >
                                              {rpMeta.shortLabel}
                                            </span>
                                          )}
                                          {rpIdx < reg.rosterPlayers.length - 1 ? "," : ""}
                                        </span>
                                      );
                                    })}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0 pl-12 sm:pl-0">
                            {reg.finalPlacement && (
                              <span className="font-mono text-xs font-bold uppercase text-[#8A6208]">
                                Juara #{reg.finalPlacement}
                              </span>
                            )}
                            <span
                              className={`font-mono text-[11px] uppercase font-bold ${
                                reg.status === "checked_in" || reg.status === "approved"
                                  ? "text-[#0E5E3B]"
                                  : reg.status === "rejected"
                                  ? "text-[#B80D3B]"
                                  : "text-[#9A3412]"
                              }`}
                            >
                              {reg.status}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === "matches" && (
              <div>
                <div className="flex items-baseline justify-between gap-4 pb-4 border-b-2 border-[#111216]">
                  <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216]">
                    Jadwal &amp; Hasil Pertandingan
                  </h2>
                  <span className="font-mono text-xs font-bold text-[#4E5260] tabular-nums">
                    {tournament.matches.length} Match
                  </span>
                </div>

                {tournament.matches.length === 0 ? (
                  <p className="text-sm text-[#4E5260] py-10 border-b border-[#111216]/14">
                    Jadwal pertandingan belum diterbitkan oleh Event Organizer. Periksa kembali
                    setelah fase check-in peserta ditutup.
                  </p>
                ) : (
                  <div className="divide-y divide-[#111216]/14 border-b border-[#111216]/16">
                    {tournament.matches.map((m) => {
                      const sideA = m.sideARegistrationId
                        ? regById.get(m.sideARegistrationId)
                        : null;
                      const sideB = m.sideBRegistrationId
                        ? regById.get(m.sideBRegistrationId)
                        : null;
                      return (
                        <div key={m.id} className="py-5 flex flex-col gap-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#4E5260]">
                            <span className="font-bold text-[#111216]">
                              {m.roundName} / Match #{m.matchNumber}
                            </span>
                            <span
                              className={
                                m.status === "completed"
                                  ? "text-[#0E5E3B] font-bold uppercase"
                                  : "text-[#9A3412] font-bold uppercase"
                              }
                            >
                              {m.status === "completed"
                                ? m.ratingProcessedAt && tournament.isRated
                                  ? "Selesai / Rating Dihitung"
                                  : "Selesai"
                                : "Terjadwal"}
                            </span>
                          </div>

                          {m.matchMode === "head_to_head" ? (
                            <div className="grid grid-cols-11 items-center gap-2 text-center">
                              <div className="col-span-4 text-right font-heading text-lg sm:text-xl font-black uppercase text-[#111216] truncate">
                                {sideA?.participantName || "TBD"}
                              </div>
                              <div className="col-span-3 px-2 py-1.5 rounded bg-[#0B0C10] font-mono text-sm font-extrabold text-[#D8A93A] tabular-nums">
                                {m.scoreA} : {m.scoreB}
                              </div>
                              <div className="col-span-4 text-left font-heading text-lg sm:text-xl font-black uppercase text-[#111216] truncate">
                                {sideB?.participantName || "TBD"}
                              </div>
                            </div>
                          ) : (
                            <div className="text-xs font-mono text-[#4E5260]">
                              Lobby Battle Royale ({m.lobbyResults.length} tim tercatat)
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* RIGHT 4 COLS: STICKY BORDERLESS REGISTRATION PANEL */}
          <aside className="lg:col-span-4 lg:border-l lg:border-[#111216]/16 lg:pl-8 pt-8 lg:pt-0 border-t lg:border-t-0 border-[#111216]/16 sticky top-24 flex flex-col gap-5">
            <div className="flex items-baseline justify-between border-b-2 border-[#111216] pb-3">
              <h2 className="font-heading text-2xl font-black uppercase text-[#111216]">
                Pendaftaran Peserta
              </h2>
              <span className="text-xs font-mono text-[#B80D3B] font-bold tabular-nums">
                {tournament.registeredCount}/{tournament.maxParticipants}
              </span>
            </div>

            {tournament.status !== "registration_open" ? (
              <div className="py-4 border-b border-[#111216]/14 text-sm text-[#4E5260]">
                Pendaftaran saat ini tidak dibuka (Status:{" "}
                <strong className="text-[#111216] uppercase font-bold">{tournament.status}</strong>
                ).
              </div>
            ) : !isAuthenticated ? (
              <div className="flex flex-col gap-4">
                <p className="text-sm text-[#4E5260] leading-relaxed">
                  Masuk ke akun ESPORT SUMBAR Anda untuk mendaftarkan{" "}
                  <strong className="text-[#111216]">
                    {tournament.entryType === "solo" ? "Profil Atlet" : "Tim & Roster"}
                  </strong>{" "}
                  ke turnamen ini.
                </p>
                <Link
                  href={`/login?next=/tournaments/${tournament.slug}`}
                  className="btn-v5-primary w-full text-xs sm:text-sm"
                >
                  Masuk untuk Mendaftar
                </Link>
              </div>
            ) : eligibleProfiles.length === 0 ? (
              <div className="flex flex-col gap-4">
                <p className="text-sm text-[#4E5260] leading-relaxed">
                  Turnamen ini menerima tipe peserta{" "}
                  <strong className="text-[#111216]">
                    {tournament.entryType === "solo" ? "Atlet (Solo)" : "Tim / Squad"}
                  </strong>
                  . Anda belum memiliki profil yang sesuai di akun ini.
                </p>
                <Link
                  href={
                    tournament.entryType === "solo"
                      ? "/onboarding?type=player"
                      : "/onboarding?mode=org&type=team"
                  }
                  className="btn-v5-primary w-full text-xs sm:text-sm"
                >
                  {tournament.entryType === "solo"
                    ? "Buat Kartu Atlet Sekarang"
                    : "Buat Profil Tim Sekarang"}
                </Link>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="flex flex-col gap-5">
                <div>
                  <label
                    htmlFor="reg-profile-select"
                    className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#111216] block mb-1.5"
                  >
                    Pilih Profil {tournament.entryType === "solo" ? "Atlet" : "Tim"} *
                  </label>
                  <select
                    id="reg-profile-select"
                    value={selectedProfileId}
                    onChange={(e) => handleProfileSwitch(e.target.value)}
                    required
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#FAF9F5] border border-[#111216]/25 focus:border-[#D91147] text-xs font-semibold text-[#111216]"
                  >
                    {eligibleProfiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.displayName} ({p.esportId})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Team Roster Selection (Hairline Checklist, Zero Box-in-Box) */}
                {tournament.entryType !== "solo" && (
                  <div className="flex flex-col gap-3 pt-3 border-t border-[#111216]/14">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#8A6208] font-bold">
                      Pilih Roster Inti (Min {tournament.minRosterSize}, Maks{" "}
                      {tournament.maxRosterSize})
                    </span>

                    {!activeTeamRoster || activeTeamRoster.players.length === 0 ? (
                      <p className="text-xs text-[#9A3412] leading-relaxed">
                        Tim ini belum memiliki anggota roster aktif terhubung. Undang pemain
                        melalui{" "}
                        <Link
                          href="/me/ecosystem"
                          className="underline font-bold text-[#111216] hover:text-[#B80D3B]"
                        >
                          Hub Ekosistem
                        </Link>{" "}
                        terlebih dahulu.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#111216]/12 border-y border-[#111216]/16 max-h-52 overflow-y-auto">
                        {activeTeamRoster.players.map((pl) => {
                          const checked = selectedRosterIds.includes(pl.id);
                          return (
                            <label
                              key={pl.id}
                              className={`flex items-center justify-between gap-2 py-2.5 px-1 text-xs cursor-pointer transition-colors ${
                                checked
                                  ? "text-[#111216] font-bold"
                                  : "text-[#4E5260] hover:text-[#111216]"
                              }`}
                            >
                              <span className="truncate">{pl.ign || pl.displayName}</span>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleRosterPlayer(pl.id)}
                                className="w-4 h-4 accent-[#D91147] cursor-pointer"
                              />
                            </label>
                          );
                        })}
                      </div>
                    )}

                    {tournament.allowCoachSlot &&
                      activeTeamRoster &&
                      activeTeamRoster.coaches.length > 0 && (
                        <div className="pt-2">
                          <label
                            htmlFor="reg-coach-select"
                            className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#4E5260] block mb-1.5"
                          >
                            Pelatih Tim (Opsional)
                          </label>
                          <select
                            id="reg-coach-select"
                            value={selectedCoachId}
                            onChange={(e) => setSelectedCoachId(e.target.value)}
                            className="w-full min-h-[42px] px-3 rounded-lg bg-[#FAF9F5] border border-[#111216]/25 text-xs font-semibold text-[#111216]"
                          >
                            <option value="">Tanpa Pelatih</option>
                            {activeTeamRoster.coaches.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.ign || c.displayName}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                  </div>
                )}

                {/* EO Custom Fields */}
                {tournament.customFields.map((field) => (
                  <div key={field.id}>
                    <label
                      htmlFor={`custom-field-${field.id}`}
                      className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#111216] block mb-1.5"
                    >
                      {field.label} {field.required ? "*" : ""}
                    </label>
                    <input
                      id={`custom-field-${field.id}`}
                      type={field.type === "url" ? "url" : "text"}
                      required={field.required}
                      value={customAnswers[field.id] || ""}
                      onChange={(e) =>
                        setCustomAnswers((prev) => ({ ...prev, [field.id]: e.target.value }))
                      }
                      placeholder={field.placeholder || "Isi jawaban..."}
                      className="w-full min-h-[42px] px-3 rounded-lg bg-[#FAF9F5] border border-[#111216]/25 focus:border-[#D91147] text-xs text-[#111216] placeholder:text-[#4E5260]"
                    />
                  </div>
                ))}

                {regResult && (
                  <div
                    role="status"
                    className={`py-3 px-3.5 border-l-[3px] text-xs font-semibold flex items-start gap-2.5 bg-[#FAF9F5] ${
                      regResult.type === "ok"
                        ? "border-[#0E5E3B] text-[#0E5E3B]"
                        : "border-[#B80D3B] text-[#B80D3B]"
                    }`}
                  >
                    {regResult.type === "ok" ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <span>{regResult.text}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isRegistering}
                  className="btn-v5-primary w-full text-xs sm:text-sm disabled:opacity-60"
                >
                  {isRegistering ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Mengirim Pendaftaran...</span>
                    </>
                  ) : (
                    <>
                      <Users className="w-4 h-4" aria-hidden="true" />
                      <span>
                        Daftar{" "}
                        {tournament.entryType === "solo" ? "Sebagai Pemain" : "Tim Sekarang"}
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </aside>
        </div>
      </section>
    </div>
  );
}
