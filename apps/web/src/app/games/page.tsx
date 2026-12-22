import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { OFFICIAL_GAMES, getGenreLabel } from "@/data/games";
import { createPublicServerClient } from "@/lib/supabase/server";
import { Gamepad2, ChevronRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Katalog Cabang Game Kompetitif | ESPORT SUMBAR",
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
          (g) => g.id === dg.id || g.slug === dg.slug || g.name.toLowerCase() === dg.name.toLowerCase()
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
    <div className="min-h-screen bg-[#05051A] text-[#F5F7FF] flex flex-col">
      <Navbar />

      <main className="flex-1 py-10 pb-24 lg:pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-2 text-xs font-mono text-[#8E97B4] mb-6">
          <Link href="/" className="hover:text-white transition-colors">
            Beranda
          </Link>
          <span>/</span>
          <span className="text-white">Katalog Game</span>
        </div>

        <header className="mb-10">
          <span className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-widest text-[#FF4D79] mb-2">
            <Gamepad2 className="w-4 h-4" />
            <span>Katalog Cabang Game</span>
          </span>
          <h1 className="font-heading text-3xl sm:text-5xl font-bold uppercase tracking-tight text-white mb-3">
            Cabang Game Kompetitif
          </h1>
          <p className="text-sm sm:text-base text-[#8E97B4] max-w-2xl leading-relaxed">
            Daftar cabang game yang terintegrasi dalam kartu digital ESPORT ID, validasi kecocokan
            roster tim, dan direktori atlet Sumatera Barat.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayGames.map((game) => (
            <Link
              key={game.id}
              href={`/games/${game.slug}`}
              className="group p-6 rounded-2xl bg-[#0C0C26] border border-[#242456] hover:border-[#D91147]/70 flex flex-col justify-between transition-colors"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="px-2.5 py-1 rounded-lg bg-[#14143A] border border-[#242456] text-xs font-mono font-semibold text-[#FF4D79] uppercase">
                    {getGenreLabel(game.genre)}
                  </span>
                  <span className="text-xs font-mono text-[#8E97B4] uppercase">
                    {game.platform}
                  </span>
                </div>

                <h2 className="font-heading text-2xl font-bold text-white group-hover:text-[#FF4D79] transition-colors mb-1">
                  {game.name}
                </h2>
                <div className="text-xs font-mono text-[#D4AF37] mb-3">
                  {game.publisher}
                </div>

                {game.roles && game.roles.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-5">
                    {game.roles.slice(0, 4).map((role: string) => (
                      <span
                        key={role}
                        className="px-2.5 py-1 rounded-lg text-xs font-mono bg-[#14143A] text-[#C8CEEA] border border-[#242456]"
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[#242456] flex items-center justify-between text-xs font-semibold text-[#C8CEEA] group-hover:text-white transition-colors">
                <span>Lihat Detail &amp; Roster</span>
                <ChevronRight className="w-4 h-4 text-[#FF4D79]" />
              </div>
            </Link>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
}
