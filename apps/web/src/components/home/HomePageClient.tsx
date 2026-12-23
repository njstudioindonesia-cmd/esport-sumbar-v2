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
  title: string;
  headline: string;
  description: string;
  points: string[];
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  isCompleted?: boolean;
}

const GUEST_JOURNEY_STEPS: JourneyStepSpec[] = [
  {
    num: "01",
    title: "Daftar & Pilih Peran",
    headline: "Mulai dari satu akun untuk karier individu dan organisasi",
    description:
      "Buat akun ESPORT SUMBAR lalu pilih peran utama Anda sebagai Atlet, Pelatih, Tim, Event Organizer, Komunitas, Venue, Kampus, atau Sekolah. Kartu digital Marawa Monolith langsung terbentuk saat formulir selesai.",
    points: [
      "1 akun dapat mengelola profil pribadi sekaligus organisasi (Co-Manager)",
      "Isi domisili 19 kota/kabupaten Sumbar dan cabang game utama",
      "Pratinjau kartu real-time dengan perlindungan privasi data pribadi",
    ],
    ctaLabel: "Pelajari Panduan Lengkap",
    ctaHref: "/how-it-works",
    secondaryLabel: "Sudah punya akun? Masuk",
    secondaryHref: "/login",
  },
  {
    num: "02",
    title: "Terbitkan Kartu & Verifikasi",
    headline: "Dapatkan nomor ESPORT ID, QR publik, dan Lencana Emas",
    description:
      "Setelah kartu terbit dengan status Rookie, ajukan verifikasi satu pintu dengan bukti identitas dan akun in-game. Verifikasi membuka Lencana Emas resmi serta membuka kenaikan tier kartu ke Elite dan Legend.",
    points: [
      "Nomor seri resmi ESPORT ID tervalidasi lewat pindai QR publik",
      "Data kependudukan tersimpan privat dan tidak pernah dipublikasikan",
      "Syarat utama membuka Tier Elite 24K Gold dan Legend Carbon",
    ],
    ctaLabel: "Lihat Standar Verifikasi",
    ctaHref: "/verification-standard",
    secondaryLabel: "Cek Keaslian Kartu QR",
    secondaryHref: "/verify",
  },
  {
    num: "03",
    title: "Hubungkan ke Tim & Ekosistem",
    headline: "Bangun rekam jejak terhubung lintas 8 entitas Ranah Minang",
    description:
      "Ajukan gabung ke roster Tim, terhubung dengan Pelatih, daftar di Komunitas, UKM Kampus, atau Ekskul Sekolah secara dua arah. Setiap afiliasi aktif otomatis tampil di sisi belakang kartu dan profil publik Anda.",
    points: [
      "Validasi dua arah agar tidak ada klaim roster palsu",
      "Rating Tim otomatis terhitung dari kekuatan roster Atlet aktif",
      "Rating Pelatih terhubung langsung ke perkembangan OVR atlet asuhan",
    ],
    ctaLabel: "Jelajahi Direktori 8 Entitas",
    ctaHref: "/explore",
    secondaryLabel: "Peta 19 Wilayah Sumbar",
    secondaryHref: "/regions",
  },
  {
    num: "04",
    title: "Ikut Turnamen & Naikkan OVR",
    headline: "Ubah hasil pertandingan turnamen EO menjadi peringkat resmi",
    description:
      "Daftar ke turnamen Solo maupun Tim yang diselenggarakan Event Organizer terdaftar. Setiap hasil pertandingan di turnamen ber-rating langsung mengalkulasi ulang OVR 4 pilar (Mechanic 40%, Performance 30%, Macro 20%, Mentality 10%) secara seimbang.",
    points: [
      "Rumus OVR 4 Pilar: (Mech x 0,4) + (Perf x 0,3) + (Macro x 0,2) + (Mental x 0,1)",
      "Rating tidak drop dari 1 game atau selisih rating lawan, progres menang seimbang",
      "Papan peringkat live untuk Atlet, Tim, Pelatih, dan Event Organizer",
    ],
    ctaLabel: "Lihat Turnamen Aktif",
    ctaHref: "/tournaments",
    secondaryLabel: "Pelajari Rumus ESBR V2",
    secondaryHref: "/rating-rules",
  },
];

interface RoleExplorerSpec {
  id: string;
  label: string;
  tagline: string;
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
    tagline: "Pemain Kompetitif Sumatera Barat",
    summary:
      "Miliki kartu kolektor Marawa Monolith resmi dengan 4 pilar statistik (MEC 40%, PRF 30%, MAC 20%, MNT 10%), emblem Tim & Komunitas terhubung, dan rekam jejak OVR seimbang dari setiap event.",
    highlights: [
      "Kartu 4 tier otomatis mengikuti perkembangan OVR dan status verifikasi",
      "Tercatat otomatis di papan peringkat per cabang game dan kota",
      "Perlindungan data khusus pelajar di bawah 18 tahun secara ketat",
    ],
    directoryHref: "/players",
    directoryLabel: "Direktori Atlet",
    registerHref: "/onboarding?type=player",
    registerLabel: "Daftar Sebagai Atlet",
  },
  {
    id: "team",
    label: "Tim",
    tagline: "Klub & Skuad Esport Terdaftar",
    summary:
      "Kelola profil organisasi tim dari akun Anda sendiri (Co-Manager), rekrut atlet dan pelatih secara dua arah, serta daftarkan roster inti ke turnamen EO dalam satu klik.",
    highlights: [
      "Team OVR otomatis tersinkronisasi dari rata-rata rating roster aktif",
      "Halaman profil klub publik dengan daftar roster terverifikasi",
      "Pendaftaran turnamen tim valid tanpa formulir manual berulang",
    ],
    directoryHref: "/teams",
    directoryLabel: "Direktori Tim",
    registerHref: "/onboarding?mode=org&type=team",
    registerLabel: "Daftarkan Tim Anda",
  },
  {
    id: "coach",
    label: "Pelatih",
    tagline: "Pelatih & Analis Taktikal",
    summary:
      "Bangun kredibilitas kepelatihan berbasis data nyata. Coach Rating mengukur dampak nyata Anda melalui rekor kemenangan tim dan pertumbuhan OVR para atlet binaan.",
    highlights: [
      "Terhubung resmi ke tim asuhan pada kartu dan profil publik",
      "6 indikator kepelatihan: TAC, DEV, WIN, DIS, EXP, dan LDR",
      "Tampil pada klasemen Pelatih resmi Sumatera Barat",
    ],
    directoryHref: "/coaches",
    directoryLabel: "Direktori Pelatih",
    registerHref: "/onboarding?type=coach",
    registerLabel: "Daftar Sebagai Pelatih",
  },
  {
    id: "organizer",
    label: "Event Organizer",
    tagline: "Penyelenggara Turnamen & Liga",
    summary:
      "Buka pendaftaran turnamen Solo atau Tim dengan formulir klasifikasi lengkap (Tier 1 sampai 4, format bagan, syarat OVR, hadiah), kelola peserta, dan terbitkan hasil yang langsung menghitung rating ESBR.",
    highlights: [
      "EO langsung dapat membuat turnamen Open, dan Tier 3-4 saat terverifikasi",
      "Validasi peserta berbasis ESPORT ID resmi tanpa data ganda",
      "Workspace EO khusus untuk mengelola slot, hasil match, dan reputasi EO",
    ],
    directoryHref: "/explore?tab=organizer",
    directoryLabel: "Direktori Event Organizer",
    registerHref: "/onboarding?mode=org&type=organizer",
    registerLabel: "Daftar Jadi Event Organizer",
  },
  {
    id: "community",
    label: "Komunitas",
    tagline: "Wadah Gamer Daerah & Cabang Game",
    summary:
      "Satukan anggota komunitas game di 19 kota dan kabupaten Sumatera Barat dalam satu profil direktori terverifikasi yang dapat menampung atlet dan tim binaan.",
    highlights: [
      "Halaman komunitas publik dengan katalog anggota terhubung",
      "Dapat dikelola bersama oleh beberapa pengurus (Co-Manager)",
      "Terhubung dengan agenda berita dan turnamen lokal daerah",
    ],
    directoryHref: "/communities",
    directoryLabel: "Direktori Komunitas",
    registerHref: "/onboarding?mode=org&type=community",
    registerLabel: "Daftarkan Komunitas",
  },
  {
    id: "venue",
    label: "Venue",
    tagline: "Gaming Arena, iCafe & Basecamp LAN",
    summary:
      "Tampilkan lokasi arena bermain, kapasitas perangkat, serta daftar kemitraan dengan komunitas, tim, dan Event Organizer yang menggelar laga offline di tempat Anda.",
    highlights: [
      "Profil arena lengkap dengan informasi fasilitas dan kota",
      "Kemitraan resmi dengan EO turnamen offline Sumatera Barat",
      "Masuk katalog lokasi esport terpercaya di 19 wilayah",
    ],
    directoryHref: "/venues",
    directoryLabel: "Direktori Venue",
    registerHref: "/onboarding?mode=org&type=venue",
    registerLabel: "Daftarkan Venue / Arena",
  },
  {
    id: "campus",
    label: "Kampus",
    tagline: "UKM Esport Perguruan Tinggi",
    summary:
      "Resmikan Unit Kegiatan Mahasiswa esport kampus Anda agar mahasiswa atlet, tim kampus, dan jadwal liga antarkampus tercatat rapi di ekosistem provinsi.",
    highlights: [
      "Wadah resmi afiliasi mahasiswa atlet dan tim divisi kampus",
      "Mendukung tata kelola pergantian pengurus antarperiode",
      "Akses ke sirkuit turnamen mahasiswa Sumatera Barat",
    ],
    directoryHref: "/campuses",
    directoryLabel: "Direktori Kampus",
    registerHref: "/onboarding?mode=org&type=campus",
    registerLabel: "Daftarkan UKM Kampus",
  },
  {
    id: "school",
    label: "Sekolah",
    tagline: "Ekskul Esport Pelajar SMP/SMA/SMK",
    summary:
      "Pembinaan ekstrakurikuler esport sekolah yang aman dan terarah dengan pembina terdaftar serta perlindungan penuh atas data pribadi pelajar.",
    highlights: [
      "Menampilkan angka agregat siswa tanpa mempublikasikan data sensitif",
      "Pembina sekolah tercatat resmi pada profil institusi",
      "Persiapan pembinaan atlet pelajar menuju kompetisi resmi",
    ],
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
          title: "Akun & Kartu Aktif",
          headline: `Kartu ESPORT ID ${activeProfile.esportId} sudah aktif`,
          description:
            "Profil Anda telah terdaftar resmi di ekosistem ESPORT SUMBAR. Perbarui foto kartu, bio, atau kelola profil organisasi tambahan langsung dari dashboard Anda.",
          points: [
            `Profil utama aktif: ${activeProfile.displayName} (${activeProfile.regionName})`,
            "Dapat menambah atau mengelola profil Tim, Komunitas, Venue, atau EO dari akun yang sama",
            "Kartu digital Marawa Monolith siap dibagikan beserta kode QR publik",
          ],
          ctaLabel: "Kelola Kartu & Profil",
          ctaHref: "/me/card",
          secondaryLabel: "Panduan Ekosistem",
          secondaryHref: "/how-it-works",
          isCompleted: true,
        },
        {
          num: "02",
          title: isVerified
            ? "Verifikasi Emas Aktif"
            : isPending
            ? "Status: Menunggu Verifikasi"
            : isRevision
            ? "Perlu Revisi Verifikasi"
            : "Ajukan Verifikasi Emas",
          headline: isVerified
            ? "Lencana Emas resmi telah aktif pada kartu Anda"
            : isPending
            ? "Pengajuan Verifikasi Emas Anda sedang ditinjau tim kurator"
            : isRevision
            ? "Pengajuan verifikasi Anda memerlukan perbaikan berkas"
            : "Buka Lencana Emas dan akses Tier Elite serta Legend",
          description: isVerified
            ? "Status verifikasi resmi Anda sudah aktif. Kartu Anda siap mengikuti seluruh turnamen ber-rating dan menampilkan segel keaslian saat QR dipindai."
            : isPending
            ? "Berkas verifikasi profil Anda sudah kami terima dan masuk antrean penelaahan satu pintu. Anda tidak perlu mengirim ulang kecuali diminta revisi."
            : isRevision
            ? "Tim kurator memberikan catatan revisi pada berkas verifikasi profil Anda. Buka halaman verifikasi untuk memperbarui bukti pendukung."
            : "Unggah bukti identitas dan akun in-game melalui jalur verifikasi satu pintu. Lencana Emas membuka kenaikan tier kartu ke Elite 24K Gold dan Legend Carbon.",
          points: [
            "Bukti verifikasi tersimpan privat dan tidak pernah dipublikasikan",
            "Memvalidasi nomor ESPORT ID untuk turnamen Tier 1 sampai 4",
            "Syarat utama membuka kenaikan tier Elite dan Legend",
          ],
          ctaLabel: isVerified
            ? "Cek Keaslian QR Publik"
            : isPending
            ? "Status: Menunggu Verifikasi"
            : isRevision
            ? "Perbaiki Berkas Verifikasi"
            : "Ajukan Verifikasi Emas",
          ctaHref: isVerified ? "/verify" : `/me/verification${activeProfileQuery}`,
          secondaryLabel: isVerified ? "Standar Verifikasi" : "Cek Keaslian QR",
          secondaryHref: isVerified ? "/verification-standard" : "/verify",
          isCompleted: isVerified,
        },
        {
          num: "03",
          title: "Hubungkan ke Tim & Ekosistem",
          headline: "Perluas koneksi dua arah lintas 8 entitas Ranah Minang",
          description:
            "Gabung roster Tim, terhubung dengan Pelatih, daftar di Komunitas, UKM Kampus, atau Ekskul Sekolah secara dua arah agar tampil di kartu dan profil publik Anda.",
          points: [
            "Validasi dua arah agar seluruh afiliasi roster tercatat akurat",
            "Rating Tim otomatis tersinkronisasi dari kekuatan roster Atlet aktif",
            "Kelola undangan masuk dan relasi organisasi dari satu hub",
          ],
          ctaLabel: "Buka Hub Ekosistem",
          ctaHref: `/me/ecosystem${activeProfileQuery}`,
          secondaryLabel: "Peta 19 Wilayah",
          secondaryHref: "/regions",
        },
        {
          num: "04",
          title: "Ikut Turnamen & Naikkan OVR",
          headline: "Bertanding di turnamen resmi EO untuk menaikkan OVR ESBR",
          description:
            "Ikuti turnamen Solo maupun Tim dari Event Organizer terdaftar. Setiap hasil laga ber-rating langsung mengalkulasi ulang OVR 4 pilar (MEC 40%, PRF 30%, MAC 20%, MNT 10%).",
          points: [
            "Rumus OVR 4 Pilar: (Mech x 0,4) + (Perf x 0,3) + (Macro x 0,2) + (Mental x 0,1)",
            "Progres menang seimbang tanpa penalti drop ekstrem dari satu laga",
            "Pantau posisi Anda pada papan peringkat live Sumatera Barat",
          ],
          ctaLabel: "Pantau Peringkat ESBR",
          ctaHref: "/leaderboard",
          secondaryLabel: "Pelajari Rumus ESBR V2",
          secondaryHref: "/rating-rules",
        },
      ];
    }

    if (isProfilelessAuthenticated) {
      return [
        {
          ...GUEST_JOURNEY_STEPS[0],
          title: "Lengkapi Kartu ESPORT ID",
          headline: "Akun Anda sudah aktif, pahami alur kartu sebelum terbit",
          description:
            "Anda sudah berhasil masuk ke akun ESPORT SUMBAR. Pelajari struktur 8 entitas, privasi data, dan aturan verifikasi sebelum menerbitkan kartu kolektor Marawa Monolith.",
          ctaLabel: "Pelajari Panduan Lengkap",
          ctaHref: "/how-it-works",
          secondaryLabel: "Cek Keaslian Kartu QR",
          secondaryHref: "/verify",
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
    "Platform pendataan resmi 8 entitas esport Sumatera Barat: kartu kolektor Marawa Monolith, turnamen Event Organizer, dan sistem rating OVR yang saling terhubung.";

  const leadArticle = articles[0] ?? null;
  const secondaryArticles = articles.slice(1, 5);

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans overflow-x-clip">
      <Navbar />

      <main className="flex-1 pb-16 lg:pb-0">
        {/* ================================================================ */}
        {/* BAND 1: ARENA OBSIDIAN HERO (#0B0C10)                            */}
        {/* Auth-aware member status bar + architectural buttons + metrics   */}
        {/* ================================================================ */}
        <section className="relative bg-[#0B0C10] pt-10 sm:pt-14 pb-14 lg:pb-20 overflow-hidden">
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
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
              {/* LEFT 6 COLS: Bold Editorial Headline + Auth-Aware Actions + Divided Metric Strip */}
              <div className="lg:col-span-6 flex flex-col gap-6">
                {/* Case 1: Logged-In WITH Profile Status Bar */}
                {isRegisteredMember && activeProfile && (
                  <div className="border-l-2 border-[#D8A93A] pl-3.5 py-0.5 flex flex-col gap-1.5">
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
                  <div className="border-l-2 border-[#D91147] pl-3.5 py-1 flex flex-col gap-1">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#FF4D79] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                      Status Akun Aktif
                    </span>
                    <p className="text-xs sm:text-sm text-[#F7F6F2] leading-snug drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                      {`Akun Anda sudah aktif${
                        viewerEmail ? ` (${viewerEmail})` : ""
                      }. Lengkapi data kartu untuk menerbitkan ESPORT ID Anda.`}
                    </p>
                  </div>
                )}

                <h1 className="font-heading text-[44px] sm:text-[58px] lg:text-[68px] font-black uppercase tracking-tight leading-[0.94] text-[#F7F6F2] drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                  IDENTITAS &amp; RATING RESMI{" "}
                  <span className="text-[#D8A93A]">ESPORT SUMBAR</span>
                </h1>

                <p className="text-sm sm:text-base text-[#C4C8D4] leading-relaxed max-w-xl drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                  {heroSubtitle}
                </p>

                {/* Primary & Secondary Architectural Actions (Exactly 2 Distinct CTAs) */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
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
                <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-white/12 pt-6 mt-2 gap-y-5">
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
                        className={`font-heading text-3xl sm:text-4xl font-black tabular-nums leading-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] ${item.color}`}
                      >
                        {item.val}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#A8ABB6] mt-1.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* RIGHT 6 COLS: Physical Marawa Monolith Dual Card Stage */}
              <div className="lg:col-span-6 flex flex-col items-center justify-center">
                <div className="relative w-full max-w-[540px] min-h-[400px] sm:min-h-[430px] flex items-center justify-center">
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

                <p className="mt-4 font-mono text-[11px] text-[#A8ABB6] text-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                  Klik kartu untuk membalik dan melihat QR verifikasi resmi ESPORT ID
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
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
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
          className="bg-[#F3F0E8] text-[#111216] py-16 sm:py-22 border-b border-[#111216]/12"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-16">
            {/* 2A. INTERACTIVE 4-STEP END-TO-END GUIDED FLOW (AUTH-AWARE) */}
            <RevealBlock>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#111216]/15">
                <div>
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#B80D3B]">
                    {isRegisteredMember ? "Progres Anggota Aktif" : "Panduan Terstruktur"}
                  </span>
                  <h2 className="font-heading text-3xl sm:text-5xl font-black uppercase tracking-tight leading-[0.98] text-[#111216] mt-1">
                    {isRegisteredMember
                      ? "PROGRES EKOSISTEM ANDA"
                      : "ALUR RESMI: DARI DAFTAR HINGGA PAPAN PERINGKAT"}
                  </h2>
                </div>
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-[#111216]/20 bg-[#FAF9F5] font-mono text-xs font-bold uppercase tracking-wider text-[#111216] shrink-0">
                  {isRegisteredMember
                    ? `Progres Aktif · ${completedStepsCount}/4 Tahap`
                    : isProfilelessAuthenticated
                    ? "Tahap 1 dari 4"
                    : "4 Tahap Resmi"}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 pt-8 items-start">
                {/* Left 5 Cols: Open Borderless 4-Step Interactive Selector List */}
                <div
                  role="tablist"
                  aria-label="4 Tahap Alur Resmi ESPORT SUMBAR"
                  className="lg:col-span-5 flex flex-col divide-y divide-[#111216]/14 border-b border-[#111216]/14"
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
                        className={`relative w-full text-left py-4 sm:py-5 pl-4 pr-2 flex items-center justify-between gap-3 transition-colors cursor-pointer min-h-[52px] ${
                          isActive
                            ? "text-[#111216]"
                            : "text-[#4E5260] hover:text-[#111216]"
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="journey-active-rail"
                            aria-hidden="true"
                            className="absolute left-0 top-3 bottom-3 w-[3px] bg-[#D91147]"
                            transition={{ type: "spring", stiffness: 420, damping: 34 }}
                          />
                        )}
                        <div className="flex items-center gap-4 min-w-0">
                          <span
                            className={`font-mono text-sm font-bold tabular-nums shrink-0 ${
                              isActive ? "text-[#B80D3B]" : "text-[#666A78]"
                            }`}
                          >
                            {st.num}
                          </span>
                          <span
                            className={`font-heading text-xl sm:text-2xl uppercase tracking-tight truncate ${
                              isActive ? "font-black" : "font-bold"
                            }`}
                          >
                            {st.title}
                          </span>
                        </div>
                        {st.isCompleted && (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-[#146C43] shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Selesai</span>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Right 7 Cols: Live Editorial Stage for Active Step (ZERO Box Container) */}
                <div className="lg:col-span-7 relative min-h-[260px]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${activeStep.num}-${isRegisteredMember ? "m" : "g"}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="flex flex-col gap-5"
                    >
                      <div className="flex items-start justify-between gap-6">
                        <div className="max-w-xl">
                          <h3 className="font-heading text-2xl sm:text-4xl font-black uppercase tracking-tight leading-[1.04] text-[#111216]">
                            {activeStep.headline}
                          </h3>
                          <p className="text-sm sm:text-base text-[#4E5260] leading-relaxed mt-3">
                            {activeStep.description}
                          </p>
                        </div>

                        <span
                          aria-hidden="true"
                          className="hidden sm:block font-heading text-[84px] font-black leading-none text-[#111216]/[0.10] select-none shrink-0 tabular-nums"
                        >
                          {activeStep.num}
                        </span>
                      </div>

                      <ul className="flex flex-col divide-y divide-[#111216]/12 border-y border-[#111216]/12">
                        {activeStep.points.map((pt, i) => (
                          <li
                            key={pt}
                            className="py-3 text-xs sm:text-sm text-[#111216] font-medium flex items-baseline gap-3"
                          >
                            <span className="font-mono text-[11px] font-bold text-[#B80D3B] shrink-0">
                              0{i + 1}
                            </span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="flex flex-wrap items-center gap-4 pt-1">
                        <Link href={activeStep.ctaHref} className="btn-v5-primary text-xs sm:text-sm">
                          <span>{activeStep.ctaLabel}</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </Link>
                        <Link
                          href={activeStep.secondaryHref}
                          className="link-editorial text-xs sm:text-sm text-[#111216] hover:text-[#B80D3B]"
                        >
                          {activeStep.secondaryLabel}
                        </Link>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </RevealBlock>

            {/* 2B. 8 PERAN EKOSISTEM: HORIZONTAL SLIDING-UNDERLINE EXPLORER (ZERO 8 BOXES) */}
            <RevealBlock className="pt-10 border-t border-[#111216]/15">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
                <div>
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#8A6208]">
                    8 Pilar Terhubung
                  </span>
                  <h2 className="font-heading text-2xl sm:text-4xl font-black uppercase tracking-tight text-[#111216] mt-0.5">
                    PILIH PERAN ANDA DI EKOSISTEM SUMBAR
                  </h2>
                </div>
                <span className="text-xs font-medium text-[#4E5260]">
                  Satu ekosistem terhubung dua arah lintas 19 kota dan kabupaten
                </span>
              </div>

              {/* Sliding Underline Architectural Role Bar */}
              <div
                role="tablist"
                aria-label="8 Peran Ekosistem ESPORT SUMBAR"
                className="flex items-center gap-5 sm:gap-7 overflow-x-auto scrollbar-none border-b border-[#111216]/15"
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
                      className={`relative pb-3.5 pt-1 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer min-h-[44px] flex items-center ${
                        active
                          ? "text-[#111216]"
                          : "text-[#4E5260] hover:text-[#111216]"
                      }`}
                    >
                      <span>{role.label}</span>
                      {active && (
                        <motion.span
                          layoutId="home-role-underline"
                          aria-hidden="true"
                          className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#D91147]"
                          transition={{ type: "spring", stiffness: 440, damping: 34 }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Open Split Detail for Selected Role */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeRole.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-7 items-start"
                >
                  <div className="lg:col-span-6 flex flex-col gap-3">
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#B80D3B]">
                      {activeRole.tagline}
                    </span>
                    <h3 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216] leading-tight">
                      {activeRole.label} ESPORT SUMBAR
                    </h3>
                    <p className="text-sm sm:text-base text-[#4E5260] leading-relaxed">
                      {activeRole.summary}
                    </p>
                    <div className="flex flex-wrap items-center gap-4 pt-3">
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
                  </div>

                  <div className="lg:col-span-6 flex flex-col divide-y divide-[#111216]/12 border-t lg:border-t-0 lg:border-l border-[#111216]/14 lg:pl-8">
                    {activeRole.highlights.map((item, idx) => (
                      <div key={item} className="py-3.5 flex items-baseline gap-3.5">
                        <span className="font-mono text-xs font-bold text-[#8A6208] shrink-0">
                          0{idx + 1}
                        </span>
                        <p className="text-sm font-semibold text-[#111216] leading-snug">{item}</p>
                      </div>
                    ))}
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
        <section className="bg-[#13151C] text-[#F7F6F2] py-16 sm:py-20 border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <RevealBlock className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-0">
              {/* LEFT 7 COLS: TURNAMEN AKTIF (Open Hairline Schedule Rows) */}
              <div className="lg:col-span-7 lg:pr-10 flex flex-col gap-6">
                <div className="flex items-end justify-between gap-4 pb-4 border-b border-white/12">
                  <div>
                    <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                      Sirkuit Kompetisi
                    </span>
                    <h2 className="font-heading text-3xl sm:text-4xl font-black uppercase text-[#F7F6F2] mt-0.5">
                      TURNAMEN AKTIF
                    </h2>
                  </div>
                  <Link
                    href="/tournaments"
                    className="link-editorial text-xs font-bold text-[#F7F6F2] hover:text-[#D8A93A]"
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
                          className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.025] px-2 -mx-2 transition-colors"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-5 min-w-0">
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
                  <div className="py-6 flex flex-col gap-4">
                    <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase text-[#D8A93A]">
                      <Trophy className="w-4 h-4" aria-hidden="true" />
                      <span>Pendaftaran Event Organizer Terbuka</span>
                    </div>
                    <h3 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#F7F6F2] leading-tight">
                      Selenggarakan Turnamen Esport Pertama Anda di Sumatera Barat
                    </h3>
                    <p className="text-sm text-[#A8ABB6] leading-relaxed max-w-xl">
                      Aktifkan profil Event Organizer, susun klasifikasi turnamen lengkap dari Tier
                      1 sampai 4, buka registrasi tim atau solo, dan perbarui OVR peserta secara
                      otomatis dari skor pertandingan.
                    </p>
                    <div className="flex flex-wrap items-center gap-4 pt-2">
                      <Link
                        href={
                          hasOrganizerProfile
                            ? "/me/organizer"
                            : "/onboarding?mode=org&type=organizer"
                        }
                        className="btn-v5-primary text-xs sm:text-sm"
                      >
                        <span>
                          {hasOrganizerProfile
                            ? "Buka Workspace EO & Buat Event"
                            : isAuthenticated
                            ? "Ajukan Profil Event Organizer"
                            : "Daftar Jadi EO & Buat Event"}
                        </span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* RIGHT 5 COLS: TOP OVR PERINGKAT (Crisp Borderless Standings Table + Special Card Badge) */}
              <div className="lg:col-span-5 lg:pl-10 lg:border-l lg:border-white/10 flex flex-col gap-6">
                <div className="flex items-end justify-between gap-4 pb-4 border-b border-white/12">
                  <div>
                    <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                      ESBR V2 Live
                    </span>
                    <h2 className="font-heading text-3xl sm:text-4xl font-black uppercase text-[#F7F6F2] mt-0.5">
                      TOP OVR PERINGKAT
                    </h2>
                  </div>
                  <Link
                    href="/leaderboard"
                    className="link-editorial text-xs font-bold text-[#F7F6F2] hover:text-[#D8A93A]"
                  >
                    <span>Klasemen Lengkap</span>
                  </Link>
                </div>

                {topRatedPlayers.length === 0 ? (
                  <p className="text-sm text-[#A8ABB6] py-6">
                    Klasemen OVR muncul otomatis setelah atlet terdaftar dan bertanding pada
                    turnamen ber-rating.
                  </p>
                ) : (
                  <div className="flex flex-col divide-y divide-white/10">
                    {topRatedPlayers.slice(0, 5).map((p) => {
                      const specialMeta = getSpecialCardMeta((p as any).specialCardType);
                      return (
                        <Link
                          key={p.profileId}
                          href={`/${p.entityType}/${p.slug}`}
                          className="py-3.5 px-2 -mx-2 hover:bg-white/[0.03] flex items-center justify-between gap-3 transition-colors group"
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
                    <span>Pelajari Rumus Player, Tim &amp; Coach Rating</span>
                  </Link>
                </div>
              </div>
            </RevealBlock>
          </div>
        </section>

        {/* STANDARD MID-PAGE AD SLOT (Shows active ad or non-clickable SPACE AVAILABLE) */}
        <div className="bg-[#0B0C10] border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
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
          className="relative overflow-hidden bg-[#0B0C10] text-[#F7F6F2] py-16 sm:py-20 border-b border-white/10 scroll-mt-16"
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
        <section className="bg-[#14161D] text-[#F7F6F2] py-16 sm:py-20 border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <RevealBlock>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/12">
                <div>
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                    Direktori Live Marawa Monolith
                  </span>
                  <h2 className="font-heading text-3xl sm:text-4xl font-black uppercase text-[#F7F6F2] mt-0.5">
                    PROFIL TERDAFTAR SUMATERA BARAT
                  </h2>
                </div>
                <Link
                  href="/explore"
                  className="link-editorial text-xs sm:text-sm text-[#F7F6F2] hover:text-[#D8A93A]"
                >
                  <span>Jelajahi Semua Profil</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>

              {/* Clean Sliding-Underline Game Filter Bar (Zero Pill Soup) */}
              <div className="flex items-center gap-6 overflow-x-auto scrollbar-none border-b border-white/10 mb-10">
                <button
                  type="button"
                  onClick={() => setSelectedGame("all")}
                  className={`relative py-3.5 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer min-h-[44px] ${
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
                      className={`relative py-3.5 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer min-h-[44px] ${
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
                <div className="py-12 border-y border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-sm text-[#A8ABB6]">
                    Belum ada profil terdaftar pada filter cabang game ini.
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
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 justify-items-center">
                  {filteredCards.slice(0, 8).map(({ profile, card }) => (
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
        {/* Editorial Magazine Dispatch (Lead + Index) + Auth-Aware CTA Band */}
        {/* ================================================================ */}
        <section className="bg-[#F3F0E8] text-[#111216] py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-16">
            {leadArticle && (
              <RevealBlock>
                <div className="flex items-end justify-between gap-4 pb-5 border-b border-[#111216]/15 mb-8">
                  <div>
                    <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#B80D3B]">
                      Liputan Daerah
                    </span>
                    <h2 className="font-heading text-3xl sm:text-4xl font-black uppercase text-[#111216] mt-0.5">
                      WARTA &amp; AGENDA ESPORT SUMBAR
                    </h2>
                  </div>
                  <Link
                    href="/news"
                    className="link-editorial text-xs sm:text-sm text-[#111216] hover:text-[#B80D3B]"
                  >
                    <span>Semua Berita</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>

                {/* Editorial Asymmetric Split: 1 Media-Aware Lead Story + Borderless Headline Index */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                  <div className="lg:col-span-7 flex flex-col gap-4">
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

                    <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs font-bold uppercase">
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
                      <span className="text-[#111216]/30">/</span>
                      <span className="text-[#4E5260]">
                        {new Date(leadArticle.publishedAt).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                          timeZone: "Asia/Jakarta",
                        })}
                      </span>
                    </div>

                    <Link href={`/news/${leadArticle.slug}`} className="group flex flex-col gap-2">
                      <h3 className="font-heading text-3xl sm:text-4xl font-black uppercase tracking-tight leading-[1.03] text-[#111216] group-hover:text-[#B80D3B] transition-colors">
                        {leadArticle.title}
                      </h3>
                      {leadArticle.summary && (
                        <p className="text-sm sm:text-base text-[#4E5260] leading-relaxed max-w-2xl">
                          {leadArticle.summary}
                        </p>
                      )}
                      <span className="link-editorial text-xs font-bold text-[#111216] w-fit mt-1">
                        {leadArticle.mediaType === "youtube"
                          ? "Buka Detail Video"
                          : leadArticle.mediaType === "instagram"
                          ? "Lihat Postingan Lengkap"
                          : "Baca Selengkapnya"}
                      </span>
                    </Link>
                  </div>

                  <div className="lg:col-span-5 flex flex-col divide-y divide-[#111216]/14 border-t lg:border-t-0 lg:border-l border-[#111216]/14 lg:pl-8">
                    {secondaryArticles.length > 0 ? (
                      secondaryArticles.map((art) => (
                        <Link
                          key={art.id}
                          href={`/news/${art.slug}`}
                          className="py-4 first:pt-0 flex flex-col gap-1.5 group"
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
                              {art.category} /{" "}
                              {new Date(art.publishedAt).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                                timeZone: "Asia/Jakarta",
                              })}
                            </span>
                          </div>
                          <h4 className="font-heading text-xl font-extrabold uppercase text-[#111216] group-hover:text-[#B80D3B] transition-colors leading-snug">
                            {art.title}
                          </h4>
                        </Link>
                      ))
                    ) : (
                      <div className="py-2 flex flex-col gap-2">
                        <span className="font-mono text-xs uppercase text-[#4E5260]">
                          Arsip Redaksi
                        </span>
                        <p className="text-sm text-[#4E5260] leading-relaxed">
                          Pantau pembaruan liga daerah, tayangan video turnamen, serta pengumuman
                          resmi dari Event Organizer terdaftar di 19 wilayah Sumatera Barat.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </RevealBlock>
            )}

            {/* CLOSING LAUNCH ACTION BAND (Zero Duplicate Destinations Across All Auth States) */}
            <div className="pt-12 border-t-2 border-[#111216] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-2xl">
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#B80D3B]">
                  {isRegisteredMember
                    ? "Eksplorasi Ekosistem"
                    : isProfilelessAuthenticated
                    ? "Kenali Ekosistem"
                    : "Mulai Sekarang"}
                </span>
                <h2 className="font-heading text-3xl sm:text-5xl font-black uppercase tracking-tight leading-[0.98] text-[#111216] mt-1">
                  {isRegisteredMember
                    ? "JELAJAHI DIREKTORI 8 ENTITAS & PERINGKAT ESBR"
                    : isProfilelessAuthenticated
                    ? "LIHAT DIREKTORI AKTIF & KLASEMEN SUMATERA BARAT"
                    : "TERBITKAN KARTU MARAWA & MASUK PERINGKAT SUMBAR"}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {isRegisteredMember ? (
                  <>
                    <Link href="/explore" className="btn-v5-primary text-xs sm:text-sm">
                      <span>Jelajahi Direktori Sumbar</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    <Link href="/leaderboard" className="btn-v5-outline-light text-xs sm:text-sm">
                      <span>Papan Peringkat ESBR</span>
                    </Link>
                  </>
                ) : isProfilelessAuthenticated ? (
                  <>
                    <Link href="/explore" className="btn-v5-primary text-xs sm:text-sm">
                      <span>Jelajahi Ekosistem Dulu</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    <Link href="/leaderboard" className="btn-v5-outline-light text-xs sm:text-sm">
                      <span>Papan Peringkat ESBR</span>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href="/register" className="btn-v5-primary text-xs sm:text-sm">
                      <span>Daftar &amp; Buat Kartu</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    <Link href="/explore" className="btn-v5-outline-light text-xs sm:text-sm">
                      <span>Jelajahi Direktori</span>
                    </Link>
                  </>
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
