"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Trophy,
  Search,
  Calendar,
  MapPin,
  ShieldCheck,
  Users,
  ArrowRight,
  PlusCircle,
  Sparkles,
  Award,
  SlidersHorizontal,
} from "lucide-react";
import { TOURNAMENT_TIER_CONFIG } from "@esport-sumbar/domain";
import { OFFICIAL_GAMES } from "@/data/games";
import type { TournamentSummary } from "@/lib/services/tournaments";

interface TournamentsHubClientProps {
  tournaments: TournamentSummary[];
  hasOrganizerProfile: boolean;
}

const FORMAT_LABELS: Record<string, string> = {
  single_elimination: "Single Elimination",
  double_elimination: "Double Elimination",
  group_playoff: "Group + Playoff",
  round_robin: "Liga / Round Robin",
  swiss: "Swiss System",
  battle_royale_points: "Battle Royale Points",
};

const STATUS_META: Record<string, { label: string; badgeClass: string }> = {
  registration_open: {
    label: "Pendaftaran Dibuka",
    badgeClass: "bg-[#D91147]/20 border-[#D91147]/50 text-[#FF4D79]",
  },
  registration_closed: {
    label: "Pendaftaran Ditutup",
    badgeClass: "bg-amber-500/15 border-amber-500/40 text-amber-300",
  },
  ongoing: {
    label: "Sedang Berlangsung",
    badgeClass: "bg-[#2BB673]/20 border-[#2BB673]/50 text-[#34D399]",
  },
  completed: {
    label: "Selesai",
    badgeClass: "bg-white/10 border-white/15 text-[#CBD5E1]",
  },
  cancelled: {
    label: "Dibatalkan",
    badgeClass: "bg-rose-950/60 border-rose-800/50 text-rose-300",
  },
};

export function TournamentsHubClient({
  tournaments,
  hasOrganizerProfile,
}: TournamentsHubClientProps) {
  const [search, setSearch] = useState("");
  const [gameFilter, setGameFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [tierFilter, setTierFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tournaments.filter((t) => {
      if (gameFilter !== "all" && t.gameId !== gameFilter) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (tierFilter !== "all" && t.tier !== tierFilter) return false;
      if (q) {
        const hay = `${t.title} ${t.gameName} ${t.organizer.displayName} ${t.regionName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tournaments, search, gameFilter, statusFilter, tierFilter]);

  return (
    <div className="flex flex-col gap-8">
      {/* CHAMPIONSHIP STAGE HERO */}
      <section className="relative rounded-3xl overflow-hidden border border-white/10 bg-gradient-to-br from-[#171226] via-[#0C0F22] to-[#070916] p-6 sm:p-10">
        <div
          className="absolute -top-28 right-0 w-[440px] h-[360px] pointer-events-none opacity-40 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(212,175,55,0.42), rgba(217,17,71,0.18), transparent 70%)",
          }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#F7D774] text-xs font-mono font-bold uppercase tracking-wider">
              <Trophy className="w-3.5 h-3.5" />
              Sirkuit &amp; Event Organizer Sumatera Barat
            </span>
            <h1 className="font-heading text-3xl sm:text-5xl font-extrabold uppercase text-white tracking-tight mt-3 leading-[1.02]">
              Turnamen Esport &amp; <span className="text-[#F7D774]">Arena Rating</span>
            </h1>
            <p className="text-sm text-[#CBD5E1] mt-3 leading-relaxed">
              Ikuti turnamen Solo maupun Tim dari Event Organizer terdaftar se-Sumatera Barat.
              Setiap pertandingan pada turnamen ber-rating otomatis menghitung Player, Tim, dan
              Coach OVR Anda.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href={hasOrganizerProfile ? "/me/organizer/tournaments/new" : "/onboarding?mode=org&type=organizer"}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 transition-all shadow-[0_8px_24px_rgba(217,17,71,0.35)]"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{hasOrganizerProfile ? "Buat Turnamen Baru" : "Daftar Jadi EO & Buat Event"}</span>
            </Link>
            <Link
              href="/me/organizer"
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-[#F7D774]" />
              <span>Workspace EO</span>
            </Link>
            <Link
              href="/rating-rules"
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-[#CBD5E1] hover:text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Award className="w-4 h-4 text-[#F7D774]" />
              <span>Aturan Rating</span>
            </Link>
          </div>
        </div>
      </section>

      {/* FILTER BAR */}
      <section className="p-4 rounded-2xl bg-[#0D1124]/90 backdrop-blur-md border border-white/10 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="flex items-center gap-2.5 flex-1 px-3.5 h-11 rounded-xl bg-[#070A16] border border-white/10 focus-within:border-[#F7D774]/60">
          <Search className="w-4 h-4 text-[#94A3B8] shrink-0" />
          <input
            id="tournament-search"
            name="tournament_search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul turnamen, game, wilayah, atau Event Organizer..."
            className="w-full bg-transparent text-xs text-white placeholder-[#64748B] outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 lg:w-auto">
          <select
            value={gameFilter}
            onChange={(e) => setGameFilter(e.target.value)}
            aria-label="Filter Game"
            className="h-11 px-3 rounded-xl bg-[#070A16] border border-white/10 text-xs text-white outline-none focus:border-[#F7D774]"
          >
            <option value="all">Semua Cabang Game</option>
            {OFFICIAL_GAMES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>

          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            aria-label="Filter Tier Rating"
            className="h-11 px-3 rounded-xl bg-[#070A16] border border-white/10 text-xs text-white outline-none focus:border-[#F7D774]"
          >
            <option value="all">Semua Klasifikasi Tier</option>
            {Object.values(TOURNAMENT_TIER_CONFIG).map((spec) => (
              <option key={spec.id} value={spec.id}>
                {spec.shortLabel} ({spec.tierWeight}x)
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter Status Turnamen"
            className="h-11 px-3 rounded-xl bg-[#070A16] border border-white/10 text-xs text-white outline-none focus:border-[#F7D774]"
          >
            <option value="all">Semua Status</option>
            <option value="registration_open">Pendaftaran Dibuka</option>
            <option value="ongoing">Sedang Berlangsung</option>
            <option value="completed">Selesai</option>
          </select>
        </div>
      </section>

      {/* TOURNAMENTS LIST */}
      {filtered.length === 0 ? (
        <div className="p-12 sm:p-16 rounded-3xl bg-gradient-to-b from-[#11152B] to-[#0A0D1C] border border-white/10 text-center flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#D4AF37]/10 border border-[#D4AF37]/30 flex items-center justify-center">
            <Trophy className="w-8 h-8 text-[#F7D774]" />
          </div>
          <div>
            <h2 className="font-heading text-2xl font-extrabold uppercase text-white">
              Belum Ada Turnamen yang Cocok
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8] max-w-md mx-auto mt-1.5 leading-relaxed">
              Jadilah Event Organizer pertama yang membuka turnamen resmi di ESPORT SUMBAR dengan
              formulir klasifikasi lengkap dan integrasi rating OVR otomatis.
            </p>
          </div>
          <Link
            href={hasOrganizerProfile ? "/me/organizer/tournaments/new" : "/onboarding?mode=org&type=organizer"}
            className="mt-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{hasOrganizerProfile ? "Buat Turnamen Pertama" : "Daftar Sebagai Event Organizer"}</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((t) => {
            const tierSpec = TOURNAMENT_TIER_CONFIG[t.tier] || TOURNAMENT_TIER_CONFIG.unrated;
            const stMeta = STATUS_META[t.status] || STATUS_META.registration_open;
            const fillPercent = Math.min(
              100,
              Math.round((t.registeredCount / Math.max(1, t.maxParticipants)) * 100)
            );

            return (
              <article
                key={t.id}
                className="group rounded-3xl overflow-hidden bg-gradient-to-b from-[#131830] to-[#0B0E1D] border border-white/10 hover:border-[#F7D774]/45 transition-all hover:-translate-y-0.5 flex flex-col justify-between shadow-xl"
              >
                {/* Optional Banner Header */}
                <div className="relative h-36 bg-gradient-to-br from-[#1B1F3B] via-[#12152A] to-[#090B17] overflow-hidden border-b border-white/10">
                  {t.bannerUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={t.bannerUrl}
                      alt={t.title}
                      className="w-full h-full object-cover opacity-75 group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div
                      className="absolute inset-0 opacity-30"
                      style={{
                        background:
                          "radial-gradient(circle at 80% 20%, rgba(212,175,55,0.45), transparent 60%), radial-gradient(circle at 15% 80%, rgba(217,17,71,0.35), transparent 55%)",
                      }}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E1D] via-[#0B0E1D]/30 to-transparent" />

                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-1 rounded-lg bg-[#070A16]/85 backdrop-blur-md border border-white/15 text-[#F7D774] text-[11px] font-mono font-bold uppercase">
                        {t.gameShort}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-[#070A16]/85 backdrop-blur-md border border-white/15 text-white text-[11px] font-mono font-semibold">
                        {tierSpec.shortLabel}
                      </span>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold backdrop-blur-md ${stMeta.badgeClass}`}
                    >
                      {stMeta.label}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-[#CBD5E1] truncate">
                      EO:{" "}
                      <strong className="text-white">{t.organizer.displayName}</strong>
                    </span>
                    {t.isRated ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#2BB673]/20 border border-[#2BB673]/50 text-[#34D399] text-[10px] font-bold shrink-0">
                        <ShieldCheck className="w-3 h-3" />
                        Rated {tierSpec.tierWeight}x
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-[#CBD5E1] text-[10px] font-medium shrink-0">
                        Open Event
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <h2 className="font-heading text-2xl font-extrabold text-white group-hover:text-[#F7D774] transition-colors leading-tight">
                      {t.title}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#94A3B8] mt-3">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#F7D774]" />
                        {new Date(t.startAt).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          timeZone: "Asia/Jakarta",
                        })}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#FF4D79]" />
                        {t.mode === "online" ? "Online" : t.venueName || t.regionName}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <SlidersHorizontal className="w-3.5 h-3.5 text-[#38BDF8]" />
                        {FORMAT_LABELS[t.format] || t.format} • {t.seriesFormat.toUpperCase()}
                      </span>
                    </div>

                    {/* Slot Bar */}
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-[#94A3B8] inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-[#FF4D79]" />
                          Slot {t.entryType === "solo" ? "Pemain" : "Tim"}
                        </span>
                        <span className="font-mono font-bold text-white">
                          {t.registeredCount} / {t.maxParticipants}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#D91147] to-[#F7D774]"
                          style={{ width: `${fillPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Prize Pool & CTA */}
                  <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-mono uppercase text-[#94A3B8] block">
                        Total Prize Pool
                      </span>
                      <span className="font-heading text-xl font-extrabold text-[#F7D774]">
                        {t.prizePoolIdr > 0
                          ? `Rp ${t.prizePoolIdr.toLocaleString("id-ID")}`
                          : "Gratis / Trophy"}
                      </span>
                    </div>

                    <Link
                      href={`/tournaments/${t.slug}`}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span>{t.status === "registration_open" ? "Daftar & Detail" : "Lihat Bagan"}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
