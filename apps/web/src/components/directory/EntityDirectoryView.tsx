"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { Search, X, RotateCcw, UserPlus, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EsportCard } from "@/components/card/EsportCard";
import { AdBannerSlot } from "@/components/ads/AdBannerSlot";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";
import { REGIONS_DETAIL } from "@/data/regions";
import { useActiveGames } from "@/hooks/useActiveGames";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import type { EntityType } from "@/lib/supabase/database.types";

interface EntityDirectoryViewProps {
  entityType: EntityType;
  title: string;
  subtitle: string;
  initialProfiles: UnifiedProfileDetail[];
}

export function EntityDirectoryView({
  entityType,
  title,
  subtitle,
  initialProfiles,
}: EntityDirectoryViewProps) {
  const { games: activeGames } = useActiveGames();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRegion, setSelectedRegion] = useState("all");
  const [selectedGame, setSelectedGame] = useState("all");
  const [selectedVerif, setSelectedVerif] = useState<"all" | "verified" | "pending" | "unverified">(
    "all"
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedRegion !== "all" ||
    selectedGame !== "all" ||
    selectedVerif !== "all";

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedRegion("all");
    setSelectedGame("all");
    setSelectedVerif("all");
  };

  const filteredProfiles = useMemo(() => {
    const matchedSelectedGame =
      selectedGame !== "all"
        ? activeGames.find(
            (g) => g.id === selectedGame || g.shortName === selectedGame || g.slug === selectedGame
          )
        : undefined;

    return initialProfiles.filter((p) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        p.displayName.toLowerCase().includes(q) ||
        (p.ign && p.ign.toLowerCase().includes(q)) ||
        (p.esportId && p.esportId.toLowerCase().includes(q));

      const matchRegion =
        selectedRegion === "all" ||
        p.regionCode === selectedRegion ||
        p.regionId === selectedRegion;
      const matchGame =
        selectedGame === "all" ||
        p.mainGameId === selectedGame ||
        p.mainGameShort === selectedGame ||
        Boolean(
          matchedSelectedGame &&
            ((p.mainGameShort &&
              p.mainGameShort.toLowerCase() === matchedSelectedGame.shortName.toLowerCase()) ||
              (p.mainGameName &&
                p.mainGameName.toLowerCase() === matchedSelectedGame.name.toLowerCase()))
        );
      const isPending =
        p.verificationStatus === "submitted" || p.verificationStatus === "under_review";
      const isVerified = p.verificationStatus === "verified";
      const matchVerif =
        selectedVerif === "all" ||
        (selectedVerif === "verified" && isVerified) ||
        (selectedVerif === "pending" && isPending) ||
        (selectedVerif === "unverified" && !isVerified && !isPending);

      return matchSearch && matchRegion && matchGame && matchVerif;
    });
  }, [initialProfiles, activeGames, searchQuery, selectedRegion, selectedGame, selectedVerif]);

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans overflow-x-clip">
      <Navbar />

      <main className="flex-1 w-full pb-16 lg:pb-0 flex flex-col">
        {/* ============================================================== */}
        {/* BAND 1: FULL-BLEED ARENA OBSIDIAN (#0B0C10) EDITORIAL MASTHEAD */}
        {/* ============================================================== */}
        <section className="w-full bg-[#0B0C10] border-b border-white/12 pt-10 sm:pt-14 pb-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav
              aria-label="Breadcrumb direktori"
              className="flex items-center gap-2 font-mono text-xs text-[#A8ABB6] mb-4"
            >
              <Link href="/explore" className="hover:text-[#D8A93A] transition-colors">
                Direktori Ekosistem
              </Link>
              <span aria-hidden="true" className="text-white/25">
                /
              </span>
              <span className="text-[#D8A93A] uppercase">{title}</span>
            </nav>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-2xl">
                <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight leading-[0.95] text-[#F7F6F2]">
                  {title}
                </h1>
                <p className="text-sm sm:text-base text-[#A8ABB6] leading-relaxed mt-3">
                  {subtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-white/12 lg:pl-8 shrink-0">
                <div>
                  <span className="font-heading text-3xl sm:text-4xl font-black tabular-nums leading-none text-[#D8A93A] block">
                    {filteredProfiles.length}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#A8ABB6] mt-1 block">
                    Profil Terdaftar
                  </span>
                </div>

                <Link href="/register" className="btn-v5-primary text-xs">
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>Daftarkan Profil</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================== */}
        {/* BAND 2: WARM EDITORIAL STONE (#F3F0E8) INLINE FILTER BAR       */}
        {/* ============================================================== */}
        <section className="w-full bg-[#F3F0E8] text-[#111216] border-b border-[#111216]/14 py-5">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
            <div className="flex-1 lg:max-w-md flex items-center gap-2.5 border-b-2 border-[#111216]/25 focus-within:border-[#D91147] pb-1.5 transition-colors">
              <Search className="w-4 h-4 text-[#B80D3B] shrink-0" aria-hidden="true" />
              <label htmlFor="directory-search" className="sr-only">
                Cari nama, IGN, atau ESPORT ID
              </label>
              <input
                id="directory-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, IGN, atau ESPORT ID..."
                className="flex-1 min-w-0 bg-transparent py-1 text-sm text-[#111216] placeholder:text-[#4E5260] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Hapus pencarian"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#4E5260] hover:text-[#111216] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div>
                <label htmlFor="directory-region" className="sr-only">
                  Filter Wilayah
                </label>
                <select
                  id="directory-region"
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value)}
                  className="min-h-[42px] bg-[#FAF9F5] border border-[#111216]/25 focus:border-[#D91147] text-xs font-semibold text-[#111216] rounded-lg px-3"
                >
                  <option value="all">Semua Wilayah (19)</option>
                  {REGIONS_DETAIL.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.name} ({r.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="directory-game" className="sr-only">
                  Filter Game
                </label>
                <select
                  id="directory-game"
                  value={selectedGame}
                  onChange={(e) => setSelectedGame(e.target.value)}
                  className="min-h-[42px] bg-[#FAF9F5] border border-[#111216]/25 focus:border-[#D91147] text-xs font-semibold text-[#111216] rounded-lg px-3"
                >
                  <option value="all">Semua Game</option>
                  {activeGames.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.shortName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="directory-verif" className="sr-only">
                  Filter Status Verifikasi
                </label>
                <select
                  id="directory-verif"
                  value={selectedVerif}
                  onChange={(e) =>
                    setSelectedVerif(e.target.value as "all" | "verified" | "pending" | "unverified")
                  }
                  className="min-h-[42px] bg-[#FAF9F5] border border-[#111216]/25 focus:border-[#D91147] text-xs font-semibold text-[#111216] rounded-lg px-3"
                >
                  <option value="all">Semua Status</option>
                  <option value="verified">Terverifikasi</option>
                  <option value="pending">Proses Telaah</option>
                  <option value="unverified">Belum Verifikasi</option>
                </select>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="min-h-[42px] px-2.5 text-xs font-bold text-[#B80D3B] hover:text-[#111216] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ============================================================== */}
        {/* BAND 3: ARENA OBSIDIAN (#0B0C10) OPEN COLLECTOR CARD GALLERY   */}
        {/* ============================================================== */}
        <section className="w-full bg-[#0B0C10] text-[#F7F6F2] py-12 sm:py-16 pb-24 lg:pb-16 flex-1">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {filteredProfiles.length === 0 ? (
              <div className="py-14 border-y border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div>
                  <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#F7F6F2]">
                    {hasActiveFilters
                      ? "Tidak Ada Profil yang Cocok"
                      : "Belum Ada Profil Terdaftar"}
                  </h2>
                  <p className="text-sm text-[#A8ABB6] max-w-xl leading-relaxed mt-2">
                    {hasActiveFilters
                      ? "Ubah kata kunci pencarian atau reset filter wilayah, game, dan status untuk melihat profil lainnya."
                      : "Daftarkan akun dan terbitkan kartu Marawa Monolith Anda sekarang untuk tampil pada direktori resmi ESPORT SUMBAR."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="btn-v5-outline-dark text-xs"
                    >
                      Reset Filter
                    </button>
                  )}
                  <Link href="/register" className="btn-v5-primary text-xs">
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    <span>Daftarkan Profil Anda</span>
                  </Link>
                </div>
              </div>
            ) : (
              <RevealBlock>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-8 gap-y-10 justify-items-center">
                  {filteredProfiles.map((p) => {
                    const card = mapProfileToCardVariantItem(p);
                    const path = `/${entityType}/${p.slug}`;
                    return (
                      <div key={p.id} className="w-[248px] flex flex-col items-center gap-3">
                        <EsportCard
                          type={card.type}
                          rarity={card.rarity}
                          verification={card.verification}
                          data={card.data}
                          size="sm"
                          interactive={true}
                        />
                        <Link
                          href={path}
                          className="w-full py-2 border-b border-white/14 hover:border-[#D8A93A] flex items-center justify-between gap-2 group transition-colors min-h-[44px]"
                        >
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-[#F7F6F2] group-hover:text-[#D8A93A] truncate block transition-colors">
                              {p.ign || p.displayName}
                            </span>
                            <span className="font-mono text-[10px] text-[#A8ABB6] truncate block">
                              {p.displayName} / {p.mainGameShort || p.mainGameName || "ESP"} /{" "}
                              {p.regionName}
                            </span>
                          </div>
                          <ArrowRight
                            className="w-3.5 h-3.5 text-[#A8ABB6] group-hover:text-[#D8A93A] shrink-0 transition-colors"
                            aria-hidden="true"
                          />
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </RevealBlock>
            )}

            {/* Basic Directory Footer Ad Slot (Active ad or non-clickable SPACE AVAILABLE) */}
            <div className="mt-14 pt-8 border-t border-white/10">
              <AdBannerSlot
                tier="basic"
                placementSlot="directory_basic_inline"
                tone="dark"
              />
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
