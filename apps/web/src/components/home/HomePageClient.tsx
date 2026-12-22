"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Compass,
  ChevronRight,
  ShieldCheck,
  Award,
  MapPin,
  ArrowRight,
  Users,
  Gamepad2,
  Building2,
  GraduationCap,
  Flame,
  CreditCard,
  UserPlus,
  Network,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EsportCard } from "@/components/card/EsportCard";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";
import { REGIONS_DETAIL } from "@/data/regions";
import { createClient } from "@/lib/supabase/client";
import type { PlatformStats } from "@/lib/services/stats";
import type { PublicArticle } from "@/lib/services/news";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import type { Banner, ContentBlock } from "@esport-sumbar/contracts";
import { AccessibleBannerSlider } from "@/components/banner/AccessibleBannerSlider";

interface HomePageClientProps {
  stats: PlatformStats;
  articles: PublicArticle[];
  profiles: UnifiedProfileDetail[];
  topBanners?: Banner[];
  middleBanners?: Banner[];
  heroBlock?: ContentBlock | null;
  initialMyProfile?: UnifiedProfileDetail | null;
}

function formatDateID(isoDate?: string | null): string {
  if (!isoDate) return "";
  try {
    return new Date(isoDate).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    });
  } catch {
    return "";
  }
}

export function HomePageClient({
  stats,
  articles,
  profiles,
  topBanners = [],
  middleBanners = [],
  heroBlock,
  initialMyProfile,
}: HomePageClientProps) {
  const [liveArticles, setLiveArticles] = useState<PublicArticle[]>(articles);
  const [activeHeroIdx, setActiveHeroIdx] = useState(0);
  const [currentUserProfile, setCurrentUserProfile] = useState<UnifiedProfileDetail | null>(
    initialMyProfile || null
  );

  useEffect(() => {
    setLiveArticles(articles);
  }, [articles]);

  useEffect(() => {
    let isMounted = true;
    async function fetchMyProfile() {
      try {
        const res = await fetch("/api/me/profiles", { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          if (isMounted) {
            const userProfile =
              Array.isArray(json.profiles) && json.profiles.length > 0
                ? json.profiles[0]
                : null;
            if (userProfile) {
              setCurrentUserProfile({
                id: userProfile.id,
                accountId: json.user?.id || userProfile.id,
                entityType: userProfile.entityType,
                esportId: userProfile.esportId,
                slug: userProfile.slug,
                displayName: userProfile.displayName,
                ign: userProfile.ign,
                regionId: userProfile.regionId || "",
                regionName: userProfile.regionName || "Sumatera Barat",
                regionCode: userProfile.regionCode || "SB",
                mainGameName: userProfile.mainGameName || "Esport",
                roleName: userProfile.roleName || "Atlet",
                avatarUrl: userProfile.avatarUrl,
                verificationStatus: userProfile.verificationStatus,
                rarityTier: userProfile.rarityTier || "rookie",
                verifiedBadgeNo: userProfile.verifiedBadgeNo,
                completenessScore: userProfile.completenessScore || 0,
                attributes: userProfile.attributes || {},
                visibility: {},
                isDemo: userProfile.isDemo || false,
                createdAt: userProfile.createdAt || "",
              });
            } else if (!json.user) {
              setCurrentUserProfile(null);
            }
          }
        }
      } catch {
        // Non-blocking
      }
    }

    fetchMyProfile();
    const supabase = createClient();
    const { data: authSub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "USER_UPDATED" || event === "TOKEN_REFRESHED") {
        fetchMyProfile();
      } else if (event === "SIGNED_OUT") {
        setCurrentUserProfile(null);
      }
    });

    return () => {
      isMounted = false;
      authSub.subscription.unsubscribe();
    };
  }, []);

  // Prioritize verified real profiles first
  const sortedProfiles = [...profiles].sort((a, b) => {
    if (a.verificationStatus === "verified" && b.verificationStatus !== "verified") return -1;
    if (a.verificationStatus !== "verified" && b.verificationStatus === "verified") return 1;
    return 0;
  });

  const myHeroCard = currentUserProfile
    ? {
        ...mapProfileToCardVariantItem(currentUserProfile),
        slug: currentUserProfile.slug || "",
        isMyCard: true,
      }
    : null;

  const otherProfiles = sortedProfiles.filter(
    (p) => !currentUserProfile || p.id !== currentUserProfile.id
  );

  const realCards = otherProfiles.map((p) => ({
    ...mapProfileToCardVariantItem(p),
    slug: p.slug || "",
    isMyCard: false,
  }));

  const heroCards = myHeroCard
    ? [myHeroCard, ...realCards.slice(0, 2)]
    : realCards.slice(0, 3);

  const currentHeroCard = heroCards[activeHeroIdx] || heroCards[0] || null;
  const featuredCards = sortedProfiles.map((p) => mapProfileToCardVariantItem(p));

  const headlineArticle = liveArticles.length > 0 ? liveArticles[0] : null;
  const subArticles = liveArticles.length > 1 ? liveArticles.slice(1, 4) : [];

  const entityPillars = [
    { name: "Atlet", href: "/players", icon: Gamepad2, count: stats?.totalPlayers ?? 0 },
    { name: "Pelatih", href: "/coaches", icon: Award, count: stats?.totalCoaches ?? 0 },
    { name: "Tim", href: "/teams", icon: Users, count: stats?.totalTeams ?? 0 },
    { name: "Komunitas", href: "/communities", icon: Flame, count: stats?.totalCommunities ?? 0 },
    { name: "Venue", href: "/venues", icon: Building2, count: stats?.totalVenues ?? 0 },
    { name: "Kampus", href: "/campuses", icon: GraduationCap, count: stats?.totalCampuses ?? 0 },
    { name: "Sekolah", href: "/schools", icon: Building2, count: stats?.totalSchools ?? 0 },
  ];

  const heroHeadline = heroBlock?.title || "Identitas Resmi Esport Sumbar";
  const heroSubtitle = currentUserProfile
    ? `Selamat datang kembali, ${currentUserProfile.displayName}. Kartu ESPORT ID Anda aktif dan siap terhubung dengan 7 entitas ekosistem Sumatera Barat.`
    : (typeof heroBlock?.content?.subtitle === "string" && heroBlock.content.subtitle) ||
      "Satu kartu identitas digital resmi untuk atlet, pelatih, tim, komunitas, venue, kampus, dan sekolah di 19 kota/kabupaten Sumatera Barat.";

  return (
    <div className="min-h-screen bg-[#05051A] text-[#F5F7FF] flex flex-col font-sans selection:bg-[#D91147]/30 selection:text-white">
      <Navbar />

      <main className="flex-1 flex flex-col">
        {/* ==================== 1. EDITORIAL HERO SECTION ==================== */}
        <section className="w-full border-b border-[#242456] bg-[#05051A]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left 7 Columns: Editorial Headline & Primary CTAs */}
            <div className="lg:col-span-7 flex flex-col items-start text-left">
              <span className="text-xs font-mono font-semibold uppercase tracking-widest text-[#FF4D79] mb-3">
                Pusat Data &amp; Ekosistem Esport Sumatera Barat
              </span>

              <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-bold uppercase tracking-tight text-white leading-[1.04] max-w-2xl">
                {heroHeadline}
              </h1>

              <p className="text-sm sm:text-base text-[#C8CEEA] leading-relaxed mt-5 max-w-xl">
                {heroSubtitle}
              </p>

              {/* CTA Row */}
              <div className="flex flex-wrap items-center gap-3 mt-8 w-full sm:w-auto">
                {currentUserProfile ? (
                  <>
                    <Link
                      href={`/${currentUserProfile.entityType}/${currentUserProfile.slug}`}
                      className="min-h-[46px] px-6 py-3 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors flex-1 sm:flex-none"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Lihat Kartu Saya</span>
                    </Link>
                    <Link
                      href="/me/ecosystem"
                      className="min-h-[46px] px-6 py-3 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors flex-1 sm:flex-none"
                    >
                      <Network className="w-4 h-4 text-[#FF4D79]" />
                      <span>Pusat Ekosistem</span>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      href="/register"
                      className="min-h-[46px] px-6 py-3 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors flex-1 sm:flex-none"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Buat Kartu ESPORT ID</span>
                    </Link>
                    <Link
                      href="/explore"
                      className="min-h-[46px] px-6 py-3 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors flex-1 sm:flex-none"
                    >
                      <Compass className="w-4 h-4 text-[#FF4D79]" />
                      <span>Jelajahi Direktori</span>
                    </Link>
                  </>
                )}
              </div>

              {/* Compact Real Platform Stats Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full mt-10 pt-8 border-t border-[#242456]">
                <div>
                  <span className="font-heading text-3xl font-bold text-white block leading-none">
                    {stats?.totalEntities ?? 0}
                  </span>
                  <span className="text-xs text-[#8E97B4] mt-1 block">Profil Terdaftar</span>
                </div>
                <div>
                  <span className="font-heading text-3xl font-bold text-[#D4AF37] block leading-none">
                    {stats?.verifiedCount ?? 0}
                  </span>
                  <span className="text-xs text-[#8E97B4] mt-1 block">Terverifikasi</span>
                </div>
                <div>
                  <span className="font-heading text-3xl font-bold text-white block leading-none">
                    {stats?.totalTeams ?? 0}
                  </span>
                  <span className="text-xs text-[#8E97B4] mt-1 block">Klub &amp; Tim</span>
                </div>
                <div>
                  <span className="font-heading text-3xl font-bold text-white block leading-none">
                    {stats?.activeRegions ?? 0}/19
                  </span>
                  <span className="text-xs text-[#8E97B4] mt-1 block">Wilayah Aktif</span>
                </div>
              </div>
            </div>

            {/* Right 5 Columns: Crisp Matte Card Stage (Real DB Profiles Only) */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="w-full max-w-[360px] rounded-2xl bg-[#0C0C26] border border-[#242456] p-5 flex flex-col items-center">
                {currentHeroCard ? (
                  <>
                    <div className="w-full flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#242456]">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[#8E97B4]">
                          Kartu Terdaftar
                        </span>
                        {currentHeroCard.isMyCard && (
                          <span className="px-2 py-0.5 rounded bg-[#14143A] border border-[#D91147]/50 text-xs font-semibold text-[#FF4D79]">
                            Kartu Anda
                          </span>
                        )}
                      </div>
                      {heroCards.length > 1 && (
                        <div className="flex items-center gap-1">
                          {heroCards.map((card, idx) => (
                            <button
                              key={card.id || idx}
                              type="button"
                              onClick={() => setActiveHeroIdx(idx)}
                              aria-label={card.isMyCard ? "Kartu saya" : `Profil ${idx + 1}`}
                              className={`min-w-[32px] h-8 px-2 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer ${
                                activeHeroIdx === idx
                                  ? "bg-[#D91147] text-white"
                                  : "bg-[#14143A] text-[#8E97B4] hover:text-white"
                              }`}
                            >
                              {card.isMyCard ? "Saya" : idx + 1}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="w-full flex justify-center py-1">
                      <EsportCard
                        type={currentHeroCard.type as any}
                        rarity={currentHeroCard.rarity as any}
                        verification={currentHeroCard.verification}
                        data={currentHeroCard.data}
                        size="md"
                        interactive={true}
                      />
                    </div>

                    <div className="w-full mt-4 pt-3 border-t border-[#242456] flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#D4AF37] truncate">
                        {currentHeroCard.data.esportId}
                      </span>
                      <Link
                        href={`/${currentHeroCard.type || "player"}/${currentHeroCard.slug}`}
                        className="font-semibold text-[#FF4D79] hover:text-white inline-flex items-center gap-1 transition-colors shrink-0"
                      >
                        <span>Buka Profil</span>
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </>
                ) : (
                  <div className="py-12 px-4 text-center flex flex-col items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-[#14143A] border border-[#242456] flex items-center justify-center text-[#D4AF37]">
                      <ShieldCheck className="w-7 h-7" />
                    </div>
                    <h2 className="font-heading text-2xl font-bold uppercase text-white">
                      Jadilah Kartu Pertama
                    </h2>
                    <p className="text-xs text-[#8E97B4] leading-relaxed max-w-xs">
                      Panggung ini hanya menampilkan profil nyata dari pangkalan data ESPORT SUMBAR.
                      Terbitkan kartu identitas digital Anda sekarang.
                    </p>
                    <Link
                      href="/register"
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
                    >
                      <span>Daftar &amp; Terbitkan Kartu</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Top CMS Banner */}
        {topBanners && topBanners.length > 0 && (
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6">
            <AccessibleBannerSlider
              banners={topBanners}
              autoPlayIntervalMs={6000}
              ariaLabel="Banner Pengumuman Teratas"
            />
          </div>
        )}

        {/* ==================== 2. 7-ENTITY ECOSYSTEM GRID ==================== */}
        <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="rounded-2xl bg-[#0C0C26] border border-[#242456] p-6 sm:p-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 mb-6 border-b border-[#242456]">
              <div>
                <span className="text-xs font-mono font-semibold uppercase tracking-widest text-[#FF4D79] block mb-1">
                  Interkoneksi Dua Arah
                </span>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white">
                  Ekosistem 7 Entitas Terhubung
                </h2>
                <p className="text-sm text-[#8E97B4] mt-1 max-w-2xl">
                  Tim menaungi roster atlet, pelatih membina skuad, komunitas, kampus, sekolah, dan
                  venue saling tervalidasi melalui satu kartu ESPORT ID.
                </p>
              </div>
              <Link
                href="/explore"
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-xs font-semibold text-white inline-flex items-center gap-2 transition-colors self-start md:self-auto"
              >
                <span>Buka Direktori Jelajah</span>
                <ArrowRight className="w-4 h-4 text-[#FF4D79]" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {entityPillars.map((p) => {
                const Icon = p.icon;
                return (
                  <Link
                    key={p.name}
                    href={p.href}
                    className="p-4 rounded-xl bg-[#14143A] border border-[#242456] hover:border-[#D91147]/70 hover:bg-[#1D1D4A] transition-colors flex flex-col items-center text-center group"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#0C0C26] border border-[#242456] flex items-center justify-center mb-3 text-[#FF4D79]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-heading text-sm font-bold uppercase text-white tracking-wide">
                      {p.name}
                    </span>
                    <span className="text-xs font-mono text-[#8E97B4] mt-1">
                      {p.count} Profil
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* ==================== 3. ROSTER & PROFIL TERVERIFIKASI ==================== */}
        <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-mono font-semibold uppercase tracking-widest text-[#D4AF37] block mb-1">
                Katalog Publik
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white">
                Roster &amp; Entitas Terdaftar
              </h2>
            </div>

            <Link
              href="/explore"
              className="text-xs font-semibold text-[#FF4D79] hover:text-white inline-flex items-center gap-1 transition-colors"
            >
              <span>Lihat Seluruh Direktori</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {featuredCards.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 justify-items-center">
              {featuredCards.slice(0, 4).map((card, idx) => (
                <div
                  key={card.id || idx}
                  className="w-full max-w-[260px] flex flex-col items-center gap-2.5"
                >
                  <EsportCard
                    type={card.type as any}
                    rarity={card.rarity as any}
                    verification={card.verification}
                    data={card.data}
                    size="sm"
                    interactive={true}
                  />
                  <Link
                    href={`/${card.type || "player"}/${
                      card.slug || card.data.slug || "profile"
                    }`}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#0C0C26] border border-[#242456] hover:border-[#D91147]/60 hover:bg-[#14143A] text-xs font-semibold text-[#C8CEEA] hover:text-white flex items-center justify-between transition-colors"
                  >
                    <span className="truncate">{card.data.ign || card.data.displayName}</span>
                    <span className="text-[#FF4D79] inline-flex items-center gap-0.5 shrink-0 ml-2">
                      Profil
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 sm:p-10 rounded-2xl bg-[#0C0C26] border border-dashed border-[#242456] text-center flex flex-col items-center gap-3 max-w-xl mx-auto">
              <ShieldCheck className="w-8 h-8 text-[#D4AF37]" />
              <h3 className="font-heading text-xl font-bold uppercase text-white">
                Belum Ada Profil Terdaftar
              </h3>
              <p className="text-xs sm:text-sm text-[#8E97B4] max-w-md leading-relaxed">
                Direktori ini hanya menampilkan data profil asli dari database Sumatera Barat.
                Daftarkan kartu Anda dan ajukan verifikasi resmi sekarang.
              </p>
              <Link
                href="/register"
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 mt-2"
              >
                <span>Daftarkan Profil Sekarang</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </section>

        {/* Middle CMS Banner */}
        {middleBanners && middleBanners.length > 0 && (
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <AccessibleBannerSlider
              banners={middleBanners}
              autoPlayIntervalMs={7000}
              ariaLabel="Banner Sorotan Komunitas"
            />
          </div>
        )}

        {/* ==================== 4. EDITORIAL NEWSROOM ==================== */}
        {headlineArticle && (
          <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <span className="text-xs font-mono font-semibold uppercase tracking-widest text-[#FF4D79] block mb-1">
                  Warta Resmi
                </span>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white">
                  Berita &amp; Agenda Esport
                </h2>
              </div>
              <Link
                href="/news"
                className="text-xs font-semibold text-[#FF4D79] hover:text-white inline-flex items-center gap-1 transition-colors"
              >
                <span>Semua Berita</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <Link
                href={`/news/${headlineArticle.slug}`}
                className="lg:col-span-7 group rounded-2xl bg-[#0C0C26] border border-[#242456] hover:border-[#D91147]/60 overflow-hidden flex flex-col transition-colors"
              >
                <div className="relative w-full aspect-[16/9] bg-[#14143A] overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={headlineArticle.coverImageUrl || "/images/news-placeholder.jpg"}
                    alt={headlineArticle.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#05051A]/90 border border-[#242456] text-xs font-mono font-semibold text-[#FF4D79] uppercase">
                    {headlineArticle.category}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <h3 className="font-heading text-xl sm:text-2xl font-bold text-white group-hover:text-[#FF4D79] transition-colors line-clamp-2">
                    {headlineArticle.title}
                  </h3>
                  <span className="text-xs font-mono text-[#8E97B4]">
                    {formatDateID(headlineArticle.publishedAt)}
                  </span>
                </div>
              </Link>

              <div className="lg:col-span-5 flex flex-col gap-3">
                {subArticles.map((article) => (
                  <Link
                    key={article.id}
                    href={`/news/${article.slug}`}
                    className="group p-3.5 rounded-2xl bg-[#0C0C26] border border-[#242456] hover:border-[#D91147]/60 flex gap-3.5 items-center transition-colors"
                  >
                    <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#14143A] border border-[#242456] shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={article.coverImageUrl || "/images/news-placeholder.jpg"}
                        alt={article.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-xs font-mono font-semibold text-[#FF4D79] uppercase block">
                        {article.category}
                      </span>
                      <h4 className="font-heading text-base font-bold text-white group-hover:text-[#FF4D79] transition-colors line-clamp-2 mt-0.5">
                        {article.title}
                      </h4>
                      <span className="text-xs font-mono text-[#8E97B4] block mt-1">
                        {formatDateID(article.publishedAt)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ==================== 5. 19 WILAYAH SUMATERA BARAT ==================== */}
        <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-end justify-between gap-4 mb-5">
            <div>
              <span className="text-xs font-mono font-semibold uppercase tracking-widest text-[#8E97B4] block mb-1">
                Cakupan Provinsi
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white">
                19 Kota &amp; Kabupaten Sumatera Barat
              </h2>
            </div>
            <Link
              href="/regions"
              className="text-xs font-semibold text-[#FF4D79] hover:text-white inline-flex items-center gap-1 transition-colors"
            >
              <span>Lihat Peta Wilayah</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {REGIONS_DETAIL.map((reg) => (
              <Link
                key={reg.code}
                href={`/regions/${reg.slug}`}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0C0C26] border border-[#242456] hover:border-[#D91147]/60 hover:bg-[#14143A] text-xs font-medium text-[#C8CEEA] hover:text-white inline-flex items-center gap-1.5 transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                <span>{reg.name}</span>
                <span className="font-mono text-[#8E97B4]">({reg.code})</span>
              </Link>
            ))}
          </div>
        </section>

        {/* ==================== 6. CLOSING CTA ==================== */}
        <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 pb-16">
          <div className="rounded-2xl bg-[#0C0C26] border border-[#242456] p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white">
                Siap Bergabung ke Ekosistem Resmi Sumatera Barat?
              </h2>
              <p className="text-sm text-[#8E97B4] mt-1">
                Satu akun untuk kartu pribadi dan pengelolaan organisasi tim, komunitas, atau venue.
              </p>
            </div>
            <Link
              href={currentUserProfile ? "/me/ecosystem" : "/register"}
              className="min-h-[46px] px-6 py-3 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors shrink-0"
            >
              <span>{currentUserProfile ? "Kelola Ekosistem" : "Daftar Sekarang"}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
