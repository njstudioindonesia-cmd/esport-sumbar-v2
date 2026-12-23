import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import { EsportCard } from "@/components/card/EsportCard";
import { getGenreLabel } from "@/data/games";
import { getGameByIdOrSlug } from "@/lib/services/games";
import { getPublicProfilesList } from "@/lib/services/public-profiles";
import { listPublicTournaments } from "@/lib/services/tournaments";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";
import { safeAsync } from "@/lib/resilience/safe-async";
import { TOURNAMENT_TIER_CONFIG } from "@esport-sumbar/domain";
import { ArrowLeft, Trophy, Users, ArrowRight, ChevronRight, Calendar } from "lucide-react";

export const instant = false;

interface GameDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: GameDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const game = await getGameByIdOrSlug(slug);
  if (!game) {
    return {
      title: "Game Tidak Ditemukan",
      robots: { index: false, follow: false },
    };
  }

  const title = `${game.name} (${game.shortName}) - Cabang Game`;
  const description = `Panduan cabang game kompetitif ${game.name}: aturan posisi peran, pembagian tier rank, profil terdaftar, dan turnamen daerah Sumatera Barat.`;

  return {
    title,
    description,
    alternates: {
      canonical: `/games/${game.slug}`,
    },
    openGraph: {
      title,
      description,
      url: `/games/${game.slug}`,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function GameDetailPage({ params }: GameDetailPageProps) {
  const { slug } = await params;
  const game = await getGameByIdOrSlug(slug);

  if (!game) {
    notFound();
  }

  const [profilesResult, gameTournaments] = await Promise.all([
    safeAsync(
      () => getPublicProfilesList({ gameId: game.id, limit: 8 }),
      { profiles: [], total: 0, page: 1, limit: 8, totalPages: 0 },
      "GameDetail.profiles",
      4500
    ),
    safeAsync(
      () => listPublicTournaments({ gameId: game.id, limit: 4 }),
      [],
      "GameDetail.tournaments",
      4500
    ),
  ]);

  const exploreGameHref = `/explore?game=${encodeURIComponent(game.name)}`;

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 pb-16 lg:pb-0">
        {/* Band 1: Arena Obsidian Masthead */}
        <section className="bg-[#0B0C10] border-b border-white/12 py-10 sm:py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-8 text-xs font-mono text-[#8B8F9C]">
              <nav aria-label="Navigasi halaman" className="flex items-center gap-2">
                <Link href="/" className="hover:text-[#F7F6F2] transition-colors">
                  Beranda
                </Link>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                <Link href="/games" className="hover:text-[#F7F6F2] transition-colors">
                  Katalog Game
                </Link>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="text-[#D8A93A] font-bold">{game.name}</span>
              </nav>

              <Link
                href="/games"
                className="inline-flex items-center gap-1.5 text-[#A8ABB6] hover:text-[#F7F6F2] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kembali ke Katalog</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono uppercase tracking-widest mb-3">
              <span className="text-[#FF4D79] font-bold">{getGenreLabel(game.genre)}</span>
              <span className="text-[#8B8F9C]">/</span>
              <span className="text-[#D8A93A] font-bold">
                {game.shortName} · Kompetitif Aktif
              </span>
            </div>

            <h1 className="font-heading text-4xl sm:text-6xl font-black uppercase tracking-tight text-[#F7F6F2] leading-[0.95]">
              {game.name}
            </h1>

            <p className="text-sm sm:text-base text-[#A8ABB6] max-w-2xl leading-relaxed mt-4">
              Kategori kompetitif {game.category || getGenreLabel(game.genre)} yang terintegrasi
              penuh dengan kartu digital ESPORT ID, validasi roster tim, dan peringkat ESBR Sumatera
              Barat.
            </p>

            {/* Divided Hairline Metadata & Real Live Stats Strip */}
            <div className="mt-8 pt-6 border-t border-white/12 grid grid-cols-2 sm:grid-cols-5 gap-y-5 sm:divide-x sm:divide-white/12">
              <div className="pr-4">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#8B8F9C] block">
                  Publisher
                </span>
                <span className="font-heading text-lg font-bold text-[#F7F6F2] mt-1 block truncate">
                  {game.publisher || "ESPORT SUMBAR"}
                </span>
              </div>
              <div className="sm:px-4">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#8B8F9C] block">
                  Kategori
                </span>
                <span className="font-heading text-lg font-bold text-[#F7F6F2] mt-1 block truncate">
                  {game.category || getGenreLabel(game.genre)}
                </span>
              </div>
              <div className="pr-4 sm:px-4">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#8B8F9C] block">
                  Platform
                </span>
                <span className="font-heading text-lg font-bold text-[#D8A93A] mt-1 block capitalize">
                  {game.platform}
                </span>
              </div>
              <div className="sm:px-4">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#8B8F9C] block">
                  Profil Terdata
                </span>
                <span className="font-heading text-2xl font-black text-[#F7F6F2] tabular-nums mt-0.5 block">
                  {profilesResult.total}
                </span>
              </div>
              <div className="col-span-2 sm:col-span-1 sm:pl-4">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#8B8F9C] block">
                  Turnamen
                </span>
                <span className="font-heading text-2xl font-black text-[#D8A93A] tabular-nums mt-0.5 block">
                  {gameTournaments.length}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Band 2: Warm Editorial Stone Open Specs & Tournaments */}
        <section className="bg-[#F3F0E8] text-[#111216] py-12 sm:py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-14">
            {/* Roles & Positions Breakdown */}
            {game.roles && game.roles.length > 0 && (
              <RevealBlock>
                <div>
                  <div className="flex items-center gap-2.5 pb-4 border-b-2 border-[#111216] mb-6">
                    <Users className="w-5 h-5 text-[#B80D3B]" aria-hidden="true" />
                    <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#111216]">
                      Divisi Role &amp; Posisi Pertandingan
                    </h2>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 border-b border-[#111216]/14">
                    {game.roles.map((role, idx) => (
                      <div
                        key={role}
                        className="py-5 px-3 border-t border-[#111216]/14 sm:border-r sm:last:border-r-0 flex flex-col gap-1"
                      >
                        <span className="font-mono text-[11px] font-bold text-[#B80D3B] tabular-nums">
                          ROLE {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="font-heading text-xl font-black uppercase text-[#111216]">
                          {role}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </RevealBlock>
            )}

            {/* Rank Tiers Ladder */}
            {game.ranks && game.ranks.length > 0 && (
              <RevealBlock delay={0.08}>
                <div>
                  <div className="flex items-center gap-2.5 pb-4 border-b-2 border-[#111216] mb-6">
                    <Trophy className="w-5 h-5 text-[#8A6208]" aria-hidden="true" />
                    <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#111216]">
                      Tangga Rank Tier Kompetitif
                    </h2>
                  </div>

                  <ol className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 divide-y divide-[#111216]/12 border-b border-[#111216]/12">
                    {game.ranks.map((rank, idx) => (
                      <li
                        key={rank}
                        className="py-3.5 px-2 flex items-baseline gap-3 text-sm"
                      >
                        <span className="font-mono text-xs font-bold text-[#8A6208] tabular-nums w-7 shrink-0">
                          {String(idx + 1).padStart(2, "0")}.
                        </span>
                        <span className="font-heading text-lg font-bold uppercase text-[#111216]">
                          {rank}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </RevealBlock>
            )}

            {/* Live Tournaments for This Game */}
            <RevealBlock delay={0.12}>
              <div>
                <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b-2 border-[#111216] mb-4">
                  <div className="flex items-center gap-2.5">
                    <Calendar className="w-5 h-5 text-[#B80D3B]" aria-hidden="true" />
                    <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#111216]">
                      Turnamen Cabang {game.shortName || game.name}
                    </h2>
                  </div>
                  <Link
                    href="/tournaments"
                    className="link-editorial text-xs font-bold text-[#111216] hover:text-[#B80D3B]"
                  >
                    <span>Semua Turnamen</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {gameTournaments.length === 0 ? (
                  <p className="py-5 text-sm text-[#4E5260] border-b border-[#111216]/14">
                    Belum ada jadwal turnamen aktif untuk cabang {game.name}. Event Organizer
                    terdaftar dapat langsung menerbitkan turnamen cabang ini dari Workspace EO.
                  </p>
                ) : (
                  <div className="divide-y divide-[#111216]/14 border-b border-[#111216]/14">
                    {gameTournaments.map((t) => {
                      const tierSpec =
                        TOURNAMENT_TIER_CONFIG[t.tier] || TOURNAMENT_TIER_CONFIG.unrated;
                      return (
                        <div
                          key={t.id}
                          className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase text-[#4E5260]">
                              <span className="font-bold text-[#8A6208]">
                                {tierSpec.shortLabel}
                              </span>
                              <span>/</span>
                              <span>{t.regionName}</span>
                              <span>/</span>
                              <span>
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
                              className="font-heading text-xl font-black uppercase text-[#111216] hover:text-[#B80D3B] transition-colors block truncate mt-0.5"
                            >
                              {t.title}
                            </Link>
                          </div>

                          <div className="flex items-center gap-4 shrink-0">
                            <span className="font-mono text-xs font-bold text-[#111216] tabular-nums">
                              {t.registeredCount}/{t.maxParticipants} Slot
                            </span>
                            <Link
                              href={`/tournaments/${t.slug}`}
                              className="btn-v5-primary text-xs py-2 px-4"
                            >
                              Detail
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </RevealBlock>
          </div>
        </section>

        {/* Band 2.5: Registered Profiles in This Game (Obsidian Showcase) */}
        <section className="bg-[#0B0C10] text-[#F7F6F2] border-t border-white/12 py-12 sm:py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b border-white/12 mb-8">
              <div>
                <span className="font-mono text-xs uppercase tracking-widest text-[#D8A93A] font-bold">
                  Direktori Live {game.shortName}
                </span>
                <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#F7F6F2] mt-1">
                  Profil Terdaftar ({profilesResult.total})
                </h2>
              </div>
              <Link
                href={exploreGameHref}
                className="link-editorial text-xs font-bold text-[#F7F6F2] hover:text-[#D8A93A]"
              >
                <span>Lihat di Jelajah</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            {profilesResult.profiles.length === 0 ? (
              <div className="py-8 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-sm text-[#A8ABB6] max-w-xl">
                  Belum ada profil publik terdaftar pada cabang {game.name}. Jadilah atlet, tim,
                  atau komunitas pertama yang menerbitkan kartu ESPORT ID untuk cabang ini.
                </p>
                <Link href="/onboarding" className="btn-v5-primary text-xs shrink-0 w-fit">
                  <span>Daftar Sekarang</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 justify-items-center">
                {profilesResult.profiles.slice(0, 6).map((profile) => {
                  const card = mapProfileToCardVariantItem(profile);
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
                        className="w-full py-2 border-b border-white/15 hover:border-[#D8A93A] text-xs font-bold text-[#F7F6F2] hover:text-[#D8A93A] flex items-center justify-between transition-colors min-h-[44px]"
                      >
                        <span className="truncate">{profile.ign || profile.displayName}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Band 3: Graphite Launch CTA Strip */}
        <section className="bg-[#13151C] border-t border-white/12 py-12">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <span className="font-mono text-xs uppercase tracking-widest text-[#D8A93A] font-bold">
                Ekosistem {game.shortName || game.name}
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#F7F6F2] mt-1">
                Mulai Karier Atlet di Cabang {game.shortName || game.name}
              </h2>
              <p className="text-sm text-[#A8ABB6] mt-1.5 max-w-xl">
                Daftarkan kartu digital ESPORT ID Anda atau jelajahi atlet dan tim terdata di
                cabang ini.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/onboarding"
                className="btn-v5-primary text-xs uppercase tracking-wider"
              >
                <span>Buat Kartu Atlet</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                href={exploreGameHref}
                className="btn-v5-outline-dark text-xs uppercase tracking-wider"
              >
                Cari Atlet
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
