"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Users,
  ShieldCheck,
  MapPin,
  Trophy,
  Newspaper,
  Gamepad2,
  GraduationCap,
  Building2,
  School,
  Sparkles,
  Calendar,
  Award,
  PlusCircle,
  BookOpen,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EsportCard } from "@/components/card/EsportCard";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";
import { AccessibleBannerSlider } from "@/components/banner/AccessibleBannerSlider";
import { OFFICIAL_GAMES } from "@/data/games";
import { TOURNAMENT_TIER_CONFIG } from "@esport-sumbar/domain";
import type { PlatformStats } from "@/lib/services/stats";
import type { PublicArticle } from "@/lib/services/news";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import type { Banner, ContentBlock } from "@esport-sumbar/contracts";
import type { TournamentSummary } from "@/lib/services/tournaments";
import type { LeaderboardEntry } from "@/lib/services/ratings";

interface HomePageClientProps {
  stats: PlatformStats;
  articles: PublicArticle[];
  profiles: UnifiedProfileDetail[];
  topBanners?: Banner[];
  middleBanners?: Banner[];
  heroBlock?: ContentBlock | null;
  initialMyProfile?: UnifiedProfileDetail | null;
  tournaments?: TournamentSummary[];
  topRatedPlayers?: LeaderboardEntry[];
}

const ECOSYSTEM_PILLARS = [
  { href: "/players", label: "Atlet / Player", desc: "Kartu EA FC & Rating OVR resmi", icon: Gamepad2 },
  { href: "/teams", label: "Klub & Tim", desc: "Rating tim terhubung ke roster aktif", icon: Users },
  { href: "/coaches", label: "Pelatih / Coach", desc: "Rating pelatih dari ΔOVR pemain", icon: GraduationCap },
  { href: "/tournaments", label: "Event Organizer", desc: "Buat turnamen & klasifikasi lengkap", icon: Trophy },
  { href: "/communities", label: "Komunitas", desc: "Wadah gamer 19 Kab/Kota Sumbar", icon: Sparkles },
  { href: "/venues", label: "Venue / Arena", desc: "iCafe, arena LAN & gaming hub", icon: Building2 },
  { href: "/campuses", label: "UKM Kampus", desc: "Unit kegiatan esport perguruan tinggi", icon: Award },
  { href: "/schools", label: "Ekskul Sekolah", desc: "Pembinaan pelajar berstandar UU PDP", icon: School },
];

// Showcase reference templates ONLY used in the Hero 3D visual stage when < 3 real profiles exist yet
const TIER_SHOWCASE_DEMOS = [
  {
    id: "tier-gold",
    type: "player" as const,
    rarity: "elite" as const,
    verification: "verified" as const,
    data: {
      esportId: "ESB-PDG-PL-ELITE",
      displayName: "Tier Elite 24K",
      ign: "ELITE TIER",
      role: "MID",
      game: "Mobile Legends: Bang Bang",
      region: { name: "Kota Padang", code: "PDG" },
      rating: {
        ovr: 85,
        esbrPoints: 1740,
        wins: 14,
        losses: 4,
        subStats: { MEC: 87, IMP: 86, OBJ: 84, CON: 85, EXP: 82, TWR: 86 },
      },
    },
  },
  {
    id: "tier-legend",
    type: "player" as const,
    rarity: "legend" as const,
    verification: "verified" as const,
    data: {
      esportId: "ESB-SB-PL-LEGEND",
      displayName: "Tier Legend Mythic",
      ign: "LEGEND OVR",
      role: "IGL",
      game: "Mobile Legends: Bang Bang",
      region: { name: "Sumatera Barat", code: "SUMBAR" },
      rating: {
        ovr: 94,
        esbrPoints: 2080,
        wins: 28,
        losses: 5,
        subStats: { MEC: 95, IMP: 94, OBJ: 93, CON: 94, EXP: 96, TWR: 95 },
      },
    },
  },
  {
    id: "tier-silver",
    type: "player" as const,
    rarity: "contender" as const,
    verification: "unverified" as const,
    data: {
      esportId: "ESB-BKT-PL-SILVER",
      displayName: "Tier Contender",
      ign: "CONTENDER",
      role: "JGL",
      game: "PUBG Mobile",
      region: { name: "Bukittinggi", code: "BKT" },
      rating: {
        ovr: 74,
        esbrPoints: 1440,
        wins: 8,
        losses: 4,
        subStats: { MEC: 76, IMP: 75, OBJ: 72, CON: 74, EXP: 71, TWR: 75 },
      },
    },
  },
];

export function HomePageClient({
  stats,
  articles,
  profiles,
  topBanners = [],
  middleBanners = [],
  heroBlock,
  initialMyProfile,
  tournaments = [],
  topRatedPlayers = [],
}: HomePageClientProps) {
  const [selectedGame, setSelectedGame] = useState<string>("all");

  const mappedCards = useMemo(
    () => profiles.map((p) => ({ profile: p, card: mapProfileToCardVariantItem(p) })),
    [profiles]
  );

  const filteredCards = useMemo(() => {
    if (selectedGame === "all") return mappedCards;
    return mappedCards.filter((item) =>
      item.card.data.game.toLowerCase().includes(selectedGame.toLowerCase())
    );
  }, [mappedCards, selectedGame]);

  // Build 3-card Hero Fanned Stage: prioritize real DB profiles, fill remaining fan slots with Tier Preview Showcase
  const heroStageCards = useMemo(() => {
    const real = mappedCards.slice(0, 3).map((m) => ({
      id: m.profile.id,
      slug: m.profile.slug,
      type: m.card.type,
      rarity: m.card.rarity,
      verification: m.card.verification,
      data: m.card.data,
      isReal: true,
    }));

    if (real.length >= 3) {
      return [real[1], real[0], real[2]];
    }
    if (real.length === 2) {
      return [real[1], real[0], { ...TIER_SHOWCASE_DEMOS[2], slug: "", isReal: false }];
    }
    if (real.length === 1) {
      return [
        { ...TIER_SHOWCASE_DEMOS[0], slug: "", isReal: false },
        real[0],
        { ...TIER_SHOWCASE_DEMOS[2], slug: "", isReal: false },
      ];
    }
    return TIER_SHOWCASE_DEMOS.map((d) => ({ ...d, slug: "", isReal: false }));
  }, [mappedCards]);

  const heroSubtitle =
    heroBlock?.content?.subtitle ||
    "Platform ekosistem esports Sumatera Barat: kartu kolektor gaya EA FC, turnamen Event Organizer, dan sistem rating OVR resmi yang saling terhubung.";

  return (
    <div className="min-h-screen bg-[#060814] text-[#F5F7FF] flex flex-col font-sans overflow-x-clip">
      <Navbar />

      {topBanners.length > 0 && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <AccessibleBannerSlider banners={topBanners as any} />
        </div>
      )}

      <main className="flex-1 pb-28 lg:pb-16">
        {/* ================================================================ */}
        {/* 1. DYNAMIC STADIUM SPOTLIGHT HERO (MATCHES V4 APPROVED MOCKUP)   */}
        {/* ================================================================ */}
        <section className="relative pt-6 sm:pt-10 pb-14 lg:pb-20 overflow-hidden">
          {/* Atmospheric Stadium Crown Spotlight + Subtle Architectural Grid */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse 68% 54% at 68% 24%, rgba(212,175,55,0.17), rgba(217,17,71,0.12) 42%, transparent 74%), radial-gradient(ellipse 46% 40% at 14% 20%, rgba(56,189,248,0.08), transparent 70%)",
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none opacity-[0.045]"
            style={{
              backgroundImage:
                "linear-gradient(to right, #FFFFFF 1px, transparent 1px), linear-gradient(to bottom, #FFFFFF 1px, transparent 1px)",
              backgroundSize: "56px 56px",
              maskImage: "linear-gradient(to bottom, rgba(0,0,0,0.85), transparent 82%)",
              WebkitMaskImage: "linear-gradient(to bottom, rgba(0,0,0,0.85), transparent 82%)",
            }}
          />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
              {/* LEFT: Editorial Headline + Dual CTAs + 4 Live Metric Tiles */}
              <div className="lg:col-span-6 flex flex-col gap-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/[0.12] text-xs font-mono text-[#F7D774] w-fit">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#F7D774]" />
                  <span>
                    {initialMyProfile
                      ? `Selamat datang kembali, ${initialMyProfile.displayName}`
                      : "ESPORT SUMBAR • 19 KOTA & KABUPATEN"}
                  </span>
                </div>

                <h1 className="font-heading text-4xl sm:text-5xl lg:text-[62px] font-extrabold uppercase tracking-tight leading-[0.98] text-white">
                  EKOSISTEM &amp; RATING{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FDE68A] via-[#F7D774] to-[#D4AF37]">
                    ESPORT SUMBAR
                  </span>
                </h1>

                <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed max-w-xl">
                  {heroSubtitle}
                </p>

                {/* Primary & Secondary Action Buttons */}
                <div className="flex flex-wrap items-center gap-3">
                  {initialMyProfile ? (
                    <>
                      <Link
                        href={`/${initialMyProfile.entityType}/${initialMyProfile.slug}`}
                        className="min-h-[48px] px-6 py-3 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 transition-all shadow-[0_10px_28px_rgba(217,17,71,0.38)]"
                      >
                        <span>Lihat Kartu Saya</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                      <Link
                        href="/me/ecosystem"
                        className="min-h-[48px] px-5 py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.14] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors backdrop-blur-md"
                      >
                        <span>Hub Ekosistem</span>
                      </Link>
                    </>
                  ) : (
                    <Link
                      href="/register"
                      className="min-h-[48px] px-6 py-3 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 transition-all shadow-[0_10px_28px_rgba(217,17,71,0.38)]"
                    >
                      <span>Daftar &amp; Buat Kartu</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  )}

                  <Link
                    href="/tournaments"
                    className="min-h-[48px] px-5 py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.14] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors backdrop-blur-md"
                  >
                    <Trophy className="w-4 h-4 text-[#F7D774]" />
                    <span>Lihat Turnamen Live</span>
                  </Link>
                </div>

                {/* 4 Sleek Live Stat Tiles */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                  {[
                    {
                      label: "Atlet Terdata",
                      val: stats.totalPlayers ?? stats.totalEntities ?? 0,
                      accent: "text-white",
                    },
                    {
                      label: "Tim & Klub",
                      val: stats.totalTeams ?? 0,
                      accent: "text-white",
                    },
                    {
                      label: "Turnamen Aktif",
                      val: tournaments.length,
                      accent: "text-[#F7D774]",
                    },
                    {
                      label: "Terverifikasi",
                      val: stats.verifiedCount ?? 0,
                      accent: "text-[#34D399]",
                    },
                  ].map((tile) => (
                    <div
                      key={tile.label}
                      className="p-3.5 rounded-2xl bg-white/[0.04] backdrop-blur-md border border-white/[0.09] flex flex-col"
                    >
                      <span
                        className={`font-heading text-2xl sm:text-3xl font-extrabold tabular-nums leading-none ${tile.accent}`}
                      >
                        {tile.val}
                      </span>
                      <span className="text-[11px] font-medium text-[#94A3B8] mt-1">
                        {tile.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* RIGHT: 3D Fanned Collector Card Stage + Illuminated Arena Pedestal */}
              <div className="lg:col-span-6 relative flex flex-col items-center justify-center py-4">
                <div className="relative flex items-center justify-center w-full max-w-[540px] min-h-[395px] sm:min-h-[430px]">
                  {/* Left Flank Card (Desktop / Tablet) */}
                  <div className="hidden sm:block absolute left-0 sm:left-3 top-10 -rotate-6 scale-[0.78] opacity-85 hover:opacity-100 hover:scale-[0.82] transition-all duration-300 z-10">
                    <EsportCard
                      type={heroStageCards[0].type}
                      rarity={heroStageCards[0].rarity}
                      verification={heroStageCards[0].verification}
                      data={heroStageCards[0].data}
                      size="sm"
                      interactive={true}
                    />
                  </div>

                  {/* Right Flank Card (Desktop / Tablet) */}
                  <div className="hidden sm:block absolute right-0 sm:right-3 top-10 rotate-6 scale-[0.78] opacity-85 hover:opacity-100 hover:scale-[0.82] transition-all duration-300 z-10">
                    <EsportCard
                      type={heroStageCards[2].type}
                      rarity={heroStageCards[2].rarity}
                      verification={heroStageCards[2].verification}
                      data={heroStageCards[2].data}
                      size="sm"
                      interactive={true}
                    />
                  </div>

                  {/* Centerpiece Spotlight Card */}
                  <div className="relative z-20">
                    <EsportCard
                      type={heroStageCards[1].type}
                      rarity={heroStageCards[1].rarity}
                      verification={heroStageCards[1].verification}
                      data={heroStageCards[1].data}
                      size="md"
                      interactive={true}
                    />
                  </div>

                  {/* Subtle Illuminated Arena Pedestal Glow */}
                  <div
                    aria-hidden="true"
                    className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-[300px] sm:w-[390px] h-10 rounded-full blur-xl opacity-65 pointer-events-none"
                    style={{
                      background:
                        "radial-gradient(ellipse at center, rgba(212,175,55,0.45), rgba(217,17,71,0.22) 55%, transparent 80%)",
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[240px] sm:w-[320px] h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#F7D774]/75 to-transparent pointer-events-none"
                  />
                </div>

                <span className="mt-4 text-[11px] font-mono text-[#94A3B8]">
                  Klik atau arahkan kursor pada kartu untuk efek foil 3D &amp; QR verifikasi
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 2. TURNAMEN AKTIF & TOP 3 RATING OVR (EXACT V4 REFERENCE SPLIT)  */}
        {/* ================================================================ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-[#F7D774]">
                Kompetisi &amp; Peringkat Live
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold uppercase text-white mt-0.5">
                Turnamen Aktif &amp; Rating Resmi
              </h2>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold">
              <Link href="/tournaments" className="text-[#FF4D79] hover:text-white transition-colors">
                Semua Turnamen →
              </Link>
              <Link href="/rating-rules" className="text-[#F7D774] hover:text-white transition-colors">
                Formula Rating →
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* LEFT 7 COLS: Active Tournaments Showcase */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {tournaments.length > 0 ? (
                tournaments.slice(0, 2).map((t) => {
                  const tierSpec =
                    TOURNAMENT_TIER_CONFIG[t.tier] || TOURNAMENT_TIER_CONFIG.unrated;
                  return (
                    <div
                      key={t.id}
                      className="p-5 rounded-3xl bg-gradient-to-b from-[#131830] to-[#0B0E1D] border border-white/10 hover:border-[#F7D774]/45 transition-all flex flex-col justify-between gap-4 shadow-xl"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="px-2.5 py-1 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#F7D774] text-[10px] font-mono font-bold uppercase">
                            {tierSpec.shortLabel}
                          </span>
                          <span className="px-2.5 py-1 rounded-lg bg-white/10 text-white text-[10px] font-mono font-bold uppercase">
                            {t.gameShort}
                          </span>
                        </div>
                        <h3 className="font-heading text-xl font-extrabold text-white leading-tight">
                          {t.title}
                        </h3>
                        <p className="text-xs text-[#94A3B8] mt-2 inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#F7D774]" />
                          {new Date(t.startAt).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            timeZone: "Asia/Jakarta",
                          })}{" "}
                          • {t.regionName}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                        <div>
                          <span className="text-[10px] font-mono text-[#94A3B8] block">
                            {t.registeredCount}/{t.maxParticipants} Slot
                          </span>
                          <span className="font-heading text-lg font-extrabold text-[#F7D774]">
                            {t.prizePoolIdr > 0
                              ? `Rp ${t.prizePoolIdr.toLocaleString("id-ID")}`
                              : "Open Event"}
                          </span>
                        </div>
                        <Link
                          href={`/tournaments/${t.slug}`}
                          className="min-h-[38px] px-4 py-2 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-extrabold inline-flex items-center"
                        >
                          Daftar
                        </Link>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="sm:col-span-2 p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-[#16132B] via-[#0E1226] to-[#090B17] border border-white/10 flex flex-col justify-between gap-5">
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#F7D774] text-[11px] font-mono font-bold uppercase">
                      <Trophy className="w-3.5 h-3.5" /> Event Organizer Terbuka
                    </span>
                    <h3 className="font-heading text-2xl sm:text-3xl font-extrabold uppercase text-white mt-3">
                      Selenggarakan Turnamen Esport Anda di Sumbar
                    </h3>
                    <p className="text-xs sm:text-sm text-[#CBD5E1] mt-2 leading-relaxed max-w-xl">
                      Daftar sebagai Event Organizer (EO), atur klasifikasi lengkap (Tier 1-4,
                      format bagan, syarat OVR, hadiah), terima pendaftaran tim/solo, dan hitung
                      Rating OVR otomatis.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href="/onboarding?mode=org&type=organizer"
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-extrabold inline-flex items-center gap-2"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Daftar Jadi EO Sekarang</span>
                    </Link>
                    <Link
                      href="/tournaments"
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.06] border border-white/12 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <span>Buka Hub Turnamen</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT 5 COLS: Top 3 OVR Rating Mini Leaderboard */}
            <div className="lg:col-span-5 p-5 sm:p-6 rounded-3xl bg-gradient-to-b from-[#131830] to-[#0B0E1D] border border-white/10 flex flex-col justify-between gap-4 shadow-xl">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                <h3 className="font-heading text-lg font-extrabold uppercase text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-[#F7D774]" />
                  <span>Top OVR Rating Sumbar</span>
                </h3>
                <Link
                  href="/leaderboard"
                  className="text-xs font-bold text-[#F7D774] hover:underline"
                >
                  Klasemen →
                </Link>
              </div>

              {topRatedPlayers.length === 0 ? (
                <p className="text-xs text-[#94A3B8] py-6 text-center">
                  Peringkat OVR akan tampil otomatis saat atlet mulai terdaftar dan bertanding.
                </p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {topRatedPlayers.slice(0, 4).map((p) => (
                    <Link
                      key={p.profileId}
                      href={`/${p.entityType}/${p.slug}`}
                      className="p-3 rounded-2xl bg-[#070A16] border border-white/[0.08] hover:border-[#F7D774]/45 flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg font-heading font-extrabold text-sm flex items-center justify-center shrink-0 ${
                            p.rank === 1
                              ? "bg-[#F7D774] text-[#090B17]"
                              : p.rank === 2
                              ? "bg-[#CBD5E1] text-[#090B17]"
                              : p.rank === 3
                              ? "bg-[#D4956A] text-[#090B17]"
                              : "bg-white/10 text-[#94A3B8]"
                          }`}
                        >
                          #{p.rank}
                        </span>
                        <div className="min-w-0">
                          <span className="font-heading text-base font-bold text-white truncate block leading-tight">
                            {p.ign || p.displayName}
                          </span>
                          <span className="text-[11px] font-mono text-[#94A3B8] truncate block">
                            {p.regionCode} • {p.gameName}
                          </span>
                        </div>
                      </div>

                      <span className="w-10 h-10 rounded-full bg-[#D91147]/20 border border-[#D91147]/55 font-heading text-lg font-extrabold text-[#F7D774] flex items-center justify-center shrink-0 tabular-nums">
                        {p.ovr}
                      </span>
                    </Link>
                  ))}
                </div>
              )}

              <Link
                href="/rating-rules"
                className="text-xs text-[#94A3B8] hover:text-white inline-flex items-center gap-1.5 pt-2 border-t border-white/10"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#F7D774]" />
                <span>Pelajari rumus Player, Tim &amp; Coach Rating ESBR V1</span>
              </Link>
            </div>
          </div>
        </section>

        {middleBanners.length > 0 && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <AccessibleBannerSlider banners={middleBanners as any} />
          </div>
        )}

        {/* ================================================================ */}
        {/* 3. KARTU KOLEKTOR EKOSISTEM + HORIZONTAL GAME PILL FILTERS       */}
        {/* ================================================================ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-[#FF4D79]">
                Direktori Live • Kartu Kolektor EA FC
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold uppercase text-white mt-0.5">
                Profil Terdaftar Sumatera Barat
              </h2>
            </div>
            <Link
              href="/explore"
              className="text-xs font-bold text-[#FF4D79] hover:text-white transition-colors"
            >
              Jelajahi Semua Profil →
            </Link>
          </div>

          {/* Horizontal Game Filter Pills (Matches Mobile Reference) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-5 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedGame("all")}
              className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedGame === "all"
                  ? "bg-[#D91147] text-white shadow-[0_4px_14px_rgba(217,17,71,0.35)]"
                  : "bg-white/[0.05] border border-white/10 text-[#CBD5E1] hover:text-white"
              }`}
            >
              Semua Game
            </button>
            {OFFICIAL_GAMES.slice(0, 7).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedGame(g.name)}
                className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedGame === g.name
                    ? "bg-[#D91147] text-white shadow-[0_4px_14px_rgba(217,17,71,0.35)]"
                    : "bg-white/[0.05] border border-white/10 text-[#CBD5E1] hover:text-white"
                }`}
              >
                {g.shortName}
              </button>
            ))}
          </div>

          {filteredCards.length === 0 ? (
            <div className="p-10 rounded-3xl bg-[#0D1124] border border-white/10 text-center text-xs text-[#94A3B8]">
              Belum ada profil terdaftar pada filter cabang game ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 justify-items-center">
              {filteredCards.slice(0, 8).map(({ profile, card }) => (
                <div key={profile.id} className="w-[244px] flex flex-col items-center gap-2.5">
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
                    className="w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-xs font-bold text-white flex items-center justify-between transition-colors"
                  >
                    <span className="truncate">{profile.ign || profile.displayName}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#F7D774] shrink-0" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ================================================================ */}
        {/* 4. 8 PILAR EKOSISTEM + WARTA TERBARU                             */}
        {/* ================================================================ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-6">
            <span className="text-xs font-mono uppercase tracking-wider text-[#F7D774]">
              8 Pilar Terhubung
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold uppercase text-white mt-0.5">
              Jaringan Ekosistem Esport Ranah Minang
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            {ECOSYSTEM_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <Link
                  key={pillar.label}
                  href={pillar.href}
                  className="p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-[#12172E] to-[#0B0E1D] border border-white/[0.09] hover:border-[#F7D774]/45 transition-all hover:-translate-y-0.5 flex flex-col gap-2.5 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-[#F7D774] group-hover:bg-[#D91147]/20 group-hover:text-[#FF4D79] transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-heading text-lg font-bold text-white group-hover:text-[#F7D774] transition-colors">
                      {pillar.label}
                    </h3>
                    <p className="text-xs text-[#94A3B8] mt-0.5 leading-snug">{pillar.desc}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* WARTA TERKINI */}
        {articles.length > 0 && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div className="flex items-center gap-2">
                <Newspaper className="w-5 h-5 text-[#FF4D79]" />
                <h2 className="font-heading text-2xl font-extrabold uppercase text-white">
                  Warta &amp; Liputan Esport Sumbar
                </h2>
              </div>
              <Link href="/news" className="text-xs font-bold text-[#FF4D79] hover:text-white">
                Semua Berita →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {articles.map((art) => (
                <Link
                  key={art.id}
                  href={`/news/${art.slug}`}
                  className="p-5 rounded-2xl bg-[#0D1124] border border-white/10 hover:border-[#F7D774]/45 transition-all flex flex-col justify-between gap-3 group"
                >
                  <div>
                    <span className="text-[11px] font-mono uppercase text-[#FF4D79]">
                      {art.category}
                    </span>
                    <h3 className="font-heading text-lg font-bold text-white group-hover:text-[#F7D774] mt-1 line-clamp-2 leading-snug">
                      {art.title}
                    </h3>
                  </div>
                  <span className="text-[11px] font-mono text-[#94A3B8] inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#F7D774]" />
                    {new Date(art.publishedAt).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      timeZone: "Asia/Jakarta",
                    })}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
