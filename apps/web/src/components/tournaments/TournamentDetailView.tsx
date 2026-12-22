"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Trophy,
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
  SlidersHorizontal,
  ArrowLeft,
  Sparkles,
} from "lucide-react";
import { TOURNAMENT_TIER_CONFIG } from "@esport-sumbar/domain";
import type { TournamentDetail } from "@/lib/services/tournaments";
import type { ManagedProfileSummary } from "@/lib/services/managed-profiles";
import { registerForTournamentAction } from "@/app/actions/tournaments";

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

export function TournamentDetailView({
  tournament,
  eligibleProfiles,
  teamRosters,
  isAuthenticated,
}: TournamentDetailViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"overview" | "participants" | "matches">("overview");

  // Registration State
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

  return (
    <div className="flex flex-col gap-6">
      {/* Top Back + EO Control Link */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/tournaments"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#94A3B8] hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Daftar Turnamen</span>
        </Link>

        {tournament.canManage && (
          <Link
            href={`/me/organizer/tournaments/${tournament.id}`}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#E5C454] text-[#090B17] text-xs font-extrabold inline-flex items-center gap-2 transition-colors shadow-md"
          >
            <Settings className="w-4 h-4" />
            <span>Panel Kontrol EO (Kelola Peserta &amp; Skor)</span>
          </Link>
        )}
      </div>

      {/* HERO BANNER */}
      <section className="relative rounded-3xl overflow-hidden border border-white/10 bg-gradient-to-br from-[#171228] via-[#0C1023] to-[#070916] p-6 sm:p-8 lg:p-10">
        {tournament.bannerUrl && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={tournament.bannerUrl}
            alt={tournament.title}
            className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#070916] via-[#070916]/70 to-transparent pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-3 py-1 rounded-lg bg-[#D91147]/20 border border-[#D91147]/50 text-[#FF4D79] text-xs font-mono font-bold uppercase">
                {tournament.gameName}
              </span>
              <span className="px-3 py-1 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/45 text-[#F7D774] text-xs font-mono font-bold">
                {tierSpec.shortLabel} ({tierSpec.tierWeight}x Rating)
              </span>
              {tournament.isRated ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#2BB673]/20 border border-[#2BB673]/45 text-[#34D399] text-xs font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Resmi Ber-Rating ESBR
                </span>
              ) : tournament.ratingApprovalStatus === "pending_admin" ? (
                <span className="px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-semibold">
                  Menunggu Pengesahan Rating Admin
                </span>
              ) : (
                <span className="px-3 py-1 rounded-lg bg-white/10 border border-white/15 text-[#CBD5E1] text-xs">
                  Open / Non-Rated
                </span>
              )}
            </div>

            <h1 className="font-heading text-3xl sm:text-5xl font-extrabold uppercase text-white tracking-tight leading-[1.04]">
              {tournament.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#CBD5E1] mt-4">
              <Link
                href={tournament.organizer.slug ? `/organizer/${tournament.organizer.slug}` : "/tournaments"}
                className="inline-flex items-center gap-1.5 hover:text-[#F7D774] transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#F7D774]" />
                <span>
                  EO: <strong className="text-white">{tournament.organizer.displayName}</strong>
                </span>
              </Link>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#F7D774]" />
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
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#FF4D79]" />
                {tournament.mode.toUpperCase()} • {tournament.venueName || tournament.regionName}
              </span>
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-[#0D1124]/90 backdrop-blur-md border border-[#F7D774]/35 shrink-0 min-w-[220px]">
            <span className="text-[11px] font-mono uppercase text-[#94A3B8] block">
              Total Prize Pool
            </span>
            <span className="font-heading text-3xl font-extrabold text-[#F7D774] block mt-0.5">
              {tournament.prizePoolIdr > 0
                ? `Rp ${tournament.prizePoolIdr.toLocaleString("id-ID")}`
                : "Gratis / Trophy"}
            </span>
            <div className="flex items-center justify-between text-xs text-[#CBD5E1] mt-2 pt-2 border-t border-white/10">
              <span>Biaya Daftar</span>
              <strong className="text-white">
                {tournament.entryFeeIdr > 0
                  ? `Rp ${tournament.entryFeeIdr.toLocaleString("id-ID")}`
                  : "GRATIS"}
              </strong>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN TWO-COLUMN LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: TABS & CONTENT */}
        <div className="lg:col-span-8 flex flex-col gap-5">
          <div className="flex items-center gap-2 border-b border-white/10 pb-3 overflow-x-auto">
            {[
              { id: "overview", label: "Klasifikasi & Aturan" },
              {
                id: "participants",
                label: `Peserta (${tournament.registeredCount}/${tournament.maxParticipants})`,
              },
              { id: "matches", label: `Pertandingan & Skor (${tournament.matches.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-[#D91147] text-white"
                    : "bg-white/[0.04] border border-white/10 text-[#94A3B8] hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === "overview" && (
            <div className="flex flex-col gap-5">
              {tournament.description && (
                <div className="p-6 rounded-3xl bg-[#0D1124] border border-white/10">
                  <h2 className="font-heading text-lg font-bold uppercase text-white mb-2">
                    Tentang Turnamen
                  </h2>
                  <p className="text-sm text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                    {tournament.description}
                  </p>
                </div>
              )}

              {/* COMPLETE CLASSIFICATION MATRIX */}
              <div className="p-6 rounded-3xl bg-[#0D1124] border border-white/10">
                <div className="flex items-center gap-2 mb-4">
                  <SlidersHorizontal className="w-4 h-4 text-[#F7D774]" />
                  <h2 className="font-heading text-lg font-bold uppercase text-white">
                    Klasifikasi Resmi Turnamen
                  </h2>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-[#070A16] border border-white/10">
                    <span className="text-[10px] font-mono text-[#94A3B8] uppercase block">
                      Format Bagan
                    </span>
                    <span className="text-white font-bold mt-1 block">
                      {FORMAT_LABELS[tournament.format] || tournament.format}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#070A16] border border-white/10">
                    <span className="text-[10px] font-mono text-[#94A3B8] uppercase block">
                      Format Seri
                    </span>
                    <span className="text-white font-bold mt-1 block uppercase">
                      {tournament.seriesFormat}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#070A16] border border-white/10">
                    <span className="text-[10px] font-mono text-[#94A3B8] uppercase block">
                      Tipe Pendaftaran
                    </span>
                    <span className="text-white font-bold mt-1 block uppercase">
                      {tournament.entryType === "solo"
                        ? "Solo (Individu)"
                        : `${tournament.entryType} (${tournament.minRosterSize}-${tournament.maxRosterSize} Inti)`}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#070A16] border border-white/10">
                    <span className="text-[10px] font-mono text-[#94A3B8] uppercase block">
                      Kategori Peserta
                    </span>
                    <span className="text-white font-bold mt-1 block capitalize">
                      {tournament.ageCategory.replace("_", " ")}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#070A16] border border-white/10">
                    <span className="text-[10px] font-mono text-[#94A3B8] uppercase block">
                      Batas Rating OVR
                    </span>
                    <span className="text-white font-bold mt-1 block">
                      {tournament.minOvr || tournament.maxOvr
                        ? `${tournament.minOvr ?? 40} - ${tournament.maxOvr ?? 99} OVR`
                        : "Terbuka Semua OVR"}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#070A16] border border-white/10">
                    <span className="text-[10px] font-mono text-[#94A3B8] uppercase block">
                      Syarat Verifikasi
                    </span>
                    <span className="text-white font-bold mt-1 block">
                      {tournament.requireVerifiedAccount ? "Wajib Verified Emas" : "Terbuka"}
                    </span>
                  </div>
                </div>
              </div>

              {/* PRIZE DISTRIBUTION */}
              {tournament.prizeDistribution.length > 0 && (
                <div className="p-6 rounded-3xl bg-[#0D1124] border border-white/10">
                  <div className="flex items-center gap-2 mb-4">
                    <Award className="w-4 h-4 text-[#F7D774]" />
                    <h2 className="font-heading text-lg font-bold uppercase text-white">
                      Distribusi Hadiah
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {tournament.prizeDistribution.map((p, i) => (
                      <div
                        key={i}
                        className="p-4 rounded-2xl bg-[#070A16] border border-[#F7D774]/25 flex flex-col"
                      >
                        <span className="text-xs font-mono text-[#94A3B8]">{p.label}</span>
                        <span className="font-heading text-xl font-extrabold text-[#F7D774] mt-1">
                          Rp {Number(p.amountIdr || 0).toLocaleString("id-ID")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* RULES */}
              {tournament.rulesMarkdown && (
                <div className="p-6 rounded-3xl bg-[#0D1124] border border-white/10">
                  <h2 className="font-heading text-lg font-bold uppercase text-white mb-2">
                    Peraturan &amp; Teknis Pertandingan
                  </h2>
                  <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                    {tournament.rulesMarkdown}
                  </p>
                  {tournament.contactLink && (
                    <a
                      href={tournament.contactLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-bold text-white"
                    >
                      <span>Buka Grup Koordinasi Panitia</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === "participants" && (
            <div className="p-6 rounded-3xl bg-[#0D1124] border border-white/10 flex flex-col gap-3">
              {tournament.registrations.length === 0 ? (
                <p className="text-xs text-[#94A3B8] text-center py-8">
                  Belum ada peserta terdaftar. Jadilah yang pertama mendaftar di panel samping.
                </p>
              ) : (
                tournament.registrations.map((reg, idx) => (
                  <div
                    key={reg.id}
                    className="p-4 rounded-2xl bg-[#070A16] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-white/10 font-mono text-xs font-bold text-[#F7D774] flex items-center justify-center shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <Link
                          href={`/${reg.participantEntityType}/${reg.participantSlug}`}
                          className="font-heading text-lg font-bold text-white hover:text-[#F7D774] truncate block"
                        >
                          {reg.participantName}
                        </Link>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#94A3B8] font-mono">
                          <span>OVR {reg.participantOvr}</span>
                          {reg.rosterPlayers.length > 0 && reg.entryType !== "solo" && (
                            <span>
                              • Roster:{" "}
                              {reg.rosterPlayers.map((rp) => rp.ign || rp.displayName).join(", ")}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {reg.finalPlacement && (
                        <span className="px-2.5 py-1 rounded-lg bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#F7D774] text-xs font-bold">
                          Juara #{reg.finalPlacement}
                        </span>
                      )}
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-mono uppercase font-bold ${
                          reg.status === "checked_in" || reg.status === "approved"
                            ? "bg-[#2BB673]/20 text-[#34D399]"
                            : reg.status === "rejected"
                            ? "bg-rose-500/20 text-rose-300"
                            : "bg-amber-500/15 text-amber-300"
                        }`}
                      >
                        {reg.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "matches" && (
            <div className="p-6 rounded-3xl bg-[#0D1124] border border-white/10 flex flex-col gap-3">
              {tournament.matches.length === 0 ? (
                <p className="text-xs text-[#94A3B8] text-center py-8">
                  Jadwal pertandingan belum diterbitkan oleh Event Organizer.
                </p>
              ) : (
                tournament.matches.map((m) => {
                  const sideA = m.sideARegistrationId ? regById.get(m.sideARegistrationId) : null;
                  const sideB = m.sideBRegistrationId ? regById.get(m.sideBRegistrationId) : null;
                  return (
                    <div
                      key={m.id}
                      className="p-4 rounded-2xl bg-[#070A16] border border-white/10 flex flex-col gap-2.5"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono text-[#94A3B8]">
                        <span>
                          {m.roundName} • Match #{m.matchNumber}
                        </span>
                        <span
                          className={
                            m.status === "completed" ? "text-[#34D399] font-bold" : "text-amber-300"
                          }
                        >
                          {m.status === "completed"
                            ? m.ratingProcessedAt && tournament.isRated
                              ? "Selesai • Rating Dihitung"
                              : "Selesai"
                            : "Terjadwal"}
                        </span>
                      </div>

                      {m.matchMode === "head_to_head" ? (
                        <div className="grid grid-cols-11 items-center gap-2 text-center">
                          <div className="col-span-4 text-right font-heading text-base font-bold text-white truncate">
                            {sideA?.participantName || "TBD"}
                          </div>
                          <div className="col-span-3 px-2 py-1 rounded-lg bg-white/10 font-mono text-sm font-extrabold text-[#F7D774]">
                            {m.scoreA} : {m.scoreB}
                          </div>
                          <div className="col-span-4 text-left font-heading text-base font-bold text-white truncate">
                            {sideB?.participantName || "TBD"}
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-[#CBD5E1]">
                          Lobby Battle Royale ({m.lobbyResults.length} tim tercatat)
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* RIGHT: REGISTRATION PANEL */}
        <aside className="lg:col-span-4 p-6 rounded-3xl bg-gradient-to-b from-[#141933] to-[#0B0E1D] border border-white/12 sticky top-24 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="font-heading text-xl font-extrabold uppercase text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#F7D774]" />
              <span>Pendaftaran Peserta</span>
            </h2>
            <span className="text-xs font-mono text-[#F7D774] font-bold">
              {tournament.registeredCount}/{tournament.maxParticipants}
            </span>
          </div>

          {tournament.status !== "registration_open" ? (
            <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 text-xs text-[#94A3B8]">
              Pendaftaran saat ini tidak dibuka (Status:{" "}
              <strong className="text-white uppercase">{tournament.status}</strong>).
            </div>
          ) : !isAuthenticated ? (
            <div className="flex flex-col gap-3">
              <p className="text-xs text-[#CBD5E1] leading-relaxed">
                Masuk ke akun ESPORT SUMBAR Anda untuk mendaftarkan{" "}
                <strong>{tournament.entryType === "solo" ? "Profil Atlet" : "Tim & Roster"}</strong>{" "}
                ke turnamen ini.
              </p>
              <Link
                href={`/login?next=/tournaments/${tournament.slug}`}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold text-center inline-flex items-center justify-center"
              >
                Masuk untuk Mendaftar
              </Link>
            </div>
          ) : eligibleProfiles.length === 0 ? (
            <div className="flex flex-col gap-3">
              <p className="text-xs text-amber-200 leading-relaxed">
                Turnamen ini menerima tipe peserta{" "}
                <strong>{tournament.entryType === "solo" ? "Atlet (Solo)" : "Tim / Squad"}</strong>.
                Anda belum memiliki profil yang sesuai di akun ini.
              </p>
              <Link
                href={
                  tournament.entryType === "solo"
                    ? "/onboarding?type=player"
                    : "/onboarding?mode=org&type=team"
                }
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold text-center inline-flex items-center justify-center"
              >
                {tournament.entryType === "solo"
                  ? "Buat Kartu Atlet Sekarang"
                  : "Buat Profil Tim Sekarang"}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleRegister} className="flex flex-col gap-4">
              <div>
                <label className="text-[11px] font-mono uppercase text-[#94A3B8] block mb-1.5">
                  Pilih Profil {tournament.entryType === "solo" ? "Atlet" : "Tim"} *
                </label>
                <select
                  value={selectedProfileId}
                  onChange={(e) => handleProfileSwitch(e.target.value)}
                  required
                  className="w-full h-11 px-3 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white"
                >
                  {eligibleProfiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.displayName} ({p.esportId})
                    </option>
                  ))}
                </select>
              </div>

              {/* Team Roster Selection */}
              {tournament.entryType !== "solo" && (
                <div className="p-3.5 rounded-2xl bg-[#070A16] border border-white/10 flex flex-col gap-2">
                  <span className="text-[11px] font-mono uppercase text-[#F7D774] font-bold">
                    Pilih Roster Inti (Min {tournament.minRosterSize}, Maks{" "}
                    {tournament.maxRosterSize})
                  </span>
                  {!activeTeamRoster || activeTeamRoster.players.length === 0 ? (
                    <p className="text-[11px] text-amber-300 leading-relaxed">
                      Tim ini belum memiliki anggota roster aktif terhubung. Undang pemain melalui{" "}
                      <Link href="/me/ecosystem" className="underline text-white">
                        Hub Ekosistem
                      </Link>{" "}
                      terlebih dahulu.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-1.5 max-h-44 overflow-y-auto">
                      {activeTeamRoster.players.map((pl) => {
                        const checked = selectedRosterIds.includes(pl.id);
                        return (
                          <label
                            key={pl.id}
                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer ${
                              checked
                                ? "bg-[#D91147]/15 border-[#D91147]/50 text-white"
                                : "bg-white/[0.02] border-white/10 text-[#94A3B8]"
                            }`}
                          >
                            <span className="truncate">{pl.ign || pl.displayName}</span>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleRosterPlayer(pl.id)}
                              className="accent-[#D91147]"
                            />
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {tournament.allowCoachSlot &&
                    activeTeamRoster &&
                    activeTeamRoster.coaches.length > 0 && (
                      <div className="pt-2 border-t border-white/10">
                        <label className="text-[10px] font-mono uppercase text-[#94A3B8] block mb-1">
                          Pelatih Tim (Opsional)
                        </label>
                        <select
                          value={selectedCoachId}
                          onChange={(e) => setSelectedCoachId(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-lg bg-[#11152A] border border-white/10 text-xs text-white"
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
                  <label className="text-[11px] font-mono uppercase text-[#94A3B8] block mb-1">
                    {field.label} {field.required ? "*" : ""}
                  </label>
                  <input
                    type={field.type === "url" ? "url" : "text"}
                    required={field.required}
                    value={customAnswers[field.id] || ""}
                    onChange={(e) =>
                      setCustomAnswers((prev) => ({ ...prev, [field.id]: e.target.value }))
                    }
                    placeholder={field.placeholder || "Isi jawaban..."}
                    className="w-full h-10 px-3 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white"
                  />
                </div>
              ))}

              {regResult && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                    regResult.type === "ok"
                      ? "bg-[#2BB673]/15 border-[#2BB673]/40 text-[#6EE7B7]"
                      : "bg-rose-500/15 border-rose-500/40 text-rose-200"
                  }`}
                >
                  {regResult.type === "ok" ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{regResult.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isRegistering}
                className="min-h-[46px] w-full rounded-xl bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                {isRegistering ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Mengirim Pendaftaran...</span>
                  </>
                ) : (
                  <>
                    <Users className="w-4 h-4" />
                    <span>
                      Daftar {tournament.entryType === "solo" ? "Sebagai Pemain" : "Tim Sekarang"}
                    </span>
                  </>
                )}
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
