"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Trophy,
  Crown,
  ShieldCheck,
  MapPin,
  Search,
  X,
  RotateCcw,
  BookOpen,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import {
  getSpecialCardMeta,
  isValidSpecialCardType,
  type SpecialCardType,
} from "@esport-sumbar/domain";
import type { LeaderboardEntry } from "@/lib/services/ratings";
import { useActiveGames } from "@/hooks/useActiveGames";
import { REGIONS_DETAIL } from "@/data/regions";
import { EsportCard } from "@/components/card/EsportCard";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import { EditorialBackdrop } from "@/components/ui/EditorialBackdrop";
import { mapVerificationToCard, type CardEntityType, type CardRarity } from "@/types/card";

interface LeaderboardClientProps {
  players: LeaderboardEntry[];
  teams: LeaderboardEntry[];
  coaches: LeaderboardEntry[];
  organizers: LeaderboardEntry[];
}

export function LeaderboardClient({
  players,
  teams,
  coaches,
  organizers,
}: LeaderboardClientProps) {
  const { games: activeGames } = useActiveGames();
  const [activeTab, setActiveTab] = useState<"player" | "team" | "coach" | "organizer">("player");
  const [gameFilter, setGameFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");
  const [search, setSearch] = useState("");

  const hasActiveFilters =
    search.trim() !== "" || gameFilter !== "all" || regionFilter !== "all";

  const handleResetFilters = () => {
    setSearch("");
    setGameFilter("all");
    setRegionFilter("all");
  };

  const rawList =
    activeTab === "team"
      ? teams
      : activeTab === "coach"
      ? coaches
      : activeTab === "organizer"
      ? organizers
      : players;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const selLower = gameFilter.trim().toLowerCase();
    const matchedFilterGame =
      gameFilter !== "all"
        ? activeGames.find(
            (g) =>
              g.name.toLowerCase() === selLower ||
              g.id.toLowerCase() === selLower ||
              g.shortName.toLowerCase() === selLower
          )
        : undefined;

    return rawList
      .filter((e) => {
        if (gameFilter !== "all") {
          const entryNameLower = (e.gameName || "").toLowerCase();
          const entryShortLower = (e.mainGameShort || "").toLowerCase();
          const matchesGame = matchedFilterGame
            ? entryNameLower === matchedFilterGame.name.toLowerCase() ||
              entryNameLower.includes(matchedFilterGame.name.toLowerCase()) ||
              entryShortLower === matchedFilterGame.shortName.toLowerCase()
            : entryNameLower.includes(selLower);
          if (!matchesGame) return false;
        }
        if (regionFilter !== "all" && e.regionCode !== regionFilter) return false;
        if (q) {
          const hay = `${e.displayName} ${e.ign || ""} ${e.regionName} ${e.gameName}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((item, idx) => ({ ...item, rank: idx + 1 }));
  }, [rawList, activeGames, gameFilter, regionFilter, search]);

  const top3 = filtered.slice(0, 3);

  const entryToCardProps = (entry: LeaderboardEntry) => {
    const validSpecialType = isValidSpecialCardType(entry.specialCardType)
      ? (entry.specialCardType as SpecialCardType)
      : null;
    const specialMeta = validSpecialType ? getSpecialCardMeta(validSpecialType) : null;

    return {
      type: entry.entityType as CardEntityType,
      rarity: (entry.rarityTier as CardRarity) || "rookie",
      verification: mapVerificationToCard(entry.verificationStatus),
      data: {
        slug: entry.slug,
        esportId: entry.esportId,
        displayName: entry.displayName,
        teamName: entry.entityType === "team" ? entry.displayName : undefined,
        ign: entry.ign || undefined,
        role: entry.roleName || undefined,
        avatarUrl: entry.avatarUrl || undefined,
        logoUrl:
          entry.entityType === "team" || entry.entityType === "organizer"
            ? entry.avatarUrl || undefined
            : undefined,
        game: entry.gameName,
        gameShort: entry.mainGameShort || null,
        region: { name: entry.regionName, code: entry.regionCode },
        team: entry.teamAffiliation,
        communityAffiliation: entry.communityAffiliation,
        rating: {
          ovr: entry.ovr,
          esbrPoints: entry.esbrPoints,
          peakOvr: entry.peakOvr,
          matchesPlayed: entry.matchesPlayed,
          wins: entry.wins,
          losses: entry.losses,
          mvpCount: entry.mvpCount,
          podiumCount: entry.podiumCount,
          isProvisional: entry.isProvisional,
          subStats: entry.subStats,
        },
        specialCard:
          validSpecialType && specialMeta
            ? {
                type: validSpecialType,
                label: entry.specialCardLabel || specialMeta.defaultSubLabel,
                grantedAt: entry.specialCardGrantedAt || null,
              }
            : undefined,
      },
    };
  };

  const entityTabs = [
    { id: "player" as const, label: "Atlet", count: players.length },
    { id: "team" as const, label: "Tim", count: teams.length },
    { id: "coach" as const, label: "Pelatih", count: coaches.length },
    { id: "organizer" as const, label: "Event Organizer", count: organizers.length },
  ];

  const activeCategoryLabel =
    entityTabs.find((t) => t.id === activeTab)?.label || "Atlet";

  return (
    <div className="w-full flex flex-col">
      {/* ================================================================ */}
      {/* BAND 1: FULL-BLEED ARENA OBSIDIAN (#0B0C10) EDITORIAL MASTHEAD   */}
      {/* ================================================================ */}
      <section className="relative overflow-hidden w-full bg-[#0B0C10] text-[#F7F6F2] border-b border-white/12 py-6 sm:py-10">
        <EditorialBackdrop variant="arena" opacityClass="opacity-[0.20]" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl">
            <h1 className="font-heading text-3xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight leading-[0.95] text-[#F7F6F2] drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
              PERINGKAT &amp; <span className="text-[#D8A93A]">OVR RATING</span> SUMBAR
            </h1>
            <p className="text-sm sm:text-base text-[#C4C8D4] mt-2 sm:mt-3 leading-relaxed drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              Peringkat resmi Atlet, Tim, Pelatih, dan EO berbasis ESBR V2.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
            <Link href="/tournaments" className="btn-v5-primary text-xs sm:text-sm">
              <Trophy className="w-4 h-4" aria-hidden="true" />
              <span>Turnamen Rated</span>
            </Link>
            <Link href="/rating-rules" className="btn-v5-outline-dark text-xs sm:text-sm">
              <BookOpen className="w-4 h-4 text-[#D8A93A]" aria-hidden="true" />
              <span>Aturan ESBR V2</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* BAND 2: WARM EDITORIAL STONE (#F3F0E8) TABS & INLINE FILTERS     */}
      {/* ================================================================ */}
      <section className="w-full bg-[#F3F0E8] text-[#111216] border-b border-[#111216]/14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Sliding-Underline 4-Category Tab Bar */}
          <div
            role="tablist"
            aria-label="Kategori papan peringkat ESBR"
            className="flex items-center gap-5 sm:gap-8 overflow-x-auto scrollbar-none border-b border-[#111216]/14"
          >
            {entityTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative min-h-[48px] sm:min-h-[52px] py-3 text-xs sm:text-sm whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 sm:gap-2 ${
                    isActive
                      ? "text-[#111216] font-extrabold"
                      : "text-[#4E5260] hover:text-[#111216] font-semibold"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isActive ? "text-[#B80D3B]" : "text-[#4E5260]"
                    }`}
                  >
                    ({tab.count})
                  </span>
                  {isActive && (
                    <motion.span
                      layoutId="leaderboard-entity-underline"
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#D91147]"
                      transition={{ type: "spring", stiffness: 440, damping: 34 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Clean Hairline Search / Side-by-Side Game & Region Filters on Mobile */}
          <div className="py-3.5 sm:py-5 flex flex-col md:grid md:grid-cols-12 gap-2.5 sm:gap-4 md:items-center">
            <div className="md:col-span-6 flex items-center gap-2 border-b-2 border-[#111216]/25 focus-within:border-[#D91147] pb-1.5 transition-colors">
              <Search className="w-4 h-4 text-[#B80D3B] shrink-0" aria-hidden="true" />
              <label htmlFor="leaderboard-search" className="sr-only">
                Cari nama, IGN, atau tim
              </label>
              <input
                id="leaderboard-search"
                name="leaderboard_search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, IGN, atau tim..."
                className="w-full min-w-0 bg-transparent py-1 text-sm text-[#111216] placeholder:text-[#4E5260] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Hapus kata kunci pencarian"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-[#4E5260] hover:text-[#111216] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              {hasActiveFilters && filtered.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  aria-label="Reset filter peringkat"
                  className="md:hidden min-h-[36px] px-2 text-xs font-bold text-[#B80D3B] hover:text-[#111216] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 md:contents">
              <div className="md:col-span-3 min-w-0">
                <label htmlFor="leaderboard-game" className="sr-only">
                  Filter Game
                </label>
                <select
                  id="leaderboard-game"
                  name="leaderboard_game"
                  value={gameFilter}
                  onChange={(e) => setGameFilter(e.target.value)}
                  aria-label="Filter Game"
                  className="w-full min-h-[44px] px-3 rounded-lg bg-[#FAF9F5] border border-[#111216]/25 focus:border-[#D91147] text-xs font-semibold text-[#111216]"
                >
                  <option value="all">Semua Game</option>
                  {activeGames.map((g) => (
                    <option key={g.id} value={g.name}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3 flex items-center gap-2 min-w-0">
                <div className="flex-1 min-w-0">
                  <label htmlFor="leaderboard-region" className="sr-only">
                    Filter Wilayah
                  </label>
                  <select
                    id="leaderboard-region"
                    name="leaderboard_region"
                    value={regionFilter}
                    onChange={(e) => setRegionFilter(e.target.value)}
                    aria-label="Filter Wilayah"
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#FAF9F5] border border-[#111216]/25 focus:border-[#D91147] text-xs font-semibold text-[#111216]"
                  >
                    <option value="all">Semua Wilayah</option>
                    {REGIONS_DETAIL.map((r) => (
                      <option key={r.code} value={r.code}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                {hasActiveFilters && filtered.length > 0 && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    aria-label="Reset filter peringkat"
                    className="hidden md:inline-flex min-h-[44px] px-2.5 text-xs font-bold text-[#B80D3B] hover:text-[#111216] items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* EMPTY STATE OR PODIUM (OBSIDIAN) + STANDINGS TABLE (GRAPHITE)    */}
      {/* ================================================================ */}
      {filtered.length === 0 ? (
        <section className="w-full bg-[#0B0C10] text-[#F7F6F2] py-10 sm:py-14 pb-10 lg:pb-16 flex-1">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="py-10 border-y border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div>
                <h2 className="font-heading text-xl sm:text-2xl font-black uppercase text-[#F7F6F2]">
                  {hasActiveFilters
                    ? "Tidak ada peringkat sesuai filter."
                    : `Belum ada ${activeCategoryLabel.toLowerCase()} di klasemen.`}
                </h2>
                <p className="text-sm text-[#A8ABB6] mt-1.5">
                  {hasActiveFilters
                    ? "Ubah atau reset filter untuk melihat klasemen."
                    : "Ikuti turnamen ber-rating ESBR V2 untuk mulai tercatat di klasemen."}
                </p>
              </div>
              {hasActiveFilters && (
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="btn-v5-outline-dark text-xs"
                  >
                    Reset Filter
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* BAND 3: ARENA OBSIDIAN (#0B0C10) MOBILE CAROUSEL + DESKTOP PODIUM */}
          <section className="w-full bg-[#0B0C10] text-[#F7F6F2] py-8 sm:py-14 border-b border-white/12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 sm:pb-4 mb-6 sm:mb-10 border-b border-white/12">
                <div>
                  <span className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                    Podium Utama ESBR V2
                  </span>
                  <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#F7F6F2] mt-0.5">
                    TOP {top3.length} {activeCategoryLabel} SUMATERA BARAT
                  </h2>
                </div>
                <span className="font-mono text-xs text-[#A8ABB6]">
                  Ketuk kartu · QR
                </span>
              </div>

              <RevealBlock>
                <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 -mx-4 px-4 scrollbar-none md:mx-0 md:px-0 md:grid md:grid-cols-3 md:items-end md:justify-items-center md:gap-8 lg:gap-10 pt-2">
                  {top3.map((entry) => {
                    if (!entry) return null;
                    const isFirst = entry.rank === 1;
                    const props = entryToCardProps(entry);
                    const rankToneClass =
                      entry.rank === 1
                        ? "text-[#D8A93A] border-[#D8A93A]/50"
                        : entry.rank === 2
                        ? "text-[#E2E8F0] border-white/25"
                        : "text-[#E5AA80] border-[#E5AA80]/40";
                    const desktopOrderClass =
                      top3.length >= 3
                        ? entry.rank === 1
                          ? "md:order-2 md:-translate-y-4"
                          : entry.rank === 2
                          ? "md:order-1"
                          : "md:order-3"
                        : "";

                    return (
                      <div
                        key={entry.profileId}
                        className={`snap-center shrink-0 flex flex-col items-center gap-3.5 ${
                          isFirst ? "w-[292px]" : "w-[248px]"
                        } ${desktopOrderClass}`}
                      >
                        {/* Clean Hairline Podium Rank Header (Zero Nested Box) */}
                        <div
                          className={`w-full pb-2 border-b flex items-center justify-between gap-2 ${rankToneClass}`}
                        >
                          <span className="inline-flex items-center gap-1.5 font-heading text-xl font-black uppercase tracking-tight">
                            {isFirst && (
                              <Crown className="w-4 h-4 text-[#D8A93A]" aria-hidden="true" />
                            )}
                            <span>RANK #{String(entry.rank).padStart(2, "0")}</span>
                          </span>
                          <span className="font-mono text-xs font-bold tabular-nums">
                            {entry.esbrPoints} ESBR
                          </span>
                        </div>

                        {/* Standalone Physical Marawa Monolith Card */}
                        <EsportCard
                          {...props}
                          size={isFirst ? "md" : "sm"}
                          interactive={true}
                        />

                        {/* Clean Borderless Profile Link */}
                        <Link
                          href={`/${entry.entityType}/${entry.slug}`}
                          className="w-full py-2 border-b border-white/15 hover:border-[#D8A93A] text-xs font-bold text-[#F7F6F2] hover:text-[#D8A93A] flex items-center justify-between transition-colors min-h-[44px]"
                        >
                          <span className="truncate">Buka Profil &amp; Match</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </RevealBlock>
            </div>
          </section>

          {/* BAND 4: GRAPHITE OBSIDIAN (#13151C) MOBILE APP RANK LIST + DESKTOP TABLE */}
          <section className="w-full bg-[#13151C] text-[#F7F6F2] py-8 sm:py-14 pb-10 lg:pb-16 flex-1">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1.5 pb-4 border-b border-white/14">
                <div>
                  <span className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                    Klasemen ESBR V2
                  </span>
                  <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#F7F6F2] mt-0.5">
                    KLASEMEN LENGKAP ({filtered.length})
                  </h2>
                </div>
                <span className="font-mono text-xs text-[#A8ABB6]">
                  Urutan OVR &amp; ESBR Points
                </span>
              </div>

              {/* Native-App Mobile Rank List (< md, zero sideways scroll) */}
              <div className="md:hidden divide-y divide-white/10 border-b border-white/12">
                {filtered.map((item) => {
                  const displayLabel = item.ign || item.displayName;
                  const initials = displayLabel.slice(0, 2).toUpperCase();
                  const specialMeta = item.specialCardType
                    ? getSpecialCardMeta(item.specialCardType)
                    : null;

                  return (
                    <Link
                      key={item.profileId}
                      href={`/${item.entityType}/${item.slug}`}
                      className="py-3 min-h-[64px] flex items-center gap-3 active:bg-white/[0.05] hover:bg-white/[0.03] transition-colors"
                    >
                      <span
                        className={`w-8 shrink-0 font-heading font-black text-base tabular-nums ${
                          item.rank === 1
                            ? "text-[#D8A93A]"
                            : item.rank === 2
                            ? "text-[#E2E8F0]"
                            : item.rank === 3
                            ? "text-[#E5AA80]"
                            : "text-[#A8ABB6] font-mono text-xs font-bold"
                        }`}
                      >
                        #{String(item.rank).padStart(2, "0")}
                      </span>

                      <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#0B0C10] border border-white/15 shrink-0 flex items-center justify-center">
                        {item.avatarUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={item.avatarUrl}
                            alt={displayLabel}
                            width={40}
                            height={40}
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          <span className="font-heading text-xs font-black text-[#D8A93A]">
                            {initials}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-heading text-base font-extrabold uppercase text-[#F7F6F2] truncate">
                            {displayLabel}
                          </span>
                          {item.verificationStatus === "verified" && (
                            <ShieldCheck
                              className="w-3.5 h-3.5 text-[#D8A93A] shrink-0"
                              aria-label="Terverifikasi Emas"
                            />
                          )}
                          {specialMeta && (
                            <span
                              className="inline-flex items-center px-1.5 py-[1px] rounded font-mono text-[9px] font-extrabold uppercase border shrink-0"
                              style={{
                                borderColor: `${specialMeta.primaryAccent}85`,
                                color: specialMeta.primaryAccent,
                                backgroundColor: `${specialMeta.primaryAccent}1A`,
                              }}
                            >
                              {specialMeta.shortLabel}
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[11px] text-[#A8ABB6] block truncate">
                          {item.mainGameShort || item.gameName} · {item.regionName}
                        </span>
                      </div>

                      <div className="shrink-0 flex flex-col items-end gap-0.5">
                        <span className="px-2.5 py-1 rounded-md bg-[#D8A93A]/14 border border-[#D8A93A]/45 font-heading text-lg font-black text-[#D8A93A] tabular-nums leading-none">
                          {item.ovr}
                        </span>
                        <span className="font-mono text-[10px] text-[#A8ABB6] tabular-nums">
                          {item.esbrPoints} pts
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Desktop Editorial Table (md+) */}
              <div className="hidden md:block overflow-x-auto border-b border-white/12">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="border-b border-white/16 text-[11px] font-mono uppercase tracking-wider text-[#A8ABB6]">
                      <th className="py-3.5 pr-4 w-16">#</th>
                      <th className="py-3.5 px-4">Entitas</th>
                      <th className="py-3.5 px-4">Game &amp; Wilayah</th>
                      <th className="py-3.5 px-4 text-center">Match (W-L)</th>
                      <th className="py-3.5 px-4 text-center">ESBR / Delta</th>
                      <th className="py-3.5 px-4 text-center">Peak</th>
                      <th className="py-3.5 pl-4 text-right">OVR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-xs">
                    {filtered.map((item) => {
                      const deltaFromBase = item.esbrPoints - 1200;
                      const deltaText =
                        deltaFromBase > 0
                          ? `+${deltaFromBase}`
                          : deltaFromBase < 0
                          ? `${deltaFromBase}`
                          : "0";
                      const deltaColor =
                        deltaFromBase > 0
                          ? "text-[#34D399]"
                          : deltaFromBase < 0
                          ? "text-[#FF6B63]"
                          : "text-[#8B8F9C]";

                      const specialMeta = item.specialCardType
                        ? getSpecialCardMeta(item.specialCardType)
                        : null;

                      return (
                        <tr
                          key={item.profileId}
                          className="hover:bg-white/[0.03] transition-colors"
                        >
                          <td className="py-4 pr-4 font-heading font-black text-base tabular-nums">
                            <span
                              className={
                                item.rank === 1
                                  ? "text-[#D8A93A]"
                                  : item.rank === 2
                                  ? "text-[#E2E8F0]"
                                  : item.rank === 3
                                  ? "text-[#E5AA80]"
                                  : "text-[#8B8F9C] font-mono text-xs font-bold"
                              }
                            >
                              #{String(item.rank).padStart(2, "0")}
                            </span>
                          </td>

                          <td className="py-4 px-4">
                            <Link
                              href={`/${item.entityType}/${item.slug}`}
                              className="group inline-flex flex-col min-w-0"
                            >
                              <span className="flex flex-wrap items-center gap-1.5">
                                <span className="font-heading text-lg font-extrabold uppercase text-[#F7F6F2] group-hover:text-[#D8A93A] truncate transition-colors">
                                  {item.ign || item.displayName}
                                </span>
                                {item.verificationStatus === "verified" && (
                                  <ShieldCheck
                                    className="w-3.5 h-3.5 text-[#D8A93A] shrink-0"
                                    aria-label="Terverifikasi Emas"
                                  />
                                )}
                                {specialMeta && (
                                  <span
                                    title={item.specialCardLabel || specialMeta.name}
                                    className="inline-flex items-center gap-1 px-1.5 py-[1.5px] rounded font-mono text-[9px] font-extrabold uppercase tracking-wider border shrink-0"
                                    style={{
                                      borderColor: `${specialMeta.primaryAccent}85`,
                                      color: specialMeta.primaryAccent,
                                      backgroundColor: `${specialMeta.primaryAccent}1A`,
                                    }}
                                  >
                                    <Sparkles className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                                    <span>{specialMeta.shortLabel}</span>
                                  </span>
                                )}
                                {item.isProvisional && (
                                  <span className="font-mono text-[10px] font-bold uppercase text-[#A8ABB6]">
                                    [PROV]
                                  </span>
                                )}
                              </span>
                              <span className="text-[11px] font-mono text-[#8B8F9C]">
                                {item.esportId} /{" "}
                                {specialMeta
                                  ? specialMeta.name.toUpperCase()
                                  : item.rarityTier.toUpperCase()}
                              </span>
                            </Link>
                          </td>

                          <td className="py-4 px-4">
                            <span className="text-[#F7F6F2] font-semibold block">
                              {item.gameName}
                            </span>
                            <span className="text-[11px] text-[#A8ABB6] inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-[#D8A93A]" aria-hidden="true" />
                              <span>{item.regionName}</span>
                            </span>
                          </td>

                          <td className="py-4 px-4 text-center font-mono text-[#F7F6F2] tabular-nums">
                            <span className="font-bold">{item.matchesPlayed}</span>{" "}
                            <span className="text-[#A8ABB6]">
                              ({item.wins}W-{item.losses}L)
                            </span>
                          </td>

                          <td className="py-4 px-4 text-center font-mono tabular-nums">
                            <span className="font-bold text-[#F7F6F2] block">
                              {item.esbrPoints}
                            </span>
                            <span className={`text-[10px] font-bold ${deltaColor}`}>
                              {deltaText} pts
                            </span>
                          </td>

                          <td className="py-4 px-4 text-center font-mono font-bold text-[#A8ABB6] tabular-nums">
                            {item.peakOvr}
                          </td>

                          <td className="py-4 pl-4 text-right">
                            <span className="font-heading text-2xl sm:text-3xl font-black text-[#D8A93A] tabular-nums leading-none">
                              {item.ovr}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
