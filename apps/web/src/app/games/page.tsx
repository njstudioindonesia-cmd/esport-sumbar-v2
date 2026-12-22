import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import { OFFICIAL_GAMES, getGenreLabel } from "@/data/games";
import { createPublicServerClient } from "@/lib/supabase/server";
import { Gamepad2, ChevronRight, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Katalog Cabang Game Kompetitif",
  description:
    "Daftar cabang game kompetitif yang terintegrasi dalam ekosistem kartu digital dan pembinaan atlet ESPORT SUMBAR.",
};

export default async function GamesCatalogPage() {
  let displayGames = OFFICIAL_GAMES.filter((g) => g.isActive);

  try {
    const supabase = createPublicServerClient();
    const { data: dbGames } = await supabase
      .from("games")
      .select("id, slug, name, short_name, genre, platform, is_active")
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (dbGames && dbGames.length > 0) {
      displayGames = dbGames.map((dg: any) => {
        const staticMatch = OFFICIAL_GAMES.find(
          (g) =>
            g.id === dg.id ||
            g.slug === dg.slug ||
            g.name.toLowerCase() === dg.name.toLowerCase()
        );
        return {
          id: dg.id,
          slug: dg.slug || staticMatch?.slug || dg.id,
          name: dg.name,
          shortName: dg.short_name || staticMatch?.shortName || dg.name,
          genre: dg.genre || staticMatch?.genre || "Esport",
          platform: dg.platform || staticMatch?.platform || "Mobile / PC",
          publisher: staticMatch?.publisher || "ESPORT SUMBAR",
          category: staticMatch?.category || dg.genre || "Kompetitif",
          roles: staticMatch?.roles || [],
          isActive: true,
        } as any;
      });
    }
  } catch {
    // Fallback cleanly to OFFICIAL_GAMES if Supabase query fails
  }

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 pb-16 lg:pb-0">
        {/* Band 1: Arena Obsidian Editorial Masthead */}
        <section className="bg-[#0B0C10] border-b border-white/12 py-12 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav
              aria-label="Navigasi halaman"
              className="flex items-center gap-2 text-xs font-mono text-[#8B8F9C] mb-6"
            >
              <Link href="/" className="hover:text-[#F7F6F2] transition-colors">
                Beranda
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-[#D8A93A] font-bold">Katalog Game</span>
            </nav>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              <div className="lg:col-span-8">
                <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                  <Gamepad2 className="w-4 h-4" aria-hidden="true" />
                  <span>Katalog Cabang Game Resmi</span>
                </span>
                <h1 className="font-heading text-4xl sm:text-6xl font-black uppercase tracking-tight text-[#F7F6F2] mt-2 leading-[0.95]">
                  Cabang Game Kompetitif
                </h1>
                <p className="text-sm sm:text-base text-[#A8ABB6] max-w-2xl mt-4 leading-relaxed">
                  Daftar cabang game yang terintegrasi dalam kartu digital ESPORT ID, validasi
                  kecocokan roster tim, klasemen ESBR, dan turnamen resmi Sumatera Barat.
                </p>
              </div>

              <div className="lg:col-span-4 flex lg:justify-end">
                <div className="grid grid-cols-2 divide-x divide-white/12 border-t lg:border-t-0 border-white/12 pt-4 lg:pt-0 w-full lg:w-auto">
                  <div className="pr-6">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#8B8F9C] block">
                      Cabang Aktif
                    </span>
                    <span className="font-heading text-3xl font-black text-[#F7F6F2] tabular-nums">
                      {displayGames.length}
                    </span>
                  </div>
                  <div className="pl-6">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#8B8F9C] block">
                      Sistem Rating
                    </span>
                    <span className="font-heading text-3xl font-black text-[#D8A93A]">
                      ESBR
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Band 2: Warm Editorial Stone Hairline Game Index */}
        <section className="bg-[#F3F0E8] text-[#111216] py-12 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <RevealBlock>
              {/* Column Header Row (Desktop) */}
              <div className="hidden lg:grid lg:grid-cols-12 gap-4 pb-3 border-b-2 border-[#111216] text-[11px] font-mono font-bold uppercase tracking-widest text-[#4E5260]">
                <div className="col-span-1">No</div>
                <div className="col-span-4">Cabang Game &amp; Publisher</div>
                <div className="col-span-2">Genre / Platform</div>
                <div className="col-span-3">Divisi Role Utama</div>
                <div className="col-span-2 text-right">Akses</div>
              </div>

              <div className="divide-y divide-[#111216]/14 border-b border-[#111216]/14">
                {displayGames.map((game, idx) => (
                  <Link
                    key={game.id}
                    href={`/games/${game.slug}`}
                    className="group py-6 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:items-center hover:bg-[#111216]/[0.03] transition-colors px-2 -mx-2"
                  >
                    <div className="lg:col-span-1 flex items-center justify-between lg:block">
                      <span className="font-heading text-2xl font-black text-[#B80D3B] tabular-nums">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="lg:hidden font-mono text-[11px] uppercase text-[#4E5260]">
                        {game.platform}
                      </span>
                    </div>

                    <div className="lg:col-span-4">
                      <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216] group-hover:text-[#B80D3B] transition-colors leading-tight">
                        {game.name}
                      </h2>
                      <span className="text-xs font-mono text-[#8A6208] font-semibold mt-1 block">
                        {game.publisher}
                      </span>
                    </div>

                    <div className="lg:col-span-2 flex flex-wrap lg:flex-col gap-x-3 gap-y-0.5 text-xs font-mono">
                      <span className="font-bold text-[#111216] uppercase">
                        {getGenreLabel(game.genre)}
                      </span>
                      <span className="text-[#4E5260] uppercase">{game.platform}</span>
                    </div>

                    <div className="lg:col-span-3">
                      {game.roles && game.roles.length > 0 ? (
                        <p className="text-xs font-mono text-[#4E5260] leading-relaxed">
                          {game.roles.slice(0, 4).join(" / ")}
                          {game.roles.length > 4 ? ` +${game.roles.length - 4}` : ""}
                        </p>
                      ) : (
                        <span className="text-xs font-mono text-[#4E5260]">
                          Format Kompetitif Standar
                        </span>
                      )}
                    </div>

                    <div className="lg:col-span-2 flex lg:justify-end">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#111216] group-hover:text-[#B80D3B] transition-colors">
                        <span>Detail &amp; Roster</span>
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </RevealBlock>
          </div>
        </section>

        {/* Band 3: Graphite Action Strip */}
        <section className="bg-[#13151C] border-t border-white/12 py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <span className="font-mono text-xs uppercase tracking-widest text-[#D8A93A] font-bold">
                Mulai Karier Kompetitif
              </span>
              <h2 className="font-heading text-2xl sm:text-4xl font-black uppercase text-[#F7F6F2] mt-1">
                Terbitkan Kartu ESPORT ID Sesuai Cabang Anda
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link href="/register" className="btn-v5-primary text-xs uppercase tracking-wider">
                <span>Buat Kartu Sekarang</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/explore"
                className="btn-v5-outline-dark text-xs uppercase tracking-wider"
              >
                Jelajahi Atlet
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
