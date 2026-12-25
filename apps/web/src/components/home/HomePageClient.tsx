"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Trophy, ShieldCheck, CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EsportCard } from "@/components/card/EsportCard";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import { EditorialBackdrop } from "@/components/ui/EditorialBackdrop";
import { SponsorLogoStrip } from "@/components/ads/SponsorLogoStrip";
import { AdBannerSlot } from "@/components/ads/AdBannerSlot";
import { SectionErrorBoundary } from "@/components/resilience/SectionErrorBoundary";
import { SumbarInteractiveMap } from "@/components/regions/SumbarInteractiveMap";
import {
  YouTubeCinemaPlayer,
  InstagramEditorialPreviewCard,
  getNewsMediaBadgeLabel,
} from "@/components/news/SocialNewsEmbed";
import { useActiveGames, type GameInfo } from "@/hooks/useActiveGames";
import { createClient } from "@/lib/supabase/client";
import {
  TOURNAMENT_TIER_CONFIG,
  getSpecialCardMeta,
  sanitizeNewsMediaUrl,
} from "@esport-sumbar/domain";
import type { PlatformStats, RegionMapStat } from "@/lib/services/stats";
import type { PublicArticle } from "@/lib/services/news";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import type { Banner, ContentBlock } from "@esport-sumbar/contracts";
import type { AdBannerItem, SponsorLogoItem } from "@/lib/services/ads";
import type { TournamentSummary } from "@/lib/services/tournaments";
import type { LeaderboardEntry } from "@/lib/services/ratings";

export interface HomeAuthViewer {
  isAuthenticated: boolean;
  email: string | null;
  primaryProfile: UnifiedProfileDetail | null;
  managedProfilesCount: number;
  hasOrganizerProfile: boolean;
  hasTeamProfile: boolean;
  ownedEntityTypes?: string[];
}

interface HomePageClientProps {
  stats: PlatformStats;
  mapStats?: Record<string, RegionMapStat>;
  articles: PublicArticle[];
  profiles: UnifiedProfileDetail[];
  sponsors?: SponsorLogoItem[];
  premiumAds?: AdBannerItem[];
  standardAds?: AdBannerItem[];
  topBanners?: Banner[];
  middleBanners?: Banner[];
  heroBlock?: ContentBlock | null;
  authViewer?: HomeAuthViewer;
  initialMyProfile?: UnifiedProfileDetail | null;
  tournaments?: TournamentSummary[];
  topRatedPlayers?: LeaderboardEntry[];
  games?: GameInfo[];
}

interface JourneyStepSpec {
  num: string;
  shortLabel: string;
  title: string;
  headline: string;
  description: string;
  tags: string[];
  ctaLabel: string;
  ctaHref: string;
  isCompleted?: boolean;
}

const GUEST_JOURNEY_STEPS: JourneyStepSpec[] = [
  {
    num: "01",
    shortLabel: "Daftar",
    title: "Daftar & Pilih Peran",
    headline: "Satu akun untuk individu dan organisasi",
    description:
      "Pilih peran dari 8 entitas dan terbitkan kartu Marawa Monolith secara langsung.",
    tags: ["Gratis & Instan", "8 Entitas Resmi", "19 Kab/Kota"],
    ctaLabel: "Panduan Pendaftaran",
    ctaHref: "/how-it-works",
  },
  {
    num: "02",
    shortLabel: "Verifikasi",
    title: "Verifikasi & Lencana Emas",
    headline: "Aktifkan ESPORT ID dan Lencana Emas",
    description:
      "Validasi identitas satu pintu untuk membuka kode QR publik serta tier Elite.",
    tags: ["Kode QR Publik", "Data Privat", "Akses Tier Elite"],
    ctaLabel: "Standar Verifikasi",
    ctaHref: "/verification-standard",
  },
  {
    num: "03",
    shortLabel: "Ekosistem",
    title: "Hubungkan Ekosistem",
    headline: "Terhubung dua arah lintas 8 entitas",
    description:
      "Gabung roster Tim, Pelatih, Komunitas, Kampus, atau Sekolah yang tercatat di kartu.",
    tags: ["Validasi 2 Arah", "Roster Otomatis", "Emblem Kartu"],
    ctaLabel: "Jelajahi 8 Entitas",
    ctaHref: "/explore",
  },
  {
    num: "04",
    shortLabel: "Rating",
    title: "Turnamen & Rating OVR",
    headline: "Naikkan peringkat lewat turnamen resmi",
    description:
      "Hasil turnamen Event Organizer langsung menghitung rating OVR 4 pilar secara seimbang.",
    tags: ["Rumus ESBR V2", "4 Pilar OVR", "Klasemen Live"],
    ctaLabel: "Lihat Turnamen Aktif",
    ctaHref: "/tournaments",
  },
];

interface RoleExplorerSpec {
  id: string;
  label: string;
  summary: string;
  highlights: string[];
  directoryHref: string;
  directoryLabel: string;
  registerHref: string;
  registerLabel: string;
}

const ROLE_SPECS: RoleExplorerSpec[] = [
  {
    id: "player",
    label: "Atlet",
    summary:
      "Kartu resmi Marawa 5:7 dengan statistik 4 pilar dan peringkat OVR live.",
    highlights: ["Kartu Marawa 5:7", "Rating OVR Live", "Roster Terhubung"],
    directoryHref: "/players",
    directoryLabel: "Direktori Atlet",
    registerHref: "/onboarding?type=player",
    registerLabel: "Daftar Sebagai Atlet",
  },
  {
    id: "team",
    label: "Tim",
    summary:
      "Kelola skuad, rekrut roster dua arah, dan daftar turnamen dalam satu klik.",
    highlights: ["Team OVR Otomatis", "Co-Manager Aktif", "Daftar Event Cepat"],
    directoryHref: "/teams",
    directoryLabel: "Direktori Tim",
    registerHref: "/onboarding?mode=org&type=team",
    registerLabel: "Daftarkan Tim Anda",
  },
  {
    id: "coach",
    label: "Pelatih",
    summary:
      "Rekam jejak kepelatihan berbasis data kemenangan tim dan progres OVR atlet.",
    highlights: ["6 Indikator Pelatih", "Terhubung ke Tim", "Klasemen Resmi"],
    directoryHref: "/coaches",
    directoryLabel: "Direktori Pelatih",
    registerHref: "/onboarding?type=coach",
    registerLabel: "Daftar Sebagai Pelatih",
  },
  {
    id: "organizer",
    label: "Event Organizer",
    summary:
      "Kelola turnamen Tier 1-4, validasi peserta resmi, dan kirim skor ESBR.",
    highlights: ["Turnamen Tier 1-4", "Validasi ESPORT ID", "Workspace EO"],
    directoryHref: "/explore?tab=organizer",
    directoryLabel: "Direktori Event Organizer",
    registerHref: "/onboarding?mode=org&type=organizer",
    registerLabel: "Daftar Jadi EO",
  },
  {
    id: "community",
    label: "Komunitas",
    summary:
      "Wadah resmi gamer daerah di 19 wilayah untuk menampung atlet dan tim.",
    highlights: ["Katalog Anggota", "Co-Manager Pengurus", "Agenda Daerah"],
    directoryHref: "/communities",
    directoryLabel: "Direktori Komunitas",
    registerHref: "/onboarding?mode=org&type=community",
    registerLabel: "Daftarkan Komunitas",
  },
  {
    id: "venue",
    label: "Venue",
    summary:
      "Profil arena bermain, kapasitas perangkat, dan kemitraan turnamen offline daerah.",
    highlights: ["Info Fasilitas Arena", "Mitra Event Offline", "Katalog 19 Wilayah"],
    directoryHref: "/venues",
    directoryLabel: "Direktori Venue",
    registerHref: "/onboarding?mode=org&type=venue",
    registerLabel: "Daftarkan Venue",
  },
  {
    id: "campus",
    label: "Kampus",
    summary:
      "Resmikan UKM esport kampus untuk afiliasi atlet mahasiswa dan liga antarkampus.",
    highlights: ["Afiliasi Mahasiswa", "Estafet Pengurus", "Sirkuit Kampus"],
    directoryHref: "/campuses",
    directoryLabel: "Direktori Kampus",
    registerHref: "/onboarding?mode=org&type=campus",
    registerLabel: "Daftarkan UKM Kampus",
  },
  {
    id: "school",
    label: "Sekolah",
    summary:
      "Pembinaan ekskul esport pelajar dengan pembina terdaftar dan privasi data ketat.",
    highlights: ["Privasi Data Pelajar", "Pembina Terdaftar", "Jalur Kompetisi"],
    directoryHref: "/schools",
    directoryLabel: "Direktori Sekolah",
    registerHref: "/onboarding?mode=org&type=school",
    registerLabel: "Daftarkan Ekskul Sekolah",
  },
];

// Preview cards ONLY used on the Hero display stage if database has fewer than 2 profiles
const HERO_TIER_PREVIEWS = [
  {
    id: "preview-elite",
    type: "player" as const,
    rarity: "elite" as const,
    verification: "verified" as const,
    data: {
      esportId: "ESB-PDG-PL-00008",
      displayName: "Contoh Tier Elite",
      ign: "ELITE 24K",
      role: "MID",
      game: "Mobile Legends: Bang Bang",
      region: { name: "Kota Padang", code: "PDG" },
      rating: {
        ovr: 85,
        esbrPoints: 1740,
        matchesPlayed: 18,
        wins: 14,
        losses: 4,
        subStats: { MEC: 87, PRF: 85, MAC: 84, MNT: 82 },
      },
    },
  },
  {
    id: "preview-legend",
    type: "player" as const,
    rarity: "legend" as const,
    verification: "verified" as const,
    data: {
      esportId: "ESB-SB-PL-00001",
      displayName: "Contoh Tier Legend",
      ign: "LEGEND OVR",
      role: "GOLD",
      game: "Mobile Legends: Bang Bang",
      region: { name: "Sumatera Barat", code: "SUMBAR" },
      rating: {
        ovr: 94,
        esbrPoints: 2080,
        matchesPlayed: 33,
        wins: 28,
        losses: 5,
        subStats: { MEC: 96, PRF: 94, MAC: 92, MNT: 91 },
      },
    },
  },
];

export function HomePageClient({
  stats,
  mapStats,
  articles,
  profiles,
  sponsors = [],
  premiumAds = [],
  standardAds = [],
  heroBlock,
  authViewer,
  initialMyProfile,
  tournaments = [],
  topRatedPlayers = [],
  games,
}: HomePageClientProps) {
  const { games: activeGames } = useActiveGames(games);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [activeRoleId, setActiveRoleId] = useState<string>("player");
  const [selectedGame, setSelectedGame] = useState<string>("all");

  const activeProfile = authViewer?.primaryProfile ?? initialMyProfile ?? null;
  const serverAuthenticated = Boolean(authViewer?.isAuthenticated || activeProfile);

  const [clientIsAuthenticated, setClientIsAuthenticated] = useState<boolean>(serverAuthenticated);
  const [clientAuthEmail, setClientAuthEmail] = useState<string | null>(
    authViewer?.email ?? null
  );

  // Client-side session verification so soft navigations from /login or /onboarding never flash /register
  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | null = null;

    try {
      const supabase = createClient();

      const verifySession = async () => {
        try {
          if (typeof supabase.auth?.getSession === "function") {
            const { data } = await supabase.auth.getSession();
            if (!active) return;
            const user = data?.session?.user ?? null;
            if (user) {
              setClientIsAuthenticated(true);
              setClientAuthEmail(user.email || null);
            } else if (!activeProfile) {
              setClientIsAuthenticated(false);
              setClientAuthEmail(null);
            }
          } else if (typeof supabase.auth?.getUser === "function") {
            const { data } = await supabase.auth.getUser();
            if (!active) return;
            const user = data?.user ?? null;
            if (user) {
              setClientIsAuthenticated(true);
              setClientAuthEmail(user.email || null);
            }
          }
        } catch {
          // Keep SSR auth state gracefully
        }
      };

      verifySession();

      if (typeof supabase.auth?.onAuthStateChange === "function") {
        const sub = supabase.auth.onAuthStateChange((_event, session) => {
          if (!active) return;
          if (session?.user) {
            setClientIsAuthenticated(true);
            setClientAuthEmail(session.user.email || null);
          } else {
            setClientIsAuthenticated(false);
            setClientAuthEmail(null);
          }
        });
        unsubscribe = () => sub?.data?.subscription?.unsubscribe?.();
      }
    } catch {
      // Ignore client init errors gracefully
    }

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [activeProfile]);

  const isAuthenticated = clientIsAuthenticated || Boolean(activeProfile);
  const isRegisteredMember = Boolean(activeProfile);
  const isProfilelessAuthenticated = isAuthenticated && !activeProfile;
  const viewerEmail = clientAuthEmail ?? authViewer?.email ?? null;
  const hasOrganizerProfile = Boolean(
    authViewer?.hasOrganizerProfile || activeProfile?.entityType === "organizer"
  );
  const hasTeamProfile = Boolean(
    authViewer?.hasTeamProfile || activeProfile?.entityType === "team"
  );
  const ownedEntityTypes = useMemo(() => {
    const base = authViewer?.ownedEntityTypes ? [...authViewer.ownedEntityTypes] : [];
    if (activeProfile && !base.includes(activeProfile.entityType)) {
      base.push(activeProfile.entityType);
    }
    return base;
  }, [authViewer?.ownedEntityTypes, activeProfile]);

  const hasPersonalProfile =
    ownedEntityTypes.includes("player") || ownedEntityTypes.includes("coach");

  const activeProfileSpecialMeta = activeProfile
    ? getSpecialCardMeta(activeProfile.specialCardType)
    : null;

  const activeProfileVerified = activeProfile?.verificationStatus === "verified";
  const activeProfilePendingReview =
    activeProfile?.verificationStatus === "submitted" ||
    activeProfile?.verificationStatus === "under_review";
  const activeProfileNeedsRevision =
    activeProfile?.verificationStatus === "revision_requested";
  const activeProfileQuery = activeProfile?.id
    ? `?profile=${encodeURIComponent(activeProfile.id)}`
    : "";

  // Dynamic 4-Step Journey tailored to Auth State (4 distinct routes, zero duplicate CTAs)
  const journeySteps = useMemo<JourneyStepSpec[]>(() => {
    if (isRegisteredMember && activeProfile) {
      const isVerified = activeProfileVerified;
      const isPending = activeProfilePendingReview;
      const isRevision = activeProfileNeedsRevision;
      return [
        {
          num: "01",
          shortLabel: "Daftar",
          title: "Akun & Kartu Aktif",
          headline: `Kartu ${activeProfile.esportId} sudah aktif`,
          description:
            "Perbarui foto kartu, bio, atau kelola profil organisasi dari satu akun.",
          tags: [activeProfile.regionName, "Multi Profil", "Kode QR Publik"],
          ctaLabel: "Kelola Kartu",
          ctaHref: "/me/card",
          isCompleted: true,
        },
        {
          num: "02",
          shortLabel: "Verifikasi",
          title: isVerified
            ? "Verifikasi Emas Aktif"
            : isPending
            ? "Menunggu Verifikasi"
            : isRevision
            ? "Perlu Revisi Berkas"
            : "Ajukan Verifikasi Emas",
          headline: isVerified
            ? "Lencana Emas resmi telah aktif"
            : isPending
            ? "Berkas verifikasi sedang ditinjau kurator"
            : isRevision
            ? "Perbaiki berkas verifikasi profil Anda"
            : "Buka Lencana Emas dan Tier Elite",
          description: isVerified
            ? "Kartu Anda siap mengikuti turnamen ber-rating dengan segel keaslian QR publik."
            : isPending
            ? "Berkas Anda masuk antrean kurasi satu pintu dan akan segera diperbarui."
            : isRevision
            ? "Buka halaman verifikasi untuk melihat catatan kurator dan memperbarui berkas."
            : "Unggah bukti identitas dan akun in-game untuk membuka tier Elite dan Legend.",
          tags: ["Data Privat", "Turnamen Tier 1-4", "Segel QR Resmi"],
          ctaLabel: isVerified
            ? "Cek Keaslian QR"
            : isPending
            ? "Status: Menunggu Verifikasi"
            : isRevision
            ? "Perbaiki Berkas"
            : "Ajukan Verifikasi Emas",
          ctaHref: isVerified ? "/verify" : `/me/verification${activeProfileQuery}`,
          isCompleted: isVerified,
        },
        {
          num: "03",
          shortLabel: "Ekosistem",
          title: "Hubungkan Ekosistem",
          headline: "Perluas koneksi lintas 8 entitas",
          description:
            "Kelola roster Tim, Pelatih, Komunitas, Kampus, dan Sekolah secara dua arah.",
          tags: ["Validasi 2 Arah", "Sinkronisasi OVR", "Undangan Roster"],
          ctaLabel: "Buka Hub Ekosistem",
          ctaHref: `/me/ecosystem${activeProfileQuery}`,
        },
        {
          num: "04",
          shortLabel: "Rating",
          title: "Turnamen & Rating OVR",
          headline: "Bertanding resmi untuk menaikkan OVR",
          description:
            "Hasil laga Event Organizer langsung menghitung ulang OVR 4 pilar secara otomatis.",
          tags: ["Rumus ESBR V2", "4 Pilar OVR", "Klasemen Live"],
          ctaLabel: "Pantau Peringkat ESBR",
          ctaHref: "/leaderboard",
        },
      ];
    }

    if (isProfilelessAuthenticated) {
      return [
        {
          ...GUEST_JOURNEY_STEPS[0],
          title: "Lengkapi Kartu ESPORT ID",
          headline: "Akun aktif, terbitkan kartu sekarang",
          description:
            "Pelajari alur 8 entitas dan privasi data sebelum menerbitkan kartu Marawa Anda.",
          ctaLabel: "Panduan Pendaftaran",
          ctaHref: "/how-it-works",
        },
        ...GUEST_JOURNEY_STEPS.slice(1),
      ];
    }

    return GUEST_JOURNEY_STEPS;
  }, [
    isRegisteredMember,
    isProfilelessAuthenticated,
    activeProfile,
    activeProfileVerified,
    activeProfilePendingReview,
    activeProfileNeedsRevision,
    activeProfileQuery,
  ]);

  const completedStepsCount = useMemo(
    () => journeySteps.filter((step) => step.isCompleted).length,
    [journeySteps]
  );

  const mappedCards = useMemo(
    () => profiles.map((p) => ({ profile: p, card: mapProfileToCardVariantItem(p) })),
    [profiles]
  );

  const filteredCards = useMemo(() => {
    if (selectedGame === "all") return mappedCards;
    const selLower = selectedGame.toLowerCase();
    const matchedGame = activeGames.find(
      (g) =>
        g.name.toLowerCase() === selLower ||
        g.id.toLowerCase() === selLower ||
        g.slug.toLowerCase() === selLower ||
        g.shortName.toLowerCase() === selLower
    );
    return mappedCards.filter((item) => {
      if (matchedGame && item.profile.mainGameId === matchedGame.id) return true;
      const cardGameLower = item.card.data.game.toLowerCase();
      const cardShortLower = (item.card.data.gameShort || "").toLowerCase();
      if (matchedGame) {
        return (
          cardGameLower === matchedGame.name.toLowerCase() ||
          cardGameLower.includes(matchedGame.name.toLowerCase()) ||
          cardShortLower === matchedGame.shortName.toLowerCase()
        );
      }
      return cardGameLower.includes(selLower);
    });
  }, [mappedCards, selectedGame, activeGames]);

  // 2-Card Hero Monolith Stage: prioritize real DB profiles, gracefully complement with tier preview
  const heroCards = useMemo(() => {
    const real = mappedCards.slice(0, 2).map((m) => ({
      id: m.profile.id,
      type: m.card.type,
      rarity: m.card.rarity,
      verification: m.card.verification,
      data: m.card.data,
    }));

    if (real.length >= 2) return [real[0], real[1]];
    if (real.length === 1) return [real[0], HERO_TIER_PREVIEWS[0]];
    return HERO_TIER_PREVIEWS;
  }, [mappedCards]);

  const activeStep = journeySteps[activeStepIdx] ?? journeySteps[0];
  const activeRole = ROLE_SPECS.find((r) => r.id === activeRoleId) ?? ROLE_SPECS[0];

  // Auth-aware Role CTA inside Band 2B (8-Role Explorer, never duplicates /me/card)
  const resolvedRoleAction = useMemo(() => {
    if (!isAuthenticated) {
      return {
        primaryHref: activeRole.registerHref,
        primaryLabel: activeRole.registerLabel,
        showSecondaryDirectory: true,
      };
    }

    if (activeRole.id === "player" || activeRole.id === "coach") {
      if (activeProfile && activeProfile.entityType === activeRole.id) {
        return {
          primaryHref: `/${activeProfile.entityType}/${activeProfile.slug}`,
          primaryLabel: `Lihat Profil ${activeRole.label} Saya`,
          showSecondaryDirectory: true,
        };
      }
      if (hasPersonalProfile) {
        return {
          primaryHref: activeRole.directoryHref,
          primaryLabel: `Buka ${activeRole.directoryLabel}`,
          showSecondaryDirectory: false,
        };
      }
      return {
        primaryHref: `/onboarding?type=${activeRole.id}`,
        primaryLabel: `Buat Profil ${activeRole.label}`,
        showSecondaryDirectory: true,
      };
    }

    if (activeRole.id === "organizer") {
      if (hasOrganizerProfile) {
        return {
          primaryHref: "/me/organizer",
          primaryLabel: "Buka Workspace EO",
          showSecondaryDirectory: true,
        };
      }
      return {
        primaryHref: "/onboarding?mode=org&type=organizer",
        primaryLabel: "Tambah Profil Event Organizer",
        showSecondaryDirectory: true,
      };
    }

    const alreadyOwnsRole =
      (activeRole.id === "team" && hasTeamProfile) ||
      ownedEntityTypes.includes(activeRole.id);

    if (alreadyOwnsRole) {
      if (activeProfile && activeProfile.entityType === activeRole.id) {
        return {
          primaryHref: `/${activeProfile.entityType}/${activeProfile.slug}`,
          primaryLabel: `Lihat Profil ${activeRole.label} Saya`,
          showSecondaryDirectory: true,
        };
      }
      return {
        primaryHref: activeRole.directoryHref,
        primaryLabel: `Buka ${activeRole.directoryLabel}`,
        showSecondaryDirectory: false,
      };
    }

    return {
      primaryHref: activeRole.registerHref,
      primaryLabel: `Tambah Profil ${activeRole.label}`,
      showSecondaryDirectory: true,
    };
  }, [
    isAuthenticated,
    activeRole,
    activeProfile,
    hasPersonalProfile,
    hasOrganizerProfile,
    hasTeamProfile,
    ownedEntityTypes,
  ]);

  const heroSubtitle =
    heroBlock?.content?.subtitle ||
    "Identitas resmi, turnamen, dan rating esport 19 wilayah Sumatera Barat.";

  const leadArticle = articles[0] ?? null;
  const secondaryArticles = articles.slice(1, 5);

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans overflow-x-clip">
      <Navbar />

      <main className="flex-1 pb-0">
        {/* ================================================================ */}
        {/* BAND 1: ARENA OBSIDIAN HERO (#0B0C10)                            */}
        {/* Auth-aware member status bar + architectural buttons + metrics   */}
        {/* ================================================================ */}
        <section className="relative bg-[#0B0C10] pt-5 pb-8 sm:pt-12 sm:pb-16 lg:pt-14 lg:pb-20 overflow-hidden">
          <EditorialBackdrop variant="arena" opacityClass="opacity-[0.21]" />
          {/* Restrained warm studio rim light strictly behind card stage */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none z-0"
            style={{
              background:
                "radial-gradient(ellipse 52% 58% at 76% 46%, rgba(216,169,58,0.12), rgba(217,17,71,0.06) 45%, transparent 74%)",
            }}
          />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
              {/* LEFT 6 COLS: Bold Editorial Headline + Auth-Aware Actions + Divided Metric Strip */}
              <div className="lg:col-span-6 flex flex-col gap-4 sm:gap-5">
                {/* Case 1: Logged-In WITH Profile Status Bar */}
                {isRegisteredMember && activeProfile && (
                  <div className="border-l-2 border-[#D8A93A] pl-3 py-0.5 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-[#D8A93A] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                      <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="font-bold uppercase tracking-wider">
                        {`Selamat datang kembali, ${activeProfile.displayName}`}
                      </span>
                      {activeProfileVerified && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1B1509]/95 border border-[#F6D776]/85 text-[10px] font-mono font-extrabold uppercase tracking-wider text-[#F6D776] shadow-[0_0_8px_rgba(246,215,118,0.25)]">
                          <ShieldCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>Terverifikasi Emas</span>
                        </span>
                      )}
                      {activeProfileSpecialMeta && (
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase border"
                          style={{
                            color: activeProfileSpecialMeta.primaryAccent,
                            borderColor: `${activeProfileSpecialMeta.primaryAccent}55`,
                            backgroundColor: `${activeProfileSpecialMeta.primaryAccent}14`,
                          }}
                        >
                          {activeProfileSpecialMeta.shortLabel}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-[#C4C8D4] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                      {`${activeProfile.esportId} · ${
                        activeProfileVerified
                          ? "Terverifikasi Resmi"
                          : activeProfilePendingReview
                          ? "Status: Menunggu Verifikasi"
                          : activeProfileNeedsRevision
                          ? "Perlu Revisi Verifikasi"
                          : "Belum Verifikasi"
                      }`}
                    </p>
                  </div>
                )}

                {/* Case 2: Logged-In WITHOUT Profile Yet Status Bar */}
                {isProfilelessAuthenticated && (
                  <div className="border-l-2 border-[#D91147] pl-3 py-0.5 flex flex-col gap-0.5">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#FF4D79] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                      Akun Aktif
                    </span>
                    <p className="text-xs sm:text-sm text-[#F7F6F2] leading-snug drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                      {`Lengkapi profil${
                        viewerEmail ? ` (${viewerEmail})` : ""
                      } untuk menerbitkan ESPORT ID Anda.`}
                    </p>
                  </div>
                )}

                <h1 className="font-heading text-[34px] sm:text-[54px] lg:text-[66px] font-black uppercase tracking-tight leading-[0.95] text-[#F7F6F2] drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                  IDENTITAS &amp; RATING RESMI{" "}
                  <span className="text-[#D8A93A]">ESPORT SUMBAR</span>
                </h1>

                <p className="text-sm sm:text-base text-[#C4C8D4] leading-relaxed max-w-lg drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                  {heroSubtitle}
                </p>

                {/* Primary & Secondary Architectural Actions (Exactly 2 Distinct CTAs) */}
                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-0.5">
                  {isRegisteredMember && activeProfile ? (
                    <>
                      <Link
                        href={`/${activeProfile.entityType}/${activeProfile.slug}`}
                        className="btn-v5-primary text-xs sm:text-sm"
                      >
                        <span>Lihat Profil Publik</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                      {activeProfileVerified ? (
                        <Link
                          href={`/me/ecosystem${activeProfileQuery}`}
                          className="btn-v5-outline-dark text-xs sm:text-sm"
                        >
                          <span>Kelola Ekosistem</span>
                        </Link>
                      ) : activeProfilePendingReview ? (
                        <Link
                          href={`/me/verification${activeProfileQuery}`}
                          className="btn-v5-outline-dark text-xs sm:text-sm"
                        >
                          <span>Status: Menunggu Verifikasi</span>
                        </Link>
                      ) : activeProfileNeedsRevision ? (
                        <Link
                          href={`/me/verification${activeProfileQuery}`}
                          className="btn-v5-outline-dark text-xs sm:text-sm"
                        >
                          <span>Perbaiki Verifikasi Emas</span>
                        </Link>
                      ) : (
                        <Link
                          href={`/me/verification${activeProfileQuery}`}
                          className="btn-v5-outline-dark text-xs sm:text-sm"
                        >
                          <span>Ajukan Verifikasi Emas</span>
                        </Link>
                      )}
                    </>
                  ) : isProfilelessAuthenticated ? (
                    <>
                      <Link href="/onboarding" className="btn-v5-primary text-xs sm:text-sm">
                        <span>Lanjutkan Buat Kartu ESPORT ID</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                      <a href="#peta-sumbar" className="btn-v5-outline-dark text-xs sm:text-sm">
                        <span>Jelajahi Peta 19 Wilayah</span>
                      </a>
                    </>
                  ) : (
                    <>
                      <Link href="/register" className="btn-v5-primary text-xs sm:text-sm">
                        <span>Buat ESPORT ID Gratis</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                      <a href="#peta-sumbar" className="btn-v5-outline-dark text-xs sm:text-sm">
                        <span>Jelajahi Peta Sumbar</span>
                      </a>
                    </>
                  )}
                </div>

                {/* OPEN DIVIDED HAIRLINE METRIC STRIP (100% Real DB Stats, ZERO 4 Boxes) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-white/12 pt-4 sm:pt-5 mt-1 gap-y-4">
                  {[
                    {
                      label: "Atlet Terdata",
                      val: stats.totalPlayers ?? stats.totalEntities ?? 0,
                      color: "text-[#F7F6F2]",
                    },
                    {
                      label: "Tim & Klub",
                      val: stats.totalTeams ?? 0,
                      color: "text-[#F7F6F2]",
                    },
                    {
                      label: "Turnamen Aktif",
                      val: tournaments.length,
                      color: "text-[#D8A93A]",
                    },
                    {
                      label: "Terverifikasi",
                      val: stats.verifiedCount ?? 0,
                      color: "text-[#F7F6F2]",
                    },
                  ].map((item, idx) => (
                    <div
                      key={item.label}
                      className={`flex flex-col ${
                        idx % 2 === 1 ? "pl-4 border-l border-white/12" : ""
                      } ${idx >= 2 ? "sm:pl-4 sm:border-l sm:border-white/12" : ""} pr-3`}
                    >
                      <span
                        className={`font-heading text-2xl sm:text-3xl lg:text-4xl font-black tabular-nums leading-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] ${item.color}`}
                      >
                        {item.val}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#A8ABB6] mt-1 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* RIGHT 6 COLS: Physical Marawa Monolith Dual Card Stage */}
              <div className="lg:col-span-6 flex flex-col items-center justify-center">
                <div className="relative w-full max-w-[540px] min-h-[360px] sm:min-h-[420px] flex items-center justify-center">
                  {/* Secondary Companion Card (Desktop / Tablet) */}
                  <div className="hidden sm:block absolute right-2 lg:right-0 top-9 rotate-[5deg] scale-[0.86] opacity-90 hover:opacity-100 hover:rotate-[2deg] hover:z-30 transition-all duration-300 z-10">
                    <EsportCard
                      type={heroCards[1].type}
                      rarity={heroCards[1].rarity}
                      verification={heroCards[1].verification}
                      data={heroCards[1].data}
                      size="md"
                      interactive={true}
                    />
                  </div>

                  {/* Primary Spotlight Marawa Monolith Card */}
                  <div className="relative sm:-translate-x-16 lg:-translate-x-20 z-20">
                    <EsportCard
                      type={heroCards[0].type}
                      rarity={heroCards[0].rarity}
                      verification={heroCards[0].verification}
                      data={heroCards[0].data}
                      size="md"
                      interactive={true}
                    />
                  </div>
                </div>

                <p className="mt-2.5 sm:mt-4 font-mono text-[11px] text-[#A8ABB6] text-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                  Ketuk kartu · Lihat QR
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* ADMIN-CURATED PARTNER & SPONSOR LOGO STRIP                       */}
        {/* ================================================================ */}
        <SectionErrorBoundary sectionName="Strip Sponsor" tone="dark" silent>
          <SponsorLogoStrip sponsors={sponsors} />
        </SectionErrorBoundary>

        {/* PREMIUM PRIME AD SLOT (Shows active ad or non-clickable SPACE AVAILABLE) */}
        <div className="bg-[#0B0C10] border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4">
            <SectionErrorBoundary sectionName="Banner Premium" tone="dark" silent>
              <AdBannerSlot
                ads={premiumAds}
                tier="premium"
                placementSlot="home_premium_prime"
                fallbackPlacements={["home_top"]}
                tone="dark"
              />
            </SectionErrorBoundary>
          </div>
        </div>

        {/* ================================================================ */}
        {/* BAND 2: WARM EDITORIAL STONE (#F3F0E8)                           */}
        {/* Interactive 4-Step Guided Flow + Horizontal 8-Role Explorer      */}
        {/* ================================================================ */}
        <section
          id="alur-resmi"
          className="bg-[#F3F0E8] text-[#111216] py-8 sm:py-14 border-b border-[#111216]/12"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8 lg:gap-12">
            {/* 2A. INTERACTIVE 4-STEP END-TO-END GUIDED FLOW (AUTH-AWARE) */}
            <RevealBlock>
              <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#111216]/15">
                <h2 className="font-heading text-2xl sm:text-4xl font-black uppercase tracking-tight leading-none text-[#111216]">
                  {isRegisteredMember ? "PROGRES EKOSISTEM" : "ALUR RESMI"}
                </h2>
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#4E5260] shrink-0">
                  {isRegisteredMember
                    ? `${completedStepsCount}/4 tahap selesai`
                    : "4 langkah cepat"}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 pt-5 sm:pt-7 items-start">
                {/* Mobile 4-Segment Control (< lg) + Desktop Borderless Step Rail (lg:) */}
                <div
                  role="tablist"
                  aria-label="4 Tahap Alur Resmi ESPORT SUMBAR"
                  className="lg:col-span-5 grid grid-cols-4 gap-1.5 sm:gap-2 p-1 rounded-xl bg-[#111216]/[0.06] border border-[#111216]/10 lg:flex lg:flex-col lg:gap-0 lg:p-0 lg:rounded-none lg:bg-transparent lg:border-0 lg:divide-y lg:divide-[#111216]/14 lg:border-b lg:border-[#111216]/14"
                >
                  {journeySteps.map((st, idx) => {
                    const isActive = idx === activeStepIdx;
                    return (
                      <button
                        key={st.num}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveStepIdx(idx)}
                        className={`relative w-full transition-colors cursor-pointer min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-lg px-1 sm:px-2 py-2 text-center lg:flex-row lg:items-center lg:justify-between lg:gap-3 lg:rounded-none lg:py-4 lg:pl-4 lg:pr-2 lg:text-left ${
                          isActive
                            ? "bg-[#111216] text-[#F7F6F2] shadow-sm lg:bg-transparent lg:text-[#111216] lg:shadow-none"
                            : "text-[#4E5260] hover:text-[#111216]"
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="journey-active-rail"
                            aria-hidden="true"
                            className="hidden lg:block absolute left-0 top-3 bottom-3 w-[3px] bg-[#D91147]"
                            transition={{ type: "spring", stiffness: 420, damping: 34 }}
                          />
                        )}
                        <div className="flex flex-col lg:flex-row items-center lg:gap-3.5 min-w-0">
                          <span
                            className={`font-mono text-[10px] lg:text-sm font-bold tabular-nums shrink-0 ${
                              isActive
                                ? "text-[#F6D776] lg:text-[#B80D3B]"
                                : "text-[#666A78]"
                            }`}
                          >
                            {st.num}
                          </span>
                          <span className="lg:hidden font-sans text-[10px] sm:text-xs font-bold leading-tight truncate max-w-full">
                            {st.shortLabel}
                          </span>
                          <span
                            className={`hidden lg:inline font-heading text-xl uppercase tracking-tight truncate ${
                              isActive ? "font-black" : "font-bold"
                            }`}
                          >
                            {st.title}
                          </span>
                        </div>
                        {st.isCompleted && (
                          <span className="hidden lg:inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-[#146C43] shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Selesai</span>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Right 7 Cols: Live Editorial Stage for Active Step (ZERO Box Container) */}
                <div className="lg:col-span-7 relative min-h-[180px]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${activeStep.num}-${isRegisteredMember ? "m" : "g"}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="flex flex-col gap-4"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="max-w-xl">
                          <h3 className="font-heading text-2xl sm:text-3xl font-black uppercase tracking-tight leading-[1.06] text-[#111216]">
                            {activeStep.headline}
                          </h3>
                          <p className="text-sm sm:text-base text-[#4E5260] leading-relaxed mt-2">
                            {activeStep.description}
                          </p>
                        </div>

                        <span
                          aria-hidden="true"
                          className="hidden sm:block font-heading text-[72px] font-black leading-none text-[#111216]/[0.09] select-none shrink-0 tabular-nums"
                        >
                          {activeStep.num}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {activeStep.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2.5 py-1 rounded-md bg-[#FAF9F5] border border-[#111216]/14 font-mono text-[11px] font-semibold text-[#111216]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      <div className="pt-1">
                        <Link href={activeStep.ctaHref} className="btn-v5-primary text-xs sm:text-sm">
                          <span>{activeStep.ctaLabel}</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </RevealBlock>

            {/* 2B. 8 PERAN EKOSISTEM: HORIZONTAL SNAP-SCROLL PILL EXPLORER */}
            <RevealBlock className="pt-8 border-t border-[#111216]/15">
              <div className="mb-4 sm:mb-5">
                <h2 className="font-heading text-2xl sm:text-4xl font-black uppercase tracking-tight leading-none text-[#111216]">
                  8 Pilar Terhubung
                </h2>
              </div>

              {/* Horizontal Snap-Scroll Pill Strip on Mobile, Clean Wrap on Tablet/Desktop */}
              <div
                role="tablist"
                aria-label="8 Peran Ekosistem ESPORT SUMBAR"
                className="flex overflow-x-auto snap-x snap-mandatory scrollbar-none gap-2 -mx-4 px-4 pb-1 sm:mx-0 sm:px-0 sm:pb-0 sm:flex-wrap"
              >
                {ROLE_SPECS.map((role) => {
                  const active = role.id === activeRole.id;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveRoleId(role.id)}
                      className={`shrink-0 snap-start min-h-[44px] px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer flex items-center ${
                        active
                          ? "bg-[#111216] text-[#F7F6F2] border-[#111216]"
                          : "bg-[#FAF9F5] text-[#4E5260] border-[#111216]/14 hover:text-[#111216] hover:border-[#111216]/35"
                      }`}
                    >
                      {role.label}
                    </button>
                  );
                })}
              </div>

              {/* Concise Editorial Detail Strip for Selected Role */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeRole.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="pt-5 sm:pt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  <div className="flex flex-col gap-3 max-w-2xl">
                    <h3 className="font-heading text-xl sm:text-2xl font-black uppercase text-[#111216] leading-tight">
                      {activeRole.label}
                    </h3>
                    <p className="text-sm sm:text-base text-[#4E5260] leading-relaxed">
                      {activeRole.summary}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {activeRole.highlights.map((chip) => (
                        <span
                          key={chip}
                          className="px-2.5 py-1 rounded-md bg-[#FAF9F5] border border-[#111216]/14 font-mono text-[11px] font-semibold text-[#111216]"
                        >
                          {chip}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <Link
                      href={resolvedRoleAction.primaryHref}
                      className="btn-v5-primary text-xs sm:text-sm"
                    >
                      <span>{resolvedRoleAction.primaryLabel}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    {resolvedRoleAction.showSecondaryDirectory && (
                      <Link
                        href={activeRole.directoryHref}
                        className="btn-v5-outline-light text-xs sm:text-sm"
                      >
                        <span>{activeRole.directoryLabel}</span>
                      </Link>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
            </RevealBlock>
          </div>
        </section>

        {/* ================================================================ */}
        {/* BAND 3: GRAPHITE OBSIDIAN (#13151C)                              */}
        {/* Borderless Full-Width Tournament Schedule + Top OVR Standings    */}
        {/* ================================================================ */}
        <section className="bg-[#13151C] text-[#F7F6F2] py-8 sm:py-14 border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <RevealBlock className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-0">
              {/* LEFT 7 COLS: TURNAMEN AKTIF (Open Hairline Schedule Rows) */}
              <div className="lg:col-span-7 lg:pr-10 flex flex-col gap-5">
                <div className="flex items-end justify-between gap-4 pb-3.5 border-b border-white/12">
                  <h2 className="font-heading text-2xl sm:text-4xl font-black uppercase text-[#F7F6F2] leading-none">
                    TURNAMEN AKTIF
                  </h2>
                  <Link
                    href="/tournaments"
                    className="link-editorial text-xs font-bold text-[#F7F6F2] hover:text-[#D8A93A] shrink-0"
                  >
                    <span>Lihat Turnamen Live</span>
                  </Link>
                </div>

                {tournaments.length > 0 ? (
                  <div className="flex flex-col divide-y divide-white/10">
                    {tournaments.slice(0, 4).map((t) => {
                      const tierSpec =
                        TOURNAMENT_TIER_CONFIG[t.tier] || TOURNAMENT_TIER_CONFIG.unrated;
                      return (
                        <div
                          key={t.id}
                          className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.025] px-2 -mx-2 transition-colors"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-5 min-w-0">
                            <span className="font-mono text-xs font-bold uppercase text-[#A8ABB6] whitespace-nowrap shrink-0 w-24">
                              {new Date(t.startAt).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "short",
                                timeZone: "Asia/Jakarta",
                              })}
                            </span>

                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-[11px] font-mono uppercase">
                                <span className="text-[#D8A93A] font-bold">{t.gameShort}</span>
                                <span className="text-white/25">/</span>
                                <span className="text-[#A8ABB6]">{tierSpec.shortLabel}</span>
                                <span className="text-white/25">/</span>
                                <span className="text-[#A8ABB6] truncate">{t.regionName}</span>
                              </div>
                              <Link
                                href={`/tournaments/${t.slug}`}
                                className="font-heading text-xl font-extrabold text-[#F7F6F2] hover:text-[#D8A93A] transition-colors block truncate mt-0.5"
                              >
                                {t.title}
                              </Link>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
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
                              Daftar
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5 text-sm text-[#A8ABB6]">
                      <Trophy className="w-4 h-4 text-[#D8A93A] shrink-0" aria-hidden="true" />
                      <span>Belum ada turnamen aktif saat ini.</span>
                    </div>
                    <Link
                      href={
                        hasOrganizerProfile
                          ? "/me/organizer"
                          : "/onboarding?mode=org&type=organizer"
                      }
                      className="btn-v5-primary text-xs sm:text-sm w-fit shrink-0"
                    >
                      <span>
                        {hasOrganizerProfile
                          ? "Buka Workspace EO"
                          : isAuthenticated
                          ? "Daftar Event Organizer"
                          : "Buat Turnamen EO"}
                      </span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </div>

              {/* RIGHT 5 COLS: TOP OVR PERINGKAT (Crisp Borderless Standings Table + Special Card Badge) */}
              <div className="lg:col-span-5 lg:pl-10 lg:border-l lg:border-white/10 flex flex-col gap-5">
                <div className="flex items-end justify-between gap-4 pb-3.5 border-b border-white/12">
                  <h2 className="font-heading text-2xl sm:text-4xl font-black uppercase text-[#F7F6F2] leading-none">
                    TOP OVR PERINGKAT
                  </h2>
                  <Link
                    href="/leaderboard"
                    className="link-editorial text-xs font-bold text-[#F7F6F2] hover:text-[#D8A93A] shrink-0"
                  >
                    <span>Klasemen Lengkap</span>
                  </Link>
                </div>

                {topRatedPlayers.length === 0 ? (
                  <p className="text-sm text-[#A8ABB6] py-4">
                    Klasemen muncul otomatis setelah laga ber-rating tercatat.
                  </p>
                ) : (
                  <div className="flex flex-col divide-y divide-white/10">
                    {topRatedPlayers.slice(0, 5).map((p) => {
                      const specialMeta = getSpecialCardMeta((p as any).specialCardType);
                      return (
                        <Link
                          key={p.profileId}
                          href={`/${p.entityType}/${p.slug}`}
                          className="py-3 px-2 -mx-2 hover:bg-white/[0.03] flex items-center justify-between gap-3 transition-colors group"
                        >
                          <div className="flex items-baseline gap-4 min-w-0">
                            <span
                              className={`font-mono text-xs font-bold tabular-nums w-7 shrink-0 ${
                                p.rank === 1 ? "text-[#D8A93A]" : "text-[#8B8F9C]"
                              }`}
                            >
                              #{String(p.rank).padStart(2, "0")}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="font-heading text-lg font-extrabold uppercase text-[#F7F6F2] group-hover:text-[#D8A93A] transition-colors truncate block leading-tight">
                                  {p.ign || p.displayName}
                                </span>
                                {specialMeta && (
                                  <span
                                    className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase shrink-0 border"
                                    style={{
                                      color: specialMeta.primaryAccent,
                                      borderColor: `${specialMeta.primaryAccent}55`,
                                      backgroundColor: `${specialMeta.primaryAccent}14`,
                                    }}
                                  >
                                    {specialMeta.shortLabel}
                                  </span>
                                )}
                              </div>
                              <span className="font-mono text-[11px] text-[#8B8F9C] truncate block">
                                {p.regionName} / {p.gameName}
                              </span>
                            </div>
                          </div>

                          <span className="font-heading text-2xl font-black text-[#D8A93A] tabular-nums shrink-0">
                            {p.ovr}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}

                <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
                  <Link
                    href="/rating-rules"
                    className="link-editorial text-[#A8ABB6] hover:text-[#F7F6F2]"
                  >
                    <span>Formula ESBR V2</span>
                  </Link>
                </div>
              </div>
            </RevealBlock>
          </div>
        </section>

        {/* STANDARD MID-PAGE AD SLOT (Shows active ad or non-clickable SPACE AVAILABLE) */}
        <div className="bg-[#0B0C10] border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <SectionErrorBoundary sectionName="Banner Standard" tone="dark" silent>
              <AdBannerSlot
                ads={standardAds}
                tier="standard"
                placementSlot="home_standard_mid"
                fallbackPlacements={["home_middle"]}
                tone="dark"
              />
            </SectionErrorBoundary>
          </div>
        </div>

        {/* ================================================================ */}
        {/* BAND 3.5: OBSIDIAN INTERACTIVE 19-REGION SUMATERA BARAT MAP      */}
        {/* ================================================================ */}
        <section
          id="peta-sumbar"
          className="relative overflow-hidden bg-[#0B0C10] text-[#F7F6F2] py-8 sm:py-14 border-b border-white/10 scroll-mt-16"
        >
          <EditorialBackdrop variant="topo" opacityClass="opacity-[0.19]" />
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 [&_p]:drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
            <SectionErrorBoundary sectionName="Peta Persebaran Sumatera Barat" tone="dark">
              <SumbarInteractiveMap initialMapStats={mapStats} />
            </SectionErrorBoundary>
          </div>
        </section>

        {/* ================================================================ */}
        {/* BAND 4: GRAPHITE (#14161D): ETALASE KARTU MARAWA MONOLITH        */}
        {/* ================================================================ */}
        <section className="bg-[#14161D] text-[#F7F6F2] py-8 sm:py-14 border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <RevealBlock>
              <div className="flex items-end justify-between gap-4 pb-4 border-b border-white/12">
                <h2 className="font-heading text-2xl sm:text-4xl font-black uppercase text-[#F7F6F2] leading-none">
                  PROFIL TERDAFTAR SUMBAR
                </h2>
                <Link
                  href="/explore"
                  className="link-editorial text-xs sm:text-sm text-[#F7F6F2] hover:text-[#D8A93A] shrink-0"
                >
                  <span>Jelajahi Semua</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>

              {/* Clean Sliding-Underline Game Filter Bar (Zero Pill Soup) */}
              <div className="flex items-center gap-6 overflow-x-auto scrollbar-none border-b border-white/10 mb-6 sm:mb-8 -mx-4 px-4 sm:mx-0 sm:px-0">
                <button
                  type="button"
                  onClick={() => setSelectedGame("all")}
                  className={`relative py-3 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer min-h-[44px] ${
                    selectedGame === "all"
                      ? "text-[#F7F6F2]"
                      : "text-[#8B8F9C] hover:text-[#F7F6F2]"
                  }`}
                >
                  Semua Cabang
                  {selectedGame === "all" && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#D91147]"
                    />
                  )}
                </button>
                {activeGames.map((g) => {
                  const active = selectedGame === g.name;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setSelectedGame(g.name)}
                      className={`relative py-3 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer min-h-[44px] ${
                        active ? "text-[#F7F6F2]" : "text-[#8B8F9C] hover:text-[#F7F6F2]"
                      }`}
                    >
                      {g.shortName}
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#D91147]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {filteredCards.length === 0 ? (
                <div className="py-8 border-y border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-sm text-[#A8ABB6]">
                    Belum ada profil di kategori ini.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedGame("all")}
                    className="btn-v5-outline-dark text-xs w-fit"
                  >
                    Tampilkan Semua Cabang
                  </button>
                </div>
              ) : (
                <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-3 -mx-4 px-4 scrollbar-none sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-6 sm:justify-items-center">
                  {filteredCards.slice(0, 8).map(({ profile, card }) => (
                    <div
                      key={profile.id}
                      className="w-[248px] shrink-0 snap-center sm:shrink flex flex-col items-center gap-2.5"
                    >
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
                        className="w-full py-2 border-b border-white/15 hover:border-[#D8A93A] text-xs font-bold text-[#F7F6F2] hover:text-[#D8A93A] flex items-center justify-between transition-colors min-h-[44px]"
                      >
                        <span className="truncate">{profile.ign || profile.displayName}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </RevealBlock>
          </div>
        </section>

        {/* ================================================================ */}
        {/* BAND 5: WARM EDITORIAL STONE (#F3F0E8)                           */}
        {/* Editorial Magazine Dispatch (Lead + Index) + Minimalist CTA Band */}
        {/* ================================================================ */}
        <section className="bg-[#F3F0E8] text-[#111216] py-8 sm:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-10 sm:gap-12">
            {leadArticle && (
              <RevealBlock>
                <div className="flex items-end justify-between gap-4 pb-4 border-b border-[#111216]/15 mb-6">
                  <h2 className="font-heading text-2xl sm:text-4xl font-black uppercase text-[#111216] leading-none">
                    WARTA &amp; AGENDA
                  </h2>
                  <Link
                    href="/news"
                    className="link-editorial text-xs sm:text-sm text-[#111216] hover:text-[#B80D3B] shrink-0"
                  >
                    <span>Semua Berita</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>

                {/* Editorial Asymmetric Split: 1 Media-Aware Lead Story + Borderless Headline Index */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <div className="lg:col-span-7 flex flex-col gap-3">
                    {leadArticle.mediaType === "youtube" && leadArticle.embedId ? (
                      <YouTubeCinemaPlayer
                        compact={true}
                        embedId={leadArticle.embedId}
                        title={leadArticle.title}
                        coverImage={leadArticle.coverImageUrl}
                        externalUrl={leadArticle.externalMediaUrl}
                        embedMeta={leadArticle.embedMeta}
                      />
                    ) : leadArticle.mediaType === "instagram" && leadArticle.embedId ? (
                      <InstagramEditorialPreviewCard
                        compact={true}
                        title={leadArticle.title}
                        slug={leadArticle.slug}
                        coverImage={leadArticle.coverImageUrl}
                        summary={leadArticle.summary}
                        embedMeta={leadArticle.embedMeta}
                      />
                    ) : sanitizeNewsMediaUrl(leadArticle.coverImageUrl) ? (
                      <Link
                        href={`/news/${leadArticle.slug}`}
                        className="block overflow-hidden rounded-lg bg-[#0B0C10] aspect-[16/9] group"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={sanitizeNewsMediaUrl(leadArticle.coverImageUrl)}
                          alt={leadArticle.title}
                          width={800}
                          height={450}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        />
                      </Link>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold uppercase">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] ${
                          leadArticle.mediaType === "youtube"
                            ? "bg-[#B80D3B] text-white"
                            : leadArticle.mediaType === "instagram"
                            ? "bg-[#111216] text-[#F6D776]"
                            : "bg-[#111216]/10 text-[#111216]"
                        }`}
                      >
                        {getNewsMediaBadgeLabel(leadArticle.mediaType, leadArticle.embedMeta)}
                      </span>
                      <span className="text-[#B80D3B]">{leadArticle.category}</span>
                      <span className="text-[#111216]/30">·</span>
                      <span className="text-[#4E5260]">
                        {new Date(leadArticle.publishedAt).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          timeZone: "Asia/Jakarta",
                        })}
                      </span>
                    </div>

                    <Link href={`/news/${leadArticle.slug}`} className="group block">
                      <h3 className="font-heading text-2xl sm:text-3xl font-black uppercase tracking-tight leading-[1.05] text-[#111216] group-hover:text-[#B80D3B] transition-colors">
                        {leadArticle.title}
                      </h3>
                    </Link>
                  </div>

                  <div className="lg:col-span-5 flex flex-col divide-y divide-[#111216]/14 border-t lg:border-t-0 lg:border-l border-[#111216]/14 lg:pl-8">
                    {secondaryArticles.length > 0 ? (
                      secondaryArticles.map((art) => (
                        <Link
                          key={art.id}
                          href={`/news/${art.slug}`}
                          className="py-3.5 first:pt-0 flex flex-col gap-1.5 group"
                        >
                          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold uppercase">
                            <span
                              className={`px-1.5 py-0.5 rounded ${
                                art.mediaType === "youtube"
                                  ? "bg-[#B80D3B] text-white"
                                  : art.mediaType === "instagram"
                                  ? "bg-[#111216] text-[#F6D776]"
                                  : "bg-[#111216]/10 text-[#111216]"
                              }`}
                            >
                              {getNewsMediaBadgeLabel(art.mediaType, art.embedMeta)}
                            </span>
                            <span className="text-[#8A6208]">
                              {art.category} ·{" "}
                              {new Date(art.publishedAt).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                                timeZone: "Asia/Jakarta",
                              })}
                            </span>
                          </div>
                          <h4 className="font-heading text-lg sm:text-xl font-extrabold uppercase text-[#111216] group-hover:text-[#B80D3B] transition-colors leading-snug">
                            {art.title}
                          </h4>
                        </Link>
                      ))
                    ) : (
                      <p className="py-3 text-sm text-[#4E5260]">
                        Berita dan jadwal liga daerah akan diperbarui di sini.
                      </p>
                    )}
                  </div>
                </div>
              </RevealBlock>
            )}

            {/* MINIMALIST CLOSING ACTION BAND */}
            <div className="pt-8 border-t border-[#111216]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="font-heading text-2xl sm:text-4xl font-black uppercase tracking-tight leading-[1.02] text-[#111216]">
                {isRegisteredMember
                  ? "JELAJAHI EKOSISTEM & KLASEMEN SUMBAR"
                  : isProfilelessAuthenticated
                  ? "LIHAT DIREKTORI & KLASEMEN SUMBAR"
                  : "SIAP TERBITKAN KARTU MARAWA ANDA?"}
              </h2>

              <div className="shrink-0">
                {isRegisteredMember || isProfilelessAuthenticated ? (
                  <Link href="/explore" className="btn-v5-primary text-xs sm:text-sm">
                    <span>Jelajahi Direktori</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <Link href="/register" className="btn-v5-primary text-xs sm:text-sm">
                    <span>Daftar &amp; Buat Kartu</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
