"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ChevronRight,
  ArrowRight,
  Search,
  ShieldCheck,
  Trophy,
  Newspaper,
  MapPin,
} from "lucide-react";
import { getSpecialCardMeta, TOURNAMENT_TIER_CONFIG } from "@esport-sumbar/domain";
import { EsportCard } from "@/components/card/EsportCard";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import type { RegionDetail } from "@/data/regions";
import type { RegionMapStat } from "@/lib/services/stats";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import type { TournamentSummary } from "@/lib/services/tournaments";
import type { PublicArticle } from "@/lib/services/news";

export interface RegionViewerState {
  isAuthenticated: boolean;
  hasProfile: boolean;
  hasOrganizerProfile: boolean;
  primaryProfileName?: string | null;
}

interface RegionDetailClientProps {
  region: RegionDetail;
  regionStat: RegionMapStat;
  profiles: UnifiedProfileDetail[];
  tournaments: TournamentSummary[];
  localNews: PublicArticle[];
  initialTypeFilter?: string;
  viewerState: RegionViewerState;
}

type EntityTabId =
  | "all"
  | "player"
  | "team"
  | "coach"
  | "community"
  | "venue"
  | "organizer"
  | "campus"
  | "school";

const ENTITY_TABS: Array<{
  id: EntityTabId;
  label: string;
  statKey:
    | "totalEntities"
    | "players"
    | "teams"
    | "coaches"
    | "communities"
    | "venues"
    | "organizers"
    | "campuses"
    | "schools";
}> = [
  { id: "all", label: "Semua", statKey: "totalEntities" },
  { id: "player", label: "Atlet", statKey: "players" },
  { id: "team", label: "Tim", statKey: "teams" },
  { id: "coach", label: "Pelatih", statKey: "coaches" },
  { id: "community", label: "Komunitas", statKey: "communities" },
  { id: "venue", label: "Venue", statKey: "venues" },
  { id: "organizer", label: "EO", statKey: "organizers" },
  { id: "campus", label: "Kampus", statKey: "campuses" },
  { id: "school", label: "Sekolah", statKey: "schools" },
];

const VALID_TABS = new Set<string>(ENTITY_TABS.map((t) => t.id));

export function RegionDetailClient({
  region,
  regionStat,
  profiles,
  tournaments,
  localNews,
  initialTypeFilter,
  viewerState,
}: RegionDetailClientProps) {
  const prefersReduced = useReducedMotion();
  const normalizedInitialTab: EntityTabId =
    initialTypeFilter && VALID_TABS.has(initialTypeFilter.toLowerCase())
      ? (initialTypeFilter.toLowerCase() as EntityTabId)
      : "all";

  const [activeTab, setActiveTab] = useState<EntityTabId>(normalizedInitialTab);
  const [searchQuery, setSearchQuery] = useState("");

  const mappedProfiles = useMemo(
    () =>
      profiles.map((profile) => ({
        profile,
        card: mapProfileToCardVariantItem(profile),
      })),
    [profiles]
  );

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mappedProfiles.filter(({ profile }) => {
      const matchType = activeTab === "all" || profile.entityType === activeTab;
      if (!matchType) return false;
      if (!q) return true;
      return (
        profile.displayName.toLowerCase().includes(q) ||
        (profile.ign || "").toLowerCase().includes(q) ||
        (profile.esportId || "").toLowerCase().includes(q) ||
        (profile.mainGameName || "").toLowerCase().includes(q)
      );
    });
  }, [mappedProfiles, activeTab, searchQuery]);

  // Compute display counts prioritizing authoritative regionStat, never below loaded profiles count
  const getTabCount = (tab: (typeof ENTITY_TABS)[number]): number => {
    const statCount = Number(regionStat[tab.statKey]) || 0;
    const loadedCount =
      tab.id === "all"
        ? profiles.length
        : profiles.filter((p) => p.entityType === tab.id).length;
    return Math.max(statCount, loadedCount);
  };

  const heroPrimaryAction = viewerState.isAuthenticated
    ? viewerState.hasProfile
      ? { href: "/me/card", label: "Kelola Profil Saya" }
      : { href: "/onboarding", label: "Lanjutkan Buat Kartu" }
    : { href: "/register", label: `Daftar di ${region.name}` };

  return (
    <div className="w-full flex flex-col">
      {/* ================================================================ */}
      {/* BAND 1: OBSIDIAN REGION HERO + 8-ENTITY HAIRLINE STAT STRIP      */}
      {/* ================================================================ */}
      <section className="bg-[#0B0C10] text-[#F7F6F2] border-b border-white/12 py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8">
          {/* Breadcrumb */}
          <nav
            aria-label="Navigasi wilayah"
            className="flex items-center gap-2 text-xs font-mono text-[#8B8F9C] overflow-x-auto whitespace-nowrap"
          >
            <Link href="/" className="hover:text-[#F7F6F2] transition-colors">
              Beranda
            </Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <Link href="/regions" className="hover:text-[#F7F6F2] transition-colors">
              19 Wilayah
            </Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="text-[#D8A93A] font-bold">{region.name}</span>
          </nav>

          {/* Identity Header + Auth-Aware CTAs */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="flex items-start gap-4 sm:gap-5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-[#14161D] border border-[#D8A93A]/55 flex flex-col items-center justify-center shrink-0">
                <span className="font-heading text-2xl sm:text-3xl font-black text-[#F7F6F2] leading-none">
                  {region.code}
                </span>
                <span className="font-mono text-[10px] font-bold text-[#D8A93A] mt-1 tracking-wider">
                  SUMBAR
                </span>
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#D8A93A]">
                  <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{region.type === "kota" ? "Kota Otonom" : "Kabupaten"}</span>
                  <span className="text-white/25">/</span>
                  <span className="text-[#A8ABB6]">Kode ESB-{region.code}</span>
                  {regionStat.verified > 0 && (
                    <>
                      <span className="text-white/25">/</span>
                      <span className="inline-flex items-center gap-1 text-[#D8A93A] font-bold">
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{regionStat.verified} Terverifikasi</span>
                      </span>
                    </>
                  )}
                </div>

                <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight text-[#F7F6F2] mt-1 leading-[0.95]">
                  {region.name}
                </h1>
                <p className="text-sm sm:text-base text-[#A8ABB6] mt-2.5 max-w-2xl leading-relaxed">
                  {region.description}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link href={heroPrimaryAction.href} className="btn-v5-primary text-xs sm:text-sm">
                <span>{heroPrimaryAction.label}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                href={`/explore?region=${region.code}`}
                className="btn-v5-outline-dark text-xs sm:text-sm"
              >
                <span>Jelajahi Direktori</span>
              </Link>
            </div>
          </div>

          {/* 8-Entity Hairline Stat Strip (Anti-Box, Zero Card Soup) */}
          <div className="border-y border-white/12">
            {/* Primary Totals Row */}
            <div className="grid grid-cols-3 divide-x divide-white/12 border-b border-white/12 py-4">
              <div className="pr-4">
                <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-[#A8ABB6] block">
                  Total Entitas
                </span>
                <span className="font-heading text-3xl sm:text-4xl font-black text-[#F7F6F2] tabular-nums">
                  {Math.max(regionStat.totalEntities, profiles.length)}
                </span>
              </div>
              <div className="px-4">
                <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-[#A8ABB6] block">
                  Terverifikasi
                </span>
                <span className="font-heading text-3xl sm:text-4xl font-black text-[#D8A93A] tabular-nums">
                  {regionStat.verified}
                </span>
              </div>
              <div className="pl-4">
                <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-[#A8ABB6] block">
                  Turnamen Wilayah
                </span>
                <span className="font-heading text-3xl sm:text-4xl font-black text-[#F7F6F2] tabular-nums">
                  {tournaments.length}
                </span>
              </div>
            </div>

            {/* Interactive 8-Entity Breakdown Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
              {ENTITY_TABS.filter((t) => t.id !== "all").map((tab) => {
                const count = getTabCount(tab);
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(isSelected ? "all" : tab.id)}
                    aria-pressed={isSelected}
                    className={`py-3 px-3 text-left transition-colors cursor-pointer min-h-[56px] flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D8A93A] ${
                      isSelected
                        ? "bg-[#D91147]/15 text-[#F7F6F2]"
                        : "hover:bg-white/[0.03] text-[#A8ABB6]"
                    }`}
                  >
                    <span className="font-mono text-[10px] uppercase tracking-wider truncate block">
                      {tab.label}
                    </span>
                    <span
                      className={`font-heading text-2xl font-black tabular-nums leading-none mt-1 ${
                        isSelected
                          ? "text-[#F6D776]"
                          : count > 0
                          ? "text-[#F7F6F2]"
                          : "text-[#6E7487]"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* BAND 2: WARM STONE FILTERABLE DIRECTORY (#F3F0E8)                */}
      {/* ================================================================ */}
      <section className="bg-[#F3F0E8] text-[#111216] py-12 sm:py-16 border-b border-[#111216]/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealBlock>
            {/* Header + Inline Search */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-5 border-b border-[#111216]/14">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#B80D3B]">
                  Direktori Wilayah Live
                </span>
                <h2 className="font-heading text-3xl sm:text-4xl font-black uppercase tracking-tight text-[#111216] mt-0.5">
                  Profil Terdaftar di {region.name}
                </h2>
              </div>

              <div className="relative w-full md:w-80">
                <Search
                  className="w-4 h-4 text-[#4E5260] absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari IGN, nama, game, atau ESPORT ID..."
                  aria-label={`Cari profil di ${region.name}`}
                  className="w-full min-h-[44px] bg-transparent border-b border-[#111216]/25 focus:border-[#B80D3B] pl-7 pr-2 text-sm text-[#111216] placeholder:text-[#4E5260]/75 outline-none transition-colors"
                />
              </div>
            </div>

            {/* Sliding-Underline 9-Tab Filter Bar */}
            <div
              role="tablist"
              aria-label={`Filter entitas di ${region.name}`}
              className="flex items-center gap-5 sm:gap-7 overflow-x-auto scrollbar-none border-b border-[#111216]/14 mb-10"
            >
              {ENTITY_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                const count = getTabCount(tab);
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative py-3.5 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer min-h-[44px] flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B80D3B] ${
                      isActive ? "text-[#111216]" : "text-[#4E5260] hover:text-[#111216]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        isActive ? "text-[#B80D3B]" : "text-[#666A78]"
                      }`}
                    >
                      ({count})
                    </span>
                    {isActive &&
                      (prefersReduced ? (
                        <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#B80D3B]" />
                      ) : (
                        <motion.span
                          layoutId="region-detail-entity-tab"
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                          className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#B80D3B]"
                        />
                      ))}
                  </button>
                );
              })}
            </div>

            {/* Cards Grid or Honest Empty State */}
            {filteredProfiles.length === 0 ? (
              <div className="py-12 border-y border-[#111216]/14 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="font-heading text-xl font-black uppercase text-[#111216]">
                    Belum Ada Profil pada Filter Ini
                  </p>
                  <p className="text-sm text-[#4E5260] mt-1">
                    {activeTab === "all" && !searchQuery.trim()
                      ? `Belum ada profil publik terdaftar di ${region.name}.`
                      : `Tidak ditemukan profil yang cocok di ${region.name} untuk kategori atau pencarian ini.`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  {(activeTab !== "all" || searchQuery.trim()) && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("all");
                        setSearchQuery("");
                      }}
                      className="btn-v5-outline-light text-xs"
                    >
                      Tampilkan Semua Kategori
                    </button>
                  )}
                  <Link href={heroPrimaryAction.href} className="btn-v5-primary text-xs">
                    <span>{heroPrimaryAction.label}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 justify-items-center">
                {filteredProfiles.map(({ profile, card }) => {
                  const specialMeta = getSpecialCardMeta(profile.specialCardType);
                  return (
                    <div key={profile.id} className="w-[248px] flex flex-col items-center gap-3">
                      <EsportCard
                        type={card.type}
                        rarity={card.rarity}
                        verification={card.verification}
                        data={card.data}
                        size="sm"
                        interactive={true}
                      />
                      <Link
                        href={`/${profile.entityType}/${profile.slug}`}
                        className="w-full py-2 border-b border-[#111216]/20 hover:border-[#B80D3B] text-xs font-bold text-[#111216] hover:text-[#B80D3B] flex items-center justify-between gap-2 transition-colors min-h-[44px]"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="truncate">{profile.ign || profile.displayName}</span>
                          {specialMeta && (
                            <span className="px-1.5 py-0.5 rounded bg-[#111216] text-[#F6D776] font-mono text-[9px] font-bold uppercase shrink-0">
                              {specialMeta.shortLabel}
                            </span>
                          )}
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </RevealBlock>
        </div>
      </section>

      {/* ================================================================ */}
      {/* BAND 3: GRAPHITE LOCAL TOURNAMENTS & REGIONAL NEWS (#14161D)     */}
      {/* ================================================================ */}
      <section className="bg-[#14161D] text-[#F7F6F2] py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-0">
            {/* Left 7 Cols: Local Tournaments */}
            <div className="lg:col-span-7 lg:pr-10 flex flex-col gap-5">
              <div className="flex items-end justify-between gap-4 pb-4 border-b border-white/12">
                <div>
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A] inline-flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Kompetisi Daerah</span>
                  </span>
                  <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#F7F6F2] mt-1">
                    Turnamen di {region.name}
                  </h2>
                </div>
                <Link
                  href="/tournaments"
                  className="link-editorial text-xs text-[#F7F6F2] hover:text-[#D8A93A]"
                >
                  <span>Semua Turnamen</span>
                </Link>
              </div>

              {tournaments.length > 0 ? (
                <div className="flex flex-col divide-y divide-white/10">
                  {tournaments.map((t) => {
                    const tierSpec =
                      TOURNAMENT_TIER_CONFIG[t.tier] || TOURNAMENT_TIER_CONFIG.unrated;
                    return (
                      <div
                        key={t.id}
                        className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.025] px-2 -mx-2 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 font-mono text-[11px] uppercase">
                            <span className="text-[#D8A93A] font-bold">{t.gameShort}</span>
                            <span className="text-white/25">/</span>
                            <span className="text-[#A8ABB6]">{tierSpec.shortLabel}</span>
                            <span className="text-white/25">/</span>
                            <span className="text-[#A8ABB6]">
                              {new Date(t.startAt).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                                timeZone: "Asia/Jakarta",
                              })}
                            </span>
                          </div>
                          <Link
                            href={`/tournaments/${t.slug}`}
                            className="font-heading text-xl font-extrabold uppercase text-[#F7F6F2] hover:text-[#D8A93A] transition-colors block truncate mt-0.5"
                          >
                            {t.title}
                          </Link>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          <div className="text-left sm:text-right">
                            <span className="font-heading text-base font-extrabold text-[#D8A93A] block tabular-nums">
                              {t.prizePoolIdr > 0
                                ? `Rp ${t.prizePoolIdr.toLocaleString("id-ID")}`
                                : "Open Event"}
                            </span>
                            <span className="font-mono text-[10px] text-[#8B8F9C] block">
                              {t.registeredCount}/{t.maxParticipants} Slot
                            </span>
                          </div>
                          <Link
                            href={`/tournaments/${t.slug}`}
                            className="min-h-[44px] px-4 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-extrabold inline-flex items-center transition-colors"
                          >
                            Detail
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-6 flex flex-col gap-3">
                  <p className="text-sm text-[#A8ABB6] leading-relaxed">
                    Belum ada jadwal turnamen khusus untuk {region.name} saat ini. Anda dapat
                    mengikuti turnamen lintas Sumatera Barat atau menyelenggarakan turnamen sebagai
                    Event Organizer.
                  </p>
                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <Link
                      href={
                        viewerState.hasOrganizerProfile
                          ? "/me/organizer"
                          : "/onboarding?mode=org&type=organizer"
                      }
                      className="btn-v5-primary text-xs"
                    >
                      <span>
                        {viewerState.hasOrganizerProfile
                          ? "Buka Workspace EO"
                          : "Ajukan Event Organizer"}
                      </span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    <Link
                      href="/tournaments"
                      className="link-editorial text-xs text-[#F7F6F2] hover:text-[#D8A93A]"
                    >
                      Lihat Turnamen Provinsi
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Right 5 Cols: Local News */}
            <div className="lg:col-span-5 lg:pl-10 lg:border-l lg:border-white/10 flex flex-col gap-5">
              <div className="flex items-end justify-between gap-4 pb-4 border-b border-white/12">
                <div>
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A] inline-flex items-center gap-1.5">
                    <Newspaper className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Liputan Lokal</span>
                  </span>
                  <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#F7F6F2] mt-1">
                    Warta Wilayah
                  </h2>
                </div>
                <Link
                  href="/news"
                  className="link-editorial text-xs text-[#F7F6F2] hover:text-[#D8A93A]"
                >
                  <span>Semua Berita</span>
                </Link>
              </div>

              {localNews.length > 0 ? (
                <div className="flex flex-col divide-y divide-white/10">
                  {localNews.map((article) => (
                    <Link
                      key={article.id}
                      href={`/news/${article.slug}`}
                      className="py-4 first:pt-0 group flex flex-col gap-1"
                    >
                      <span className="font-mono text-[10px] font-bold uppercase text-[#D8A93A]">
                        {article.category} /{" "}
                        {new Date(article.publishedAt).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          timeZone: "Asia/Jakarta",
                        })}
                      </span>
                      <h3 className="font-heading text-lg font-extrabold uppercase text-[#F7F6F2] group-hover:text-[#D8A93A] transition-colors leading-snug line-clamp-2">
                        {article.title}
                      </h3>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#A8ABB6] leading-relaxed py-4">
                  Belum ada berita khusus wilayah {region.name}. Lihat arsip berita esport
                  Sumatera Barat di halaman Warta.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
