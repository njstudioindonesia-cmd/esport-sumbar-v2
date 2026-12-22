"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  X,
  LayoutGrid,
  List as ListIcon,
  RotateCcw,
  Award,
  ExternalLink,
  Users,
  Trophy,
  Filter,
  Gamepad2,
  Building,
  GraduationCap,
  Flame,
  Loader2,
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { CardVariantItem } from "@/types/card";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";
import { REGIONS_DETAIL } from "@/data/regions";
import { OFFICIAL_GAMES } from "@/data/games";
import { EsportCard } from "@/components/card/EsportCard";

export function DesktopExplore() {
  const searchParams = useSearchParams();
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
      const matchedGame = OFFICIAL_GAMES.find(
        (g) =>
          g.id.toLowerCase() === gameParam.toLowerCase() ||
          g.slug.toLowerCase() === gameParam.toLowerCase() ||
          g.name.toLowerCase() === gameParam.toLowerCase()
      );
      setSelectedGame(matchedGame ? matchedGame.name : gameParam);
    }
  }, [searchParams]);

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
    const list = dbCards.filter((card) => {
      if (selectedEntity !== "all" && card.type !== selectedEntity) return false;
      if (selectedGame !== "all" && card.data.game !== selectedGame) return false;
      if (selectedRegion !== "all" && card.data.region.code.toUpperCase() !== selectedRegion.toUpperCase())
        return false;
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
      const rarityRank: Record<string, number> = {
        legend: 4,
        elite: 3,
        contender: 2,
        rookie: 1,
      };
      list.sort((a, b) => (rarityRank[b.rarity] || 0) - (rarityRank[a.rarity] || 0));
    }

    return list;
  }, [
    dbCards,
    selectedEntity,
    selectedGame,
    selectedRegion,
    selectedVerif,
    selectedRarity,
    searchQuery,
    sortBy,
  ]);

  const getProfileSlug = (card: CardVariantItem) => {
    const slug =
      card.slug ||
      card.data.slug ||
      (card.data.ign || card.data.displayName).toLowerCase().replace(/[^a-z0-9]+/g, "-");
    return `/${card.type || "player"}/${slug}`;
  };

  const entityTabs = [
    { id: "all", label: "Semua", icon: Users },
    { id: "player", label: "Atlet", icon: Gamepad2 },
    { id: "coach", label: "Pelatih", icon: Award },
    { id: "team", label: "Tim", icon: Trophy },
    { id: "organizer", label: "Event Organizer", icon: Trophy },
    { id: "community", label: "Komunitas", icon: Flame },
    { id: "venue", label: "Venue", icon: Building },
    { id: "campus", label: "Kampus", icon: GraduationCap },
    { id: "school", label: "Sekolah", icon: Building },
  ];

  // Shared filter controls reused across Desktop Sidebar AND Mobile Filter Bottom Sheet (100% parity!)
  const renderFilterFields = () => (
    <div className="flex flex-col gap-5">
      <div>
        <label className="text-xs font-semibold text-[#C8CEEA] block mb-1.5">Divisi Game</label>
        <select
          value={selectedGame}
          onChange={(e) => setSelectedGame(e.target.value)}
          className="w-full min-h-[42px] bg-[#14143A] border border-[#242456] text-xs text-white rounded-xl px-3 outline-none focus:border-[#D91147]"
        >
          <option value="all" className="bg-[#0C0C26]">
            Semua Game
          </option>
          {OFFICIAL_GAMES.map((g) => (
            <option key={g.id} value={g.name} className="bg-[#0C0C26]">
              {g.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs font-semibold text-[#C8CEEA] block mb-1.5">
          Wilayah Sumatera Barat (19)
        </label>
        <select
          value={selectedRegion}
          onChange={(e) => setSelectedRegion(e.target.value)}
          className="w-full min-h-[42px] bg-[#14143A] border border-[#242456] text-xs text-white rounded-xl px-3 outline-none focus:border-[#D91147]"
        >
          <option value="all" className="bg-[#0C0C26]">
            Semua Wilayah
          </option>
          {REGIONS_DETAIL.map((r) => (
            <option key={r.code} value={r.code} className="bg-[#0C0C26]">
              {r.name} ({r.code})
            </option>
          ))}
        </select>
      </div>

      <div>
        <span className="text-xs font-semibold text-[#C8CEEA] block mb-2">Status Verifikasi</span>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: "Semua" },
            { id: "verified", label: "Terverifikasi" },
            { id: "pending", label: "Telaah" },
            { id: "unverified", label: "Belum" },
          ].map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setSelectedVerif(v.id)}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                selectedVerif === v.id
                  ? "bg-[#D4AF37] text-[#05051A]"
                  : "bg-[#14143A] text-[#C8CEEA] border border-[#242456] hover:text-white"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="text-xs font-semibold text-[#C8CEEA] block mb-2">Tier Kartu</span>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: "Semua" },
            { id: "legend", label: "Legend" },
            { id: "elite", label: "Elite" },
            { id: "contender", label: "Contender" },
            { id: "rookie", label: "Rookie" },
          ].map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedRarity(r.id)}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                selectedRarity === r.id
                  ? "bg-[#D91147] text-white"
                  : "bg-[#14143A] text-[#C8CEEA] border border-[#242456] hover:text-white"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 pb-24 lg:pb-14">
      {/* Page Title & Inline Search Bar */}
      <div className="max-w-3xl mx-auto text-center mb-8">
        <span className="text-xs font-mono font-semibold uppercase tracking-widest text-[#FF4D79]">
          Direktori Resmi 8 Entitas
        </span>
        <h1 className="font-heading text-3xl sm:text-4xl font-bold uppercase text-white mt-1 mb-5">
          Jelajah Ekosistem Sumatera Barat
        </h1>

        {/* Clean Inline Flex Search Bar (Icon guaranteed inline left, never stacked above) */}
        <div className="flex items-center w-full min-h-[48px] rounded-2xl bg-[#0C0C26] border border-[#242456] focus-within:border-[#D91147] px-3.5 gap-2.5 transition-colors">
          <Search className="w-5 h-5 text-[#FF4D79] shrink-0" />
          <input
            id="explore-search"
            name="explore_search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama atlet, IGN, tim, komunitas, ESPORT ID, atau wilayah..."
            aria-label="Cari profil ekosistem"
            className="flex-1 min-w-0 bg-transparent py-2.5 text-sm text-white placeholder:text-[#8E97B4] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#8E97B4] hover:text-white hover:bg-[#14143A] cursor-pointer shrink-0"
              aria-label="Hapus kata kunci pencarian"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 7-Entity Segmented Tabs */}
      <div className="flex items-center justify-start sm:justify-center gap-2 mb-8 overflow-x-auto pb-2 scrollbar-none">
        {entityTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = selectedEntity === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedEntity(tab.id)}
              className={`min-h-[42px] flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? "bg-[#D91147] text-white"
                  : "bg-[#0C0C26] text-[#C8CEEA] hover:text-white hover:bg-[#14143A] border border-[#242456]"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Mobile Result Count + Filter & View Controls */}
      <div className="flex lg:hidden items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2">
          <span className="font-heading text-base font-bold uppercase text-white">
            {isLoading ? "Memuat..." : `${filteredCards.length} Profil`}
          </span>
          {hasActiveFilters && (
            <span className="px-2 py-0.5 rounded bg-[#14143A] border border-[#D91147]/40 text-xs font-mono text-[#FF4D79]">
              Aktif
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileFilterOpen(true)}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
        >
          <Filter className="w-4 h-4 text-[#FF4D79]" />
          <span>Filter &amp; Urutkan</span>
        </button>
      </div>

      {/* Main Grid: Desktop Sidebar + Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="p-5 rounded-2xl bg-[#0C0C26] border border-[#242456]">
            <div className="flex items-center justify-between pb-3.5 mb-5 border-b border-[#242456]">
              <span className="font-heading text-base font-bold uppercase text-white">
                Filter Pencarian
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-semibold text-[#FF4D79] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
            {renderFilterFields()}
          </div>
        </aside>

        <section className="col-span-1 lg:col-span-9 flex flex-col gap-5">
          {/* Desktop Toolbar */}
          <div className="hidden lg:flex items-center justify-between p-4 rounded-2xl bg-[#0C0C26] border border-[#242456]">
            <div className="flex items-center gap-2.5">
              <span className="font-heading text-base font-bold uppercase text-white">
                {isLoading ? "Memuat direktori..." : `${filteredCards.length} Profil Terdata`}
              </span>
              {hasActiveFilters && (
                <span className="px-2.5 py-0.5 rounded bg-[#14143A] border border-[#D91147]/40 text-xs font-mono text-[#FF4D79]">
                  Filter Aktif
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center bg-[#05051A] border border-[#242456] rounded-xl p-1 text-xs">
                {(
                  [
                    { id: "recent", label: "Terbaru" },
                    { id: "rarity", label: "Tier" },
                    { id: "name", label: "Nama" },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSortBy(s.id)}
                    className={`min-h-[34px] px-3 rounded-lg font-semibold transition-colors cursor-pointer ${
                      sortBy === s.id
                        ? "bg-[#14143A] text-white"
                        : "text-[#8E97B4] hover:text-white"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center bg-[#05051A] border border-[#242456] rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-label="Tampilan Kartu"
                  className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                    viewMode === "grid"
                      ? "bg-[#D91147] text-white"
                      : "text-[#8E97B4] hover:text-white"
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  aria-label="Tampilan Tabel"
                  className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                    viewMode === "table"
                      ? "bg-[#D91147] text-white"
                      : "text-[#8E97B4] hover:text-white"
                  }`}
                >
                  <ListIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* 1. LOADING STATE */}
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 justify-items-center">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="w-[250px] aspect-[5/7] rounded-2xl bg-[#0C0C26] border border-[#242456] animate-pulse flex items-center justify-center"
                >
                  <Loader2 className="w-6 h-6 animate-spin text-[#8E97B4]/40" />
                </div>
              ))}
            </div>
          ) : fetchError ? (
            /* 2. ERROR STATE */
            <div className="p-10 rounded-2xl bg-[#0C0C26] border border-[#F04438]/40 text-center flex flex-col items-center gap-3">
              <AlertTriangle className="w-8 h-8 text-[#F87171]" />
              <h3 className="font-heading text-xl font-bold uppercase text-white">
                Gagal Memuat Direktori
              </h3>
              <p className="text-xs text-[#8E97B4] max-w-md">{fetchError}</p>
              <button
                type="button"
                onClick={fetchLiveProfiles}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 mt-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Muat Ulang</span>
              </button>
            </div>
          ) : filteredCards.length === 0 ? (
            /* 3. EMPTY STATE */
            <div className="p-12 rounded-2xl bg-[#0C0C26] border border-[#242456] text-center flex flex-col items-center gap-3">
              <Search className="w-8 h-8 text-[#8E97B4]" />
              <h3 className="font-heading text-xl font-bold uppercase text-white">
                Tidak Ada Profil yang Cocok
              </h3>
              <p className="text-xs text-[#8E97B4] max-w-sm">
                Ubah kata kunci pencarian atau atur ulang filter wilayah, game, dan status.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold mt-2 cursor-pointer"
                >
                  Reset Semua Filter
                </button>
              )}
            </div>
          ) : viewMode === "grid" ? (
            /* 4A. GRID VIEW (Consistent 5:7 EsportCard) */
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 justify-items-center">
              {filteredCards.map((card) => (
                <div key={card.id} className="w-[250px] flex flex-col items-center gap-2">
                  <EsportCard
                    type={card.type}
                    rarity={card.rarity}
                    verification={card.verification}
                    data={card.data}
                    size="sm"
                    interactive={true}
                  />
                  <div className="w-full flex items-center justify-between gap-2 px-1">
                    <Link
                      href={getProfileSlug(card)}
                      className="text-xs font-bold text-white hover:text-[#FF4D79] truncate transition-colors"
                    >
                      {card.data.ign || card.data.displayName}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setPreviewCard(card)}
                      className="text-xs font-mono text-[#D4AF37] hover:text-white shrink-0 cursor-pointer"
                    >
                      Ringkasan
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* 4B. TABLE VIEW */
            <div className="rounded-2xl bg-[#0C0C26] border border-[#242456] overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[640px]">
                <thead className="bg-[#14143A] border-b border-[#242456] text-[#C8CEEA] font-mono uppercase">
                  <tr>
                    <th className="py-3.5 px-4">Profil / Entitas</th>
                    <th className="py-3.5 px-4">Game &amp; Peran</th>
                    <th className="py-3.5 px-4">Wilayah</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#242456]">
                  {filteredCards.map((card) => (
                    <tr
                      key={card.id}
                      onClick={() => setPreviewCard(card)}
                      className="hover:bg-[#14143A]/60 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-white">
                            {card.data.ign || card.data.displayName}
                          </span>
                          {card.verification === "verified" && (
                            <ShieldCheck className="w-4 h-4 text-[#D4AF37] shrink-0" />
                          )}
                        </div>
                        <span className="text-xs font-mono text-[#8E97B4]">
                          {card.data.esportId}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-white block">{card.data.game}</span>
                        <span className="text-xs text-[#8E97B4]">{card.data.role || card.type}</span>
                      </td>
                      <td className="py-3.5 px-4 text-[#C8CEEA]">{card.data.region.name}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-mono ${
                            card.verification === "verified"
                              ? "bg-[#1D1A12] border border-[#D4AF37]/60 text-[#D4AF37]"
                              : "bg-[#14143A] border border-[#242456] text-[#8E97B4]"
                          }`}
                        >
                          {card.verification === "verified" ? "Terverifikasi" : "Terdaftar"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          href={getProfileSlug(card)}
                          onClick={(e) => e.stopPropagation()}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#14143A] hover:bg-[#D91147] border border-[#242456] text-xs font-semibold text-white inline-flex items-center gap-1 transition-colors"
                        >
                          <span>Buka</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Quick Preview Drawer */}
      {previewCard && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-[#05051A]/80" onClick={() => setPreviewCard(null)} />
          <div className="relative z-10 w-full max-w-md bg-[#0C0C26] border-l border-[#242456] h-full shadow-2xl flex flex-col p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#242456] mb-6">
              <span className="text-xs font-mono font-bold text-[#D4AF37] uppercase">
                Pratinjau Kartu Digital
              </span>
              <button
                type="button"
                onClick={() => setPreviewCard(null)}
                aria-label="Tutup pratinjau"
                className="w-9 h-9 rounded-lg bg-[#14143A] flex items-center justify-center text-[#C8CEEA] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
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

            <div className="p-4 rounded-xl bg-[#14143A] border border-[#242456] space-y-2 text-xs mb-6">
              <div className="flex justify-between">
                <span className="text-[#8E97B4]">ESPORT ID</span>
                <span className="font-mono text-[#D4AF37] font-bold">
                  {previewCard.data.esportId}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8E97B4]">Cabang Game</span>
                <span className="font-semibold text-white">{previewCard.data.game}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8E97B4]">Wilayah</span>
                <span className="font-semibold text-white">
                  {previewCard.data.region.name} ({previewCard.data.region.code})
                </span>
              </div>
            </div>

            <div className="mt-auto pt-4 border-t border-[#242456]">
              <Link
                href={getProfileSlug(previewCard)}
                onClick={() => setPreviewCard(null)}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Buka Profil Lengkap</span>
                <ExternalLink className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Full-Parity Filter Bottom Sheet */}
      {mobileFilterOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center lg:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-[#05051A]/85"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg bg-[#0C0C26] border-t sm:border border-[#242456] rounded-t-2xl sm:rounded-2xl p-6 max-h-[88vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-3.5 mb-5 border-b border-[#242456]">
              <span className="font-heading text-lg font-bold uppercase text-white">
                Filter &amp; Tampilan
              </span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Tutup filter"
                className="w-9 h-9 rounded-lg bg-[#14143A] flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-5">
              {renderFilterFields()}

              {/* Mobile Sort + View Toggle Parity */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#242456]">
                <div>
                  <label className="text-xs font-semibold text-[#C8CEEA] block mb-1.5">
                    Urutkan
                  </label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="w-full min-h-[42px] bg-[#14143A] border border-[#242456] text-xs text-white rounded-xl px-3 outline-none"
                  >
                    <option value="recent">Terbaru</option>
                    <option value="rarity">Tier Tertinggi</option>
                    <option value="name">Nama (A-Z)</option>
                  </select>
                </div>
                <div>
                  <span className="text-xs font-semibold text-[#C8CEEA] block mb-1.5">
                    Mode Tampilan
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 bg-[#05051A] p-1 rounded-xl border border-[#242456]">
                    <button
                      type="button"
                      onClick={() => setViewMode("grid")}
                      className={`min-h-[34px] rounded-lg text-xs font-semibold cursor-pointer ${
                        viewMode === "grid" ? "bg-[#D91147] text-white" : "text-[#8E97B4]"
                      }`}
                    >
                      Kartu
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("table")}
                      className={`min-h-[34px] rounded-lg text-xs font-semibold cursor-pointer ${
                        viewMode === "table" ? "bg-[#D91147] text-white" : "text-[#8E97B4]"
                      }`}
                    >
                      Tabel
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#242456] flex gap-3">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#14143A] border border-[#242456] text-xs font-semibold text-[#C8CEEA] cursor-pointer"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-xs font-bold text-white cursor-pointer"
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
