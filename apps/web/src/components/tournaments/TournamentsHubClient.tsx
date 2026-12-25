"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  X,
  Calendar,
  MapPin,
  ShieldCheck,
  Users,
  PlusCircle,
  RotateCcw,
  Award,
  SlidersHorizontal,
} from "lucide-react";
import { TOURNAMENT_TIER_CONFIG } from "@esport-sumbar/domain";
import { useActiveGames } from "@/hooks/useActiveGames";
import type { TournamentSummary } from "@/lib/services/tournaments";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import { EditorialBackdrop } from "@/components/ui/EditorialBackdrop";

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

const STATUS_STONE_META: Record<string, { label: string; textClass: string }> = {
  registration_open: {
    label: "Pendaftaran Dibuka",
    textClass: "text-[#B80D3B]",
  },
  registration_closed: {
    label: "Pendaftaran Ditutup",
    textClass: "text-[#9A3412]",
  },
  ongoing: {
    label: "Sedang Berlangsung",
    textClass: "text-[#0E5E3B]",
  },
  completed: {
    label: "Selesai",
    textClass: "text-[#4E5260]",
  },
  cancelled: {
    label: "Dibatalkan",
    textClass: "text-[#9A3412]",
  },
};

export function TournamentsHubClient({
  tournaments,
  hasOrganizerProfile,
}: TournamentsHubClientProps) {
  const { games: activeGames } = useActiveGames();
  const [search, setSearch] = useState("");
  const [gameFilter, setGameFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [tierFilter, setTierFilter] = useState("all");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const activeSelectCount =
    (gameFilter !== "all" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (tierFilter !== "all" ? 1 : 0);

  const hasActiveFilters = search.trim() !== "" || activeSelectCount > 0;

  const handleResetFilters = () => {
    setSearch("");
    setGameFilter("all");
    setStatusFilter("all");
    setTierFilter("all");
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tournaments.filter((t) => {
      if (gameFilter !== "all" && t.gameId !== gameFilter) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (tierFilter !== "all" && t.tier !== tierFilter) return false;
      if (q) {
        const hay =
          `${t.title} ${t.gameName} ${t.organizer.displayName} ${t.regionName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tournaments, search, gameFilter, statusFilter, tierFilter]);

  const openCount = useMemo(
    () => tournaments.filter((t) => t.status === "registration_open").length,
    [tournaments]
  );

  const ratedCount = useMemo(
    () => tournaments.filter((t) => t.isRated).length,
    [tournaments]
  );

  return (
    <div className="w-full flex flex-col">
      {/* ================================================================ */}
      {/* BAND 1: FULL-BLEED ARENA OBSIDIAN (#0B0C10) EDITORIAL MASTHEAD   */}
      {/* ================================================================ */}
      <section className="relative overflow-hidden w-full bg-[#0B0C10] text-[#F7F6F2] border-b border-white/12 py-6 sm:py-10">
        <EditorialBackdrop variant="arena" opacityClass="opacity-[0.21]" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="max-w-2xl">
              <h1 className="font-heading text-3xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight leading-[0.95] text-[#F7F6F2] drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                TURNAMEN ESPORT &amp;{" "}
                <span className="text-[#D8A93A]">ARENA RATING</span>
              </h1>
              <p className="text-sm sm:text-base text-[#C4C8D4] mt-2 sm:mt-3 leading-relaxed drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                Kompetisi resmi Event Organizer Sumatera Barat terhubung rating ESBR V2.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
              <Link
                href={
                  hasOrganizerProfile
                    ? "/me/organizer/tournaments/new"
                    : "/onboarding?mode=org&type=organizer"
                }
                className="btn-v5-primary text-xs sm:text-sm"
              >
                <PlusCircle className="w-4 h-4" aria-hidden="true" />
                <span>
                  {hasOrganizerProfile ? "Buat Turnamen" : "Daftar EO & Buat Event"}
                </span>
              </Link>
              {hasOrganizerProfile && (
                <Link href="/me/organizer" className="btn-v5-outline-dark text-xs sm:text-sm">
                  <span>Workspace EO</span>
                </Link>
              )}
              <Link
                href="/rating-rules"
                className="link-editorial text-xs sm:text-sm text-[#D8A93A] hover:text-[#F7F6F2] ml-1 min-h-[44px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
              >
                <Award className="w-4 h-4" aria-hidden="true" />
                <span>Aturan Rating</span>
              </Link>
            </div>
          </div>

          {/* Open Divided Real Telemetry Strip */}
          <div className="grid grid-cols-3 border-t border-white/12 pt-4 sm:pt-5 max-w-2xl">
            <div className="pr-4">
              <span className="font-heading text-2xl sm:text-4xl font-black tabular-nums leading-none text-[#F7F6F2] block drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                {tournaments.length}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#C4C8D4] mt-1 block drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                Turnamen
              </span>
            </div>
            <div className="px-4 border-l border-white/12">
              <span className="font-heading text-2xl sm:text-4xl font-black tabular-nums leading-none text-[#D8A93A] block drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                {openCount}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#C4C8D4] mt-1 block drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                Dibuka
              </span>
            </div>
            <div className="pl-4 border-l border-white/12">
              <span className="font-heading text-2xl sm:text-4xl font-black tabular-nums leading-none text-[#F7F6F2] block drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                {ratedCount}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#C4C8D4] mt-1 block drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                Rated ESBR
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* BAND 2: WARM EDITORIAL STONE (#F3F0E8) FILTERS & SCHEDULE ROWS   */}
      {/* ================================================================ */}
      <section className="w-full bg-[#F3F0E8] text-[#111216] py-6 sm:py-12 pb-10 lg:pb-16 flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-6">
          {/* Native-App Compact Filter Strip (1 row on mobile with collapsible selects; inline on md+) */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 pb-4 sm:pb-5 border-b border-[#111216]/14">
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <div className="flex-1 min-w-0 flex items-center gap-2 border-b-2 border-[#111216]/25 focus-within:border-[#D91147] pb-1.5 transition-colors">
                <Search className="w-4 h-4 text-[#B80D3B] shrink-0" aria-hidden="true" />
                <label htmlFor="tournament-search" className="sr-only">
                  Cari turnamen, game, wilayah, atau Event Organizer
                </label>
                <input
                  id="tournament-search"
                  name="tournament_search"
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari turnamen, game, wilayah, atau EO..."
                  className="w-full min-w-0 bg-transparent py-1 text-sm text-[#111216] placeholder:text-[#4E5260] focus:outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Hapus pencarian turnamen"
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-[#4E5260] hover:text-[#111216] cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMobileFilterOpen((open) => !open)}
                aria-expanded={mobileFilterOpen}
                aria-controls="tournament-filter-controls"
                className={`md:hidden min-h-[44px] px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
                  mobileFilterOpen || activeSelectCount > 0
                    ? "bg-[#111216] text-[#F7F6F2] border-[#111216]"
                    : "bg-[#FAF9F5] text-[#111216] border-[#111216]/25"
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Filter</span>
                {activeSelectCount > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded bg-[#D91147] text-white font-mono text-[10px] font-extrabold inline-flex items-center justify-center tabular-nums">
                    {activeSelectCount}
                  </span>
                )}
              </button>
            </div>

            <div
              id="tournament-filter-controls"
              className={`${
                mobileFilterOpen ? "grid" : "hidden"
              } grid-cols-2 gap-2 md:grid md:grid-cols-3 lg:flex lg:items-center md:gap-2.5 shrink-0`}
            >
              <div>
                <label htmlFor="tournament-game-filter" className="sr-only">
                  Filter Game
                </label>
                <select
                  id="tournament-game-filter"
                  value={gameFilter}
                  onChange={(e) => setGameFilter(e.target.value)}
                  aria-label="Filter Game"
                  className="w-full lg:w-auto min-h-[44px] px-3 rounded-lg bg-[#FAF9F5] border border-[#111216]/25 text-xs font-semibold text-[#111216] focus:border-[#D91147]"
                >
                  <option value="all">Semua Game</option>
                  {activeGames.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="tournament-tier-filter" className="sr-only">
                  Filter Tier Rating
                </label>
                <select
                  id="tournament-tier-filter"
                  value={tierFilter}
                  onChange={(e) => setTierFilter(e.target.value)}
                  aria-label="Filter Tier Rating"
                  className="w-full lg:w-auto min-h-[44px] px-3 rounded-lg bg-[#FAF9F5] border border-[#111216]/25 text-xs font-semibold text-[#111216] focus:border-[#D91147]"
                >
                  <option value="all">Semua Tier</option>
                  {Object.values(TOURNAMENT_TIER_CONFIG).map((spec) => (
                    <option key={spec.id} value={spec.id}>
                      {spec.shortLabel} ({spec.tierWeight}x)
                    </option>
                  ))}
                </select>
              </div>

              <div className={hasActiveFilters ? "col-span-1" : "col-span-2 md:col-span-1"}>
                <label htmlFor="tournament-status-filter" className="sr-only">
                  Filter Status Turnamen
                </label>
                <select
                  id="tournament-status-filter"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter Status Turnamen"
                  className="w-full lg:w-auto min-h-[44px] px-3 rounded-lg bg-[#FAF9F5] border border-[#111216]/25 text-xs font-semibold text-[#111216] focus:border-[#D91147]"
                >
                  <option value="all">Semua Status</option>
                  <option value="registration_open">Pendaftaran Dibuka</option>
                  <option value="ongoing">Sedang Berlangsung</option>
                  <option value="completed">Selesai</option>
                </select>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="min-h-[44px] px-3 rounded-lg border border-[#111216]/20 md:border-0 text-xs font-bold text-[#B80D3B] hover:text-[#111216] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Schedule Count Header */}
          <div className="flex flex-wrap items-baseline justify-between gap-2 -mt-1">
            <h2 className="font-heading text-xl sm:text-3xl font-black uppercase tracking-tight text-[#111216]">
              JADWAL SIRKUIT
            </h2>
            <span className="font-mono text-xs text-[#4E5260] tabular-nums">
              {filtered.length} turnamen
            </span>
          </div>

          {/* FULL-WIDTH BORDERLESS HAIRLINE TOURNAMENT SCHEDULE ROWS */}
          {filtered.length === 0 ? (
            <div className="py-10 sm:py-12 border-y-2 border-[#111216] flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div>
                <h3 className="font-heading text-xl sm:text-2xl font-black uppercase text-[#111216]">
                  {hasActiveFilters
                    ? "Tidak ada turnamen yang sesuai filter."
                    : "Belum ada turnamen tersedia."}
                </h3>
                <p className="text-sm text-[#4E5260] mt-1.5">
                  {hasActiveFilters
                    ? "Ubah pilihan filter atau tampilkan semua jadwal."
                    : "Turnamen resmi Event Organizer Sumatera Barat akan tampil di sini."}
                </p>
              </div>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="btn-v5-primary text-xs shrink-0 w-fit"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Filter</span>
                </button>
              ) : (
                <Link
                  href={
                    hasOrganizerProfile
                      ? "/me/organizer/tournaments/new"
                      : "/onboarding?mode=org&type=organizer"
                  }
                  className="btn-v5-primary text-xs shrink-0 w-fit"
                >
                  <PlusCircle className="w-4 h-4" aria-hidden="true" />
                  <span>{hasOrganizerProfile ? "Buat Turnamen" : "Daftar EO"}</span>
                </Link>
              )}
            </div>
          ) : (
            <RevealBlock>
              <div className="flex flex-col divide-y divide-[#111216]/14 border-t-2 border-b border-[#111216]">
                {filtered.map((t, idx) => {
                  const tierSpec = TOURNAMENT_TIER_CONFIG[t.tier] || TOURNAMENT_TIER_CONFIG.unrated;
                  const stMeta =
                    STATUS_STONE_META[t.status] || STATUS_STONE_META.registration_open;
                  const fillPercent = Math.min(
                    100,
                    Math.round((t.registeredCount / Math.max(1, t.maxParticipants)) * 100)
                  );
                  const indexLabel = `${String(idx + 1).padStart(2, "0")}/`;

                  return (
                    <article
                      key={t.id}
                      className="group py-4 sm:py-5 px-2 -mx-2 hover:bg-[#111216]/[0.03] transition-colors grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-6 items-start lg:items-center"
                    >
                      {/* Col 1-2: Editorial Index + Date (WIB) + Status */}
                      <div className="lg:col-span-2 flex flex-row lg:flex-col items-baseline lg:items-start justify-between lg:justify-start gap-2">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-xs sm:text-sm font-bold text-[#B80D3B] tabular-nums">
                            {indexLabel}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#111216] whitespace-nowrap">
                            <Calendar className="w-3.5 h-3.5 text-[#4E5260]" aria-hidden="true" />
                            {new Date(t.startAt).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              timeZone: "Asia/Jakarta",
                            })}
                          </span>
                        </div>
                        <span
                          className={`font-mono text-[11px] font-bold uppercase tracking-wide ${stMeta.textClass}`}
                        >
                          {stMeta.label}
                        </span>
                      </div>

                      {/* Col 3-7: Game, Tier, Title, Region, EO, Format */}
                      <div className="lg:col-span-5 min-w-0 flex flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] uppercase">
                          <span className="font-bold text-[#111216]">{t.gameShort}</span>
                          <span aria-hidden="true" className="text-[#111216]/30">
                            /
                          </span>
                          <span className="font-bold text-[#8A6208]">{tierSpec.shortLabel}</span>
                          {t.isRated && (
                            <>
                              <span aria-hidden="true" className="text-[#111216]/30">
                                /
                              </span>
                              <span className="inline-flex items-center gap-1 font-bold text-[#0E5E3B]">
                                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                Rated {tierSpec.tierWeight}x
                              </span>
                            </>
                          )}
                        </div>

                        <Link
                          href={`/tournaments/${t.slug}`}
                          className="font-heading text-xl sm:text-[26px] font-black uppercase tracking-tight leading-tight text-[#111216] group-hover:text-[#B80D3B] transition-colors line-clamp-2"
                        >
                          {t.title}
                        </Link>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4E5260]">
                          <span className="inline-flex items-center gap-1 min-w-0">
                            <MapPin className="w-3.5 h-3.5 text-[#B80D3B] shrink-0" aria-hidden="true" />
                            <span className="truncate">
                              {t.mode === "online" ? "Online" : t.venueName || t.regionName}
                            </span>
                          </span>
                          <span className="hidden sm:inline-flex items-center gap-1">
                            <SlidersHorizontal
                              className="w-3.5 h-3.5 text-[#4E5260] shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              {FORMAT_LABELS[t.format] || t.format} ({t.seriesFormat.toUpperCase()})
                            </span>
                          </span>
                          <span className="truncate">
                            EO:{" "}
                            <strong className="font-bold text-[#111216]">
                              {t.organizer.displayName}
                            </strong>
                          </span>
                        </div>
                      </div>

                      {/* Col 8-10: Prize Pool & Slot Ratio */}
                      <div className="lg:col-span-3 flex flex-row lg:flex-col xl:flex-row items-center justify-between lg:items-start xl:items-center gap-4 lg:gap-2 xl:gap-5 w-full">
                        <div>
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[#4E5260] block">
                            Prize Pool
                          </span>
                          <span className="font-heading text-lg sm:text-xl font-black text-[#8A6208] tabular-nums block leading-tight">
                            {t.prizePoolIdr > 0
                              ? `Rp ${t.prizePoolIdr.toLocaleString("id-ID")}`
                              : "Trophy / Open"}
                          </span>
                        </div>

                        <div className="min-w-[116px]">
                          <div className="flex items-center justify-between gap-2 text-xs mb-1">
                            <span className="inline-flex items-center gap-1 text-[#4E5260]">
                              <Users className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t.entryType === "solo" ? "Pemain" : "Tim"}</span>
                            </span>
                            <span className="font-mono font-bold text-[#111216] tabular-nums">
                              {t.registeredCount}/{t.maxParticipants}
                            </span>
                          </div>
                          <div className="w-full h-[3px] bg-[#111216]/15 overflow-hidden">
                            <div
                              className="h-full bg-[#D91147]"
                              style={{ width: `${fillPercent}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Col 11-12: Sharp Crimson Daftar CTA */}
                      <div className="lg:col-span-2 flex lg:justify-end">
                        <Link
                          href={`/tournaments/${t.slug}`}
                          className={
                            t.status === "registration_open"
                              ? "btn-v5-primary text-xs w-full sm:w-auto"
                              : "btn-v5-outline-light text-xs w-full sm:w-auto"
                          }
                        >
                          <span>
                            {t.status === "registration_open" ? "Daftar" : "Lihat Bagan"}
                          </span>
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            </RevealBlock>
          )}
        </div>
      </section>
    </div>
  );
}
