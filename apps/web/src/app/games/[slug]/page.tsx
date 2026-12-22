import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import { findGameByIdOrSlug, getGenreLabel } from "@/data/games";
import { ArrowLeft, Trophy, Users, ArrowRight, ChevronRight } from "lucide-react";

export const instant = false;

interface GameDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: GameDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const game = findGameByIdOrSlug(slug);
  if (!game) return { title: "Game Tidak Ditemukan | ESPORT SUMBAR" };

  return {
    title: `${game.name} (${game.shortName}) | Cabang Game ESPORT SUMBAR`,
    description: `Panduan cabang game kompetitif ${game.name}: aturan posisi peran, pembagian tier rank, dan turnamen daerah Sumatera Barat.`,
  };
}

export default async function GameDetailPage({ params }: GameDetailPageProps) {
  const { slug } = await params;
  const game = findGameByIdOrSlug(slug);

  if (!game) {
    notFound();
  }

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
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Katalog</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono uppercase tracking-widest mb-3">
              <span className="text-[#FF4D79] font-bold">{getGenreLabel(game.genre)}</span>
              <span className="text-[#8B8F9C]">/</span>
              <span className="text-[#D8A93A] font-bold">Kompetitif Aktif</span>
            </div>

            <h1 className="font-heading text-4xl sm:text-6xl font-black uppercase tracking-tight text-[#F7F6F2] leading-[0.95]">
              {game.name}
            </h1>

            <p className="text-sm sm:text-base text-[#A8ABB6] max-w-2xl leading-relaxed mt-4">
              Kategori kompetitif {game.category || game.genre} yang terintegrasi penuh dengan
              kartu digital ESPORT ID, validasi roster tim, dan peringkat ESBR Sumatera Barat.
            </p>

            {/* Divided Hairline Metadata Strip */}
            <div className="mt-8 pt-6 border-t border-white/12 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/12">
              <div className="pb-4 sm:pb-0 sm:pr-6">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#8B8F9C] block">
                  Publisher
                </span>
                <span className="font-heading text-xl font-bold text-[#F7F6F2] mt-1 block">
                  {game.publisher || "Penerbit Terdaftar"}
                </span>
              </div>
              <div className="py-4 sm:py-0 sm:px-6">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#8B8F9C] block">
                  Kategori
                </span>
                <span className="font-heading text-xl font-bold text-[#F7F6F2] mt-1 block">
                  {game.category || getGenreLabel(game.genre)}
                </span>
              </div>
              <div className="pt-4 sm:pt-0 sm:pl-6">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#8B8F9C] block">
                  Platform
                </span>
                <span className="font-heading text-xl font-bold text-[#D8A93A] mt-1 block capitalize">
                  {game.platform}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Band 2: Warm Editorial Stone Open Specs */}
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
                href="/me/profile/new"
                className="btn-v5-primary text-xs uppercase tracking-wider"
              >
                <span>Buat Kartu Atlet</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/explore"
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
