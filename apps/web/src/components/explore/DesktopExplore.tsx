"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  Search,
  X,
  LayoutGrid,
  List as ListIcon,
  RotateCcw,
  ExternalLink,
  Filter,
  Loader2,
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { getSpecialCardMeta } from "@esport-sumbar/domain";
import { CardVariantItem } from "@/types/card";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";
import { REGIONS_DETAIL } from "@/data/regions";
import { useActiveGames } from "@/hooks/useActiveGames";
import { EsportCard } from "@/components/card/EsportCard";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import { EditorialBackdrop } from "@/components/ui/EditorialBackdrop";
import { createClient } from "@/lib/supabase/client";

const ENTITY_TABS = [
  { id: "all", label: "Semua" },
  { id: "player", label: "Atlet" },
  { id: "coach", label: "Pelatih" },
  { id: "team", label: "Tim" },
  { id: "organizer", label: "Event Organizer" },
  { id: "community", label: "Komunitas" },
  { id: "venue", label: "Venue" },
  { id: "campus", label: "Kampus" },
  { id: "school", label: "Sekolah" },
] as const;

export function DesktopExplore() {
  const searchParams = useSearchParams();
  const { games: activeGames } = useActiveGames();
  const initialTab = searchParams.get("tab") || "all";
  const initialQuery = searchParams.get("q") || searchParams.get("search") || "";
  const initialRegion = (searchParams.get("region") || "all").toUpperCase();
  const initialGame = searchParams.get("game") || "all";

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedEntity, setSelectedEntity] = useState<string>(initialTab);
  const [selectedGame, setSelectedGame] = useState<string>(initialGame);
  const [selectedRegion, setSelectedRegion] = useState<string>(
    initialRegion === "ALL" ? "all" : initialRegion
  );
  const [selectedVerif, setSelectedVerif] = useState<string>("all");
  const [selectedRarity, setSelectedRarity] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"recent" | "rarity" | "name">("recent");

  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [previewCard, setPreviewCard] = useState<CardVariantItem | null>(null);

  const [dbCards, setDbCards] = useState<CardVariantItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => {
      setIsAuthenticated(Boolean(data?.session?.user));
    });
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(Boolean(session?.user));
    });
    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const fetchLiveProfiles = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const res = await fetch("/api/profiles?limit=100", { cache: "no-store" });
      if (!res.ok) {
        throw new Error("Gagal mengambil data direktori dari server.");
      }
      const json = await res.json();
      setDbCards((json.profiles || []).map((p: any) => mapProfileToCardVariantItem(p)));
    } catch (err: any) {
      setFetchError(err?.message || "Terjadi kendala jaringan saat memuat direktori.");
      setDbCards([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLiveProfiles();
  }, [fetchLiveProfiles]);

  // Keep filters synced when URL params change (e.g. clicking region or game link)
  useEffect(() => {
    const tabParam = searchParams.get("tab");
    const qParam = searchParams.get("q") || searchParams.get("search");
    const regionParam = searchParams.get("region");
    const gameParam = searchParams.get("game");

    if (tabParam) setSelectedEntity(tabParam);
    if (qParam !== null) setSearchQuery(qParam);
    if (regionParam) setSelectedRegion(regionParam.toUpperCase());
    if (gameParam) {
      const needle = gameParam.trim().toLowerCase();
      const matchedGame = activeGames.find(
        (g) =>
          g.id.toLowerCase() === needle ||
          g.slug.toLowerCase() === needle ||
          g.name.toLowerCase() === needle ||
          g.shortName.toLowerCase() === needle
      );
      setSelectedGame(matchedGame ? matchedGame.name : gameParam);
    }
  }, [searchParams, activeGames]);

  // Escape key closes open drawer or mobile filter sheet
  useEffect(() => {
    if (!previewCard && !mobileFilterOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPreviewCard(null);
        setMobileFilterOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewCard, mobileFilterOpen]);

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedEntity("all");
    setSelectedGame("all");
    setSelectedRegion("all");
    setSelectedVerif("all");
    setSelectedRarity("all");
    setSortBy("recent");
  };

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedEntity !== "all" ||
    selectedGame !== "all" ||
    selectedRegion !== "all" ||
    selectedVerif !== "all" ||
    selectedRarity !== "all";

  const filteredCards = useMemo(() => {
    const selGameLower = selectedGame.trim().toLowerCase();
    const matchedFilterGame =
      selectedGame !== "all"
        ? activeGames.find(
            (g) =>
              g.name.toLowerCase() === selGameLower ||
              g.id.toLowerCase() === selGameLower ||
              g.slug.toLowerCase() === selGameLower ||
              g.shortName.toLowerCase() === selGameLower
          )
        : undefined;

    const list = dbCards.filter((card) => {
      if (selectedEntity !== "all" && card.type !== selectedEntity) return false;
      if (selectedGame !== "all") {
        const cardGameLower = (card.data.game || "").trim().toLowerCase();
        const cardShortLower = (card.data.gameShort || "").trim().toLowerCase();
        const isGameMatch = matchedFilterGame
          ? cardGameLower === matchedFilterGame.name.toLowerCase() ||
            cardGameLower === matchedFilterGame.id.toLowerCase() ||
            cardGameLower === matchedFilterGame.slug.toLowerCase() ||
            cardShortLower === matchedFilterGame.shortName.toLowerCase()
          : cardGameLower === selGameLower;
        if (!isGameMatch) return false;
      }
      if (
        selectedRegion !== "all" &&
        card.data.region.code.toUpperCase() !== selectedRegion.toUpperCase()
      ) {
        return false;
      }
      if (selectedVerif !== "all") {
        if (selectedVerif === "verified" && card.verification !== "verified") return false;
        if (selectedVerif === "pending" && card.verification !== "reverify") return false;
        if (selectedVerif === "unverified" && card.verification === "verified") return false;
      }
      if (selectedRarity !== "all" && card.rarity !== selectedRarity) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = card.data.displayName.toLowerCase().includes(q);
        const matchIgn = card.data.ign?.toLowerCase().includes(q) || false;
        const matchGame = card.data.game.toLowerCase().includes(q);
        const matchRegion = card.data.region.name.toLowerCase().includes(q);
        const matchEsportId = card.data.esportId.toLowerCase().includes(q);
        return matchName || matchIgn || matchGame || matchRegion || matchEsportId;
      }
      return true;
    });

    if (sortBy === "name") {
      list.sort((a, b) =>
        (a.data.ign || a.data.displayName).localeCompare(b.data.ign || b.data.displayName)
      );
    } else if (sortBy === "rarity") {
      const specialRank: Record<string, number> = {
        black_card: 90,
        legends: 80,
        pro: 70,
        official: 60,
        gold_esb: 50,
      };
      const rarityRank: Record<string, number> = {
        legend: 4,
        elite: 3,
        contender: 2,
        rookie: 1,
      };
      const getPrestigeRank = (card: CardVariantItem) => {
        const sp = card.specialCardType || card.data.specialCard?.type;
        if (sp && specialRank[sp]) return specialRank[sp];
        return rarityRank[card.rarity] || 0;
      };
      list.sort((a, b) => getPrestigeRank(b) - getPrestigeRank(a));
    }

    return list;
  }, [
    dbCards,
    activeGames,
    selectedEntity,
    selectedGame,
    selectedRegion,
    selectedVerif,
    selectedRarity,
    searchQuery,
    sortBy,
  ]);

  const verifiedTotal = useMemo(
    () => dbCards.filter((card) => card.verification === "verified").length,
    [dbCards]
  );

  const activeEntityLabel =
    ENTITY_TABS.find((t) => t.id === selectedEntity)?.label || "Semua";

  const getProfileSlug = (card: CardVariantItem) => {
    const slug =
      card.slug ||
      card.data.slug ||
      (card.data.ign || card.data.displayName).toLowerCase().replace(/[^a-z0-9]+/g, "-");
    return `/${card.type || "player"}/${slug}`;
  };

  return (
    <div className="w-full flex flex-col">
      {/* ================================================================ */}
      {/* BAND 1: FULL-BLEED ARENA OBSIDIAN (#0B0C10) EDITORIAL MASTHEAD   */}
      {/* ================================================================ */}
      <section className="relative overflow-hidden w-full bg-[#0B0C10] text-[#F7F6F2] border-b border-white/12 pt-10 sm:pt-14 pb-10">
        <EditorialBackdrop variant="topo" opacityClass="opacity-[0.16]" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8">
              <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight leading-[0.95] text-[#F7F6F2] drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                JELAJAH EKOSISTEM{" "}
                <span className="text-[#D8A93A]">SUMATERA BARAT</span>
              </h1>
              <p className="text-sm sm:text-base text-[#C4C8D4] max-w-2xl leading-relaxed mt-3 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                Direktori resmi 8 entitas esport lintas 19 kota dan kabupaten Sumatera Barat.
                Telusuri kartu kolektor Marawa Monolith, status verifikasi Emas, serta afiliasi
                roster aktif.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col xl:flex-row lg:items-end xl:items-center justify-between gap-5 pt-5 lg:pt-0 border-t lg:border-t-0 lg:border-l border-white/12 lg:pl-8">
              <div className="flex items-center divide-x divide-white/12">
                <div className="pr-5">
                  <span className="font-heading text-3xl sm:text-4xl font-black tabular-nums leading-none text-[#F7F6F2] block drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                    {isLoading ? "..." : filteredCards.length}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#C4C8D4] mt-1 block drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                    Profil Tampil
                  </span>
                </div>
                <div className="pl-5">
                  <span className="font-heading text-3xl sm:text-4xl font-black tabular-nums leading-none text-[#D8A93A] block drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                    {isLoading ? "..." : verifiedTotal}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#C4C8D4] mt-1 block drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                    Verified Emas
                  </span>
                </div>
              </div>

              <Link
                href={isAuthenticated ? "/regions" : "/register"}
                className="btn-v5-outline-dark text-xs shrink-0 w-fit"
              >
                <span>{isAuthenticated ? "Peta 19 Wilayah" : "Buat Kartu ESPORT ID"}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* BAND 2: WARM EDITORIAL STONE (#F3F0E8) TABS & INLINE FILTER RAIL */}
      {/* ================================================================ */}
      <section className="w-full bg-[#F3F0E8] text-[#111216] border-b border-[#111216]/14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Sliding-Underline 8-Entity Architectural Tab Bar */}
          <div
            role="tablist"
            aria-label="Filter kategori entitas ekosistem"
            className="flex items-center gap-5 sm:gap-7 overflow-x-auto scrollbar-none border-b border-[#111216]/14"
          >
            {ENTITY_TABS.map((tab) => {
              const isActive = selectedEntity === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedEntity(tab.id)}
                  className={`relative min-h-[50px] py-3 text-xs sm:text-sm whitespace-nowrap transition-colors cursor-pointer flex items-center ${
                    isActive
                      ? "text-[#111216] font-extrabold"
                      : "text-[#4E5260] hover:text-[#111216] font-semibold"
                  }`}
                >
                  <span>{tab.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="explore-entity-underline"
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#D91147]"
                      transition={{ type: "spring", stiffness: 440, damping: 34 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Inline Hairline Search + Filter Strip */}
          <div className="py-5 flex flex-col gap-4">
            <div className="flex flex-col lg:flex-row lg:items-center gap-4">
              {/* Hairline Inline Search Input */}
              <div className="flex-1 flex items-center gap-2.5 border-b-2 border-[#111216]/25 focus-within:border-[#D91147] pb-1.5 transition-colors">
                <Search className="w-4 h-4 text-[#B80D3B] shrink-0" aria-hidden="true" />
                <label htmlFor="explore-search" className="sr-only">
                  Cari profil ekosistem
                </label>
                <input
                  id="explore-search"
                  name="explore_search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama atlet, IGN, tim, komunitas, ESPORT ID, atau wilayah..."
                  aria-label="Cari profil ekosistem"
                  className="flex-1 min-w-0 bg-transparent py-1.5 text-sm text-[#111216] placeholder:text-[#4E5260] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-[#4E5260] hover:text-[#111216] hover:bg-[#111216]/10 cursor-pointer shrink-0"
                    aria-label="Hapus kata kunci pencarian"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Mobile Compact Controls */}
              <div className="flex lg:hidden items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="font-heading text-base font-black uppercase text-[#111216]">
                    {isLoading ? "Memuat..." : `${filteredCards.length} Profil`}
                  </span>
                  {hasActiveFilters && (
                    <span className="font-mono text-[11px] font-bold uppercase text-[#B80D3B]">
                      Filter Aktif
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className="btn-v5-outline-light text-xs py-2 px-3.5 min-h-[42px]"
                >
                  <Filter className="w-3.5 h-3.5 text-[#B80D3B]" aria-hidden="true" />
                  <span>Filter &amp; Urutkan</span>
                </button>
              </div>
            </div>

            {/* Desktop Inline Selects & View Mode Switcher */}
            <div className="hidden lg:flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <div>
                  <label htmlFor="explore-game-filter" className="sr-only">
                    Divisi Game
                  </label>
                  <select
                    id="explore-game-filter"
                    value={selectedGame}
                    onChange={(e) => setSelectedGame(e.target.value)}
                    className="min-h-[42px] bg-[#FAF9F5] border border-[#111216]/25 focus:border-[#D91147] text-xs font-semibold text-[#111216] rounded-lg px-3"
                  >
                    <option value="all">Semua Divisi Game</option>
                    {activeGames.map((g) => (
                      <option key={g.id} value={g.name}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="explore-region-filter" className="sr-only">
                    Wilayah Sumatera Barat
                  </label>
                  <select
                    id="explore-region-filter"
                    value={selectedRegion}
                    onChange={(e) => setSelectedRegion(e.target.value)}
                    className="min-h-[42px] bg-[#FAF9F5] border border-[#111216]/25 focus:border-[#D91147] text-xs font-semibold text-[#111216] rounded-lg px-3"
                  >
                    <option value="all">Semua 19 Wilayah Sumbar</option>
                    {REGIONS_DETAIL.map((r) => (
                      <option key={r.code} value={r.code}>
                        {r.name} ({r.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="explore-verif-filter" className="sr-only">
                    Status Verifikasi
                  </label>
                  <select
                    id="explore-verif-filter"
                    value={selectedVerif}
                    onChange={(e) => setSelectedVerif(e.target.value)}
                    className="min-h-[42px] bg-[#FAF9F5] border border-[#111216]/25 focus:border-[#D91147] text-xs font-semibold text-[#111216] rounded-lg px-3"
                  >
                    <option value="all">Semua Status Verifikasi</option>
                    <option value="verified">Terverifikasi Emas</option>
                    <option value="pending">Dalam Telaah</option>
                    <option value="unverified">Belum Verifikasi</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="explore-rarity-filter" className="sr-only">
                    Tier Kartu
                  </label>
                  <select
                    id="explore-rarity-filter"
                    value={selectedRarity}
                    onChange={(e) => setSelectedRarity(e.target.value)}
                    className="min-h-[42px] bg-[#FAF9F5] border border-[#111216]/25 focus:border-[#D91147] text-xs font-semibold text-[#111216] rounded-lg px-3"
                  >
                    <option value="all">Semua Tier Kartu</option>
                    <option value="legend">Legend</option>
                    <option value="elite">Elite</option>
                    <option value="contender">Contender</option>
                    <option value="rookie">Rookie</option>
                  </select>
                </div>

                {hasActiveFilters && filteredCards.length > 0 && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="min-h-[42px] px-3 text-xs font-bold text-[#B80D3B] hover:text-[#111216] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset Filter</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div>
                  <label htmlFor="explore-sort-select" className="sr-only">
                    Urutkan profil
                  </label>
                  <select
                    id="explore-sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as "recent" | "rarity" | "name")}
                    className="min-h-[42px] bg-[#FAF9F5] border border-[#111216]/25 focus:border-[#D91147] text-xs font-semibold text-[#111216] rounded-lg px-3"
                  >
                    <option value="recent">Urutkan: Terbaru</option>
                    <option value="rarity">Urutkan: Tier Tertinggi</option>
                    <option value="name">Urutkan: Nama (A-Z)</option>
                  </select>
                </div>

                <div
                  className="inline-flex border border-[#111216]/25 rounded-lg overflow-hidden bg-[#FAF9F5]"
                  role="group"
                  aria-label="Mode tampilan direktori"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    aria-label="Tampilan Kartu"
                    aria-pressed={viewMode === "grid"}
                    className={`min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      viewMode === "grid"
                        ? "bg-[#111216] text-[#FAF9F5]"
                        : "text-[#4E5260] hover:text-[#111216]"
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Kartu</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("table")}
                    aria-label="Tampilan Tabel"
                    aria-pressed={viewMode === "table"}
                    className={`min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-bold border-l border-[#111216]/20 transition-colors cursor-pointer ${
                      viewMode === "table"
                        ? "bg-[#111216] text-[#FAF9F5]"
                        : "text-[#4E5260] hover:text-[#111216]"
                    }`}
                  >
                    <ListIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Tabel</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* BAND 3: ARENA OBSIDIAN (#0B0C10) GALLERY OR BORDERLESS TABLE     */}
      {/* ================================================================ */}
      <section className="w-full bg-[#0B0C10] text-[#F7F6F2] py-10 sm:py-14 pb-24 lg:pb-16 flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Open Result Header Hairline */}
          <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 mb-8 border-b border-white/12">
            <div className="flex items-baseline gap-3">
              <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#F7F6F2]">
                {activeEntityLabel}
              </h2>
              <span className="font-mono text-xs text-[#A8ABB6]">
                {isLoading
                  ? "Memuat data profil..."
                  : `${filteredCards.length} profil terdata`}
              </span>
            </div>
          </div>

          {/* 1. LOADING STATE */}
          {isLoading ? (
            <div className="flex flex-col gap-6" aria-live="polite">
              <div className="flex items-center gap-2.5 text-xs font-mono text-[#A8ABB6]">
                <Loader2 className="w-4 h-4 animate-spin text-[#D8A93A]" aria-hidden="true" />
                <span>Mengambil kartu Marawa Monolith dari direktori resmi...</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 justify-items-center">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <div
                    key={n}
                    className="w-[248px] aspect-[5/7] border border-white/10 bg-[#13151C] flex items-center justify-center"
                  >
                    <span className="font-mono text-[10px] uppercase tracking-widest text-[#8B8F9C]">
                      Memuat...
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : fetchError ? (
            /* 2. ERROR STATE */
            <div className="py-12 border-y border-[#D92D20]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <AlertTriangle
                  className="w-6 h-6 text-[#FF6B63] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="font-heading text-2xl font-black uppercase text-[#F7F6F2]">
                    Gagal Memuat Direktori
                  </h3>
                  <p className="text-sm text-[#A8ABB6] mt-1 max-w-xl">{fetchError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={fetchLiveProfiles}
                className="btn-v5-primary text-xs shrink-0 w-fit"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Muat Ulang Direktori</span>
              </button>
            </div>
          ) : filteredCards.length === 0 ? (
            /* 3. ACTIONABLE EMPTY STATE */
            <div className="py-14 border-y border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <h3 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#F7F6F2]">
                  {hasActiveFilters
                    ? "Tidak Ada Profil yang Sesuai Filter"
                    : "Belum Ada Profil di Direktori"}
                </h3>
                <p className="text-sm text-[#A8ABB6] mt-2 max-w-xl leading-relaxed">
                  {hasActiveFilters
                    ? "Coba ubah kata kunci pencarian atau atur ulang filter wilayah, divisi game, dan status verifikasi."
                    : "Jadilah yang pertama menerbitkan kartu identitas Marawa Monolith resmi di ESPORT SUMBAR."}
                </p>
              </div>
              {hasActiveFilters && (
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="btn-v5-primary text-xs"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Reset Semua Filter</span>
                  </button>
                </div>
              )}
            </div>
          ) : viewMode === "grid" ? (
            /* 4A. OPEN GALLERY OF PHYSICAL MARAWA MONOLITH CARDS */
            <RevealBlock>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-8 gap-y-10 justify-items-center">
                {filteredCards.map((card) => (
                  <div key={card.id} className="w-[248px] flex flex-col items-center gap-3">
                    <EsportCard
                      type={card.type}
                      rarity={card.rarity}
                      verification={card.verification}
                      data={card.data}
                      size="sm"
                      interactive={true}
                    />
                    <div className="w-full py-2 border-b border-white/14 flex items-center justify-between gap-2">
                      <Link
                        href={getProfileSlug(card)}
                        className="text-xs font-bold text-[#F7F6F2] hover:text-[#D8A93A] truncate transition-colors min-h-[36px] flex items-center"
                      >
                        {card.data.ign || card.data.displayName}
                      </Link>
                      <button
                        type="button"
                        onClick={() => setPreviewCard(card)}
                        className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#D8A93A] hover:text-[#F7F6F2] shrink-0 min-h-[36px] px-1 cursor-pointer transition-colors"
                      >
                        Ringkasan
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </RevealBlock>
          ) : (
            /* 4B. FULL-WIDTH BORDERLESS HAIRLINE TABLE */
            <div className="overflow-x-auto border-y border-white/12">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-white/16 text-[11px] font-mono uppercase tracking-wider text-[#A8ABB6]">
                    <th className="py-3.5 pr-4">Profil / ESPORT ID</th>
                    <th className="py-3.5 px-4">Game &amp; Peran</th>
                    <th className="py-3.5 px-4">Wilayah</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 pl-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-xs">
                  {filteredCards.map((card) => {
                    const specialType = card.specialCardType || card.data.specialCard?.type;
                    const specialMeta = specialType ? getSpecialCardMeta(specialType) : null;

                    return (
                      <tr
                        key={card.id}
                        className="hover:bg-white/[0.03] transition-colors"
                      >
                        <td className="py-4 pr-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={getProfileSlug(card)}
                              className="font-heading text-lg font-extrabold uppercase text-[#F7F6F2] hover:text-[#D8A93A] transition-colors"
                            >
                              {card.data.ign || card.data.displayName}
                            </Link>
                            {card.verification === "verified" && (
                              <ShieldCheck
                                className="w-4 h-4 text-[#D8A93A] shrink-0"
                                aria-label="Terverifikasi Emas"
                              />
                            )}
                            {specialMeta && (
                              <span
                                title={card.data.specialCard?.label || specialMeta.name}
                                className="inline-flex items-center gap-1 px-1.5 py-[1.5px] rounded font-mono text-[9.5px] font-extrabold uppercase tracking-wider border shrink-0"
                                style={{
                                  borderColor: `${specialMeta.primaryAccent}85`,
                                  color: specialMeta.primaryAccent,
                                  backgroundColor: `${specialMeta.primaryAccent}1A`,
                                }}
                              >
                                <Sparkles className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                                <span>{specialMeta.shortLabel}</span>
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] font-mono text-[#A8ABB6] block">
                            {card.data.esportId}
                            {specialMeta
                              ? ` / ${specialMeta.name.toUpperCase()}`
                              : ` / ${card.rarity.toUpperCase()}`}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <span className="font-semibold text-[#F7F6F2] block">
                            {card.data.game}
                          </span>
                          <span className="text-[11px] text-[#A8ABB6] uppercase font-mono">
                            {card.data.role || card.type}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-[#F7F6F2]">{card.data.region.name}</td>
                        <td className="py-4 px-4">
                          <span
                            className={`font-mono text-[11px] font-bold uppercase ${
                              card.verification === "verified"
                                ? "text-[#D8A93A]"
                                : "text-[#A8ABB6]"
                            }`}
                          >
                            {card.verification === "verified" ? "Terverifikasi Emas" : "Terdaftar"}
                          </span>
                        </td>
                        <td className="py-4 pl-4 text-right">
                          <div className="inline-flex items-center gap-4">
                            <button
                              type="button"
                              onClick={() => setPreviewCard(card)}
                              className="text-[11px] font-mono font-bold uppercase text-[#A8ABB6] hover:text-[#D8A93A] min-h-[36px] cursor-pointer"
                            >
                              Pratinjau
                            </button>
                            <Link
                              href={getProfileSlug(card)}
                              className="link-editorial text-xs text-[#F7F6F2] hover:text-[#D8A93A] min-h-[36px]"
                            >
                              <span>Buka</span>
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* ================================================================ */}
      {/* QUICK PREVIEW DRAWER (Arena Obsidian, Escape-closable)           */}
      {/* ================================================================ */}
      {previewCard && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau Kartu Digital"
        >
          <div
            className="fixed inset-0 bg-[#0B0C10]/85 backdrop-blur-sm"
            onClick={() => setPreviewCard(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-[#13151C] border-l border-white/14 h-full shadow-panel flex flex-col p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-white/12 mb-6">
              <span className="text-xs font-mono font-bold text-[#D8A93A] uppercase tracking-wider">
                Pratinjau Kartu Digital
              </span>
              <button
                type="button"
                onClick={() => setPreviewCard(null)}
                aria-label="Tutup pratinjau"
                className="w-10 h-10 rounded-lg border border-white/15 flex items-center justify-center text-[#F7F6F2] hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex justify-center mb-6">
              <EsportCard
                type={previewCard.type}
                rarity={previewCard.rarity}
                verification={previewCard.verification}
                data={previewCard.data}
                size="md"
                interactive={true}
              />
            </div>

            <dl className="divide-y divide-white/10 border-y border-white/12 text-xs mb-6">
              <div className="py-3 flex justify-between gap-4">
                <dt className="font-mono uppercase text-[#A8ABB6]">ESPORT ID</dt>
                <dd className="font-mono text-[#D8A93A] font-bold">
                  {previewCard.data.esportId}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="font-mono uppercase text-[#A8ABB6]">Cabang Game</dt>
                <dd className="font-semibold text-[#F7F6F2]">{previewCard.data.game}</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="font-mono uppercase text-[#A8ABB6]">Wilayah</dt>
                <dd className="font-semibold text-[#F7F6F2]">
                  {previewCard.data.region.name} ({previewCard.data.region.code})
                </dd>
              </div>
            </dl>

            <div className="mt-auto pt-4 border-t border-white/12">
              <Link
                href={getProfileSlug(previewCard)}
                onClick={() => setPreviewCard(null)}
                className="btn-v5-primary w-full text-xs uppercase tracking-wider"
              >
                <span>Buka Profil Lengkap</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MOBILE FILTER BOTTOM SHEET (Warm Editorial Stone, Escape-safe)   */}
      {/* ================================================================ */}
      {mobileFilterOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter dan Urutkan Direktori"
        >
          <div
            className="fixed inset-0 bg-[#0B0C10]/85"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg bg-[#F3F0E8] text-[#111216] border-t border-[#111216]/20 rounded-t-2xl sm:rounded-xl p-6 max-h-[88vh] overflow-y-auto shadow-panel">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#111216]/14">
              <span className="font-heading text-xl font-black uppercase text-[#111216]">
                Filter &amp; Tampilan
              </span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Tutup filter"
                className="w-10 h-10 rounded-lg border border-[#111216]/20 flex items-center justify-center text-[#111216] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col gap-4">
              <div>
                <label
                  htmlFor="mobile-game-filter"
                  className="text-xs font-bold text-[#111216] block mb-1.5"
                >
                  Divisi Game
                </label>
                <select
                  id="mobile-game-filter"
                  value={selectedGame}
                  onChange={(e) => setSelectedGame(e.target.value)}
                  className="w-full min-h-[44px] bg-[#FAF9F5] border border-[#111216]/25 text-xs font-semibold text-[#111216] rounded-lg px-3"
                >
                  <option value="all">Semua Game</option>
                  {activeGames.map((g) => (
                    <option key={g.id} value={g.name}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="mobile-region-filter"
                  className="text-xs font-bold text-[#111216] block mb-1.5"
                >
                  Wilayah Sumatera Barat (19)
                </label>
                <select
                  id="mobile-region-filter"
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value)}
                  className="w-full min-h-[44px] bg-[#FAF9F5] border border-[#111216]/25 text-xs font-semibold text-[#111216] rounded-lg px-3"
                >
                  <option value="all">Semua Wilayah</option>
                  {REGIONS_DETAIL.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.name} ({r.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="mobile-verif-filter"
                    className="text-xs font-bold text-[#111216] block mb-1.5"
                  >
                    Verifikasi
                  </label>
                  <select
                    id="mobile-verif-filter"
                    value={selectedVerif}
                    onChange={(e) => setSelectedVerif(e.target.value)}
                    className="w-full min-h-[44px] bg-[#FAF9F5] border border-[#111216]/25 text-xs font-semibold text-[#111216] rounded-lg px-3"
                  >
                    <option value="all">Semua</option>
                    <option value="verified">Terverifikasi</option>
                    <option value="pending">Telaah</option>
                    <option value="unverified">Belum</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="mobile-rarity-filter"
                    className="text-xs font-bold text-[#111216] block mb-1.5"
                  >
                    Tier Kartu
                  </label>
                  <select
                    id="mobile-rarity-filter"
                    value={selectedRarity}
                    onChange={(e) => setSelectedRarity(e.target.value)}
                    className="w-full min-h-[44px] bg-[#FAF9F5] border border-[#111216]/25 text-xs font-semibold text-[#111216] rounded-lg px-3"
                  >
                    <option value="all">Semua</option>
                    <option value="legend">Legend</option>
                    <option value="elite">Elite</option>
                    <option value="contender">Contender</option>
                    <option value="rookie">Rookie</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#111216]/14">
                <div>
                  <label
                    htmlFor="mobile-sort-filter"
                    className="text-xs font-bold text-[#111216] block mb-1.5"
                  >
                    Urutkan
                  </label>
                  <select
                    id="mobile-sort-filter"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as "recent" | "rarity" | "name")}
                    className="w-full min-h-[44px] bg-[#FAF9F5] border border-[#111216]/25 text-xs font-semibold text-[#111216] rounded-lg px-3"
                  >
                    <option value="recent">Terbaru</option>
                    <option value="rarity">Tier Tertinggi</option>
                    <option value="name">Nama (A-Z)</option>
                  </select>
                </div>

                <div>
                  <span className="text-xs font-bold text-[#111216] block mb-1.5">
                    Mode Tampilan
                  </span>
                  <div className="grid grid-cols-2 border border-[#111216]/25 rounded-lg overflow-hidden bg-[#FAF9F5]">
                    <button
                      type="button"
                      onClick={() => setViewMode("grid")}
                      className={`min-h-[42px] text-xs font-bold cursor-pointer ${
                        viewMode === "grid"
                          ? "bg-[#111216] text-[#FAF9F5]"
                          : "text-[#4E5260]"
                      }`}
                    >
                      Kartu
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("table")}
                      className={`min-h-[42px] text-xs font-bold border-l border-[#111216]/20 cursor-pointer ${
                        viewMode === "table"
                          ? "bg-[#111216] text-[#FAF9F5]"
                          : "text-[#4E5260]"
                      }`}
                    >
                      Tabel
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#111216]/14 flex gap-3">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="btn-v5-outline-light flex-1 text-xs"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="btn-v5-primary flex-1 text-xs"
                >
                  Terapkan ({filteredCards.length})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
