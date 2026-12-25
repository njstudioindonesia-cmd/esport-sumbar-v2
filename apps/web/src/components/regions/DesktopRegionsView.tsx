"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Search, ChevronRight, MapPin, ShieldCheck } from "lucide-react";
import { REGIONS_DETAIL } from "@/data/regions";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import { EditorialBackdrop } from "@/components/ui/EditorialBackdrop";
import { SumbarInteractiveMap } from "@/components/regions/SumbarInteractiveMap";
import type { RegionMapStat } from "@/lib/services/stats";

const FILTER_TABS = [
  { id: "all" as const, label: "Semua (19)" },
  { id: "kota" as const, label: "7 Kota" },
  { id: "kabupaten" as const, label: "12 Kabupaten" },
];

interface DesktopRegionsViewProps {
  initialMapStats?: Record<string, RegionMapStat>;
}

export function DesktopRegionsView({ initialMapStats }: DesktopRegionsViewProps) {
  const prefersReduced = useReducedMotion();
  const [filterType, setFilterType] = useState<"all" | "kota" | "kabupaten">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [liveMapStats, setLiveMapStats] = useState<Record<string, RegionMapStat>>(
    initialMapStats || {}
  );

  useEffect(() => {
    if (initialMapStats && Object.keys(initialMapStats).length > 0) {
      setLiveMapStats(initialMapStats);
      return;
    }

    let cancelled = false;
    async function loadStats() {
      try {
        const res = await fetch("/api/stats");
        if (res.ok && !cancelled) {
          const json = await res.json();
          if (json?.mapStats) {
            setLiveMapStats(json.mapStats);
          }
        }
      } catch {
        // Ignored gracefully
      }
    }
    loadStats();
    return () => {
      cancelled = true;
    };
  }, [initialMapStats]);

  const filteredRegions = useMemo(() => {
    return REGIONS_DETAIL.filter((region) => {
      const matchType = filterType === "all" || region.type === filterType;
      const matchQuery =
        !searchQuery.trim() ||
        region.name.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
        region.code.toLowerCase().includes(searchQuery.toLowerCase().trim());
      return matchType && matchQuery;
    });
  }, [filterType, searchQuery]);

  return (
    <div className="w-full flex flex-col">
      {/* Band 1: Arena Obsidian Masthead + Authentic 19-Region Interactive Choropleth Map */}
      <section className="relative overflow-hidden bg-[#0B0C10] text-[#F7F6F2] border-b border-white/12 py-6 sm:py-12">
        <EditorialBackdrop variant="topo" opacityClass="opacity-[0.20]" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 [&_p]:drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
          <nav
            aria-label="Navigasi halaman"
            className="flex items-center gap-2 text-xs font-mono text-[#C4C8D4] mb-3 sm:mb-5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
          >
            <Link href="/" className="hover:text-[#F7F6F2] transition-colors">
              Beranda
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-[#D8A93A] font-bold">19 Wilayah</span>
          </nav>

          {/* Header Strip */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 pb-5 sm:pb-8 mb-5 sm:mb-8 border-b border-white/12">
            <div>
              <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Peta Geografis Sumatera Barat</span>
              </span>
              <h1 className="font-heading text-3xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight text-[#F7F6F2] mt-1.5 leading-[0.95] drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                19 Wilayah Ranah Minang
              </h1>
            </div>

            <div className="flex items-center gap-4 sm:gap-6 border-t md:border-t-0 border-white/12 pt-3 md:pt-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              <div className="flex items-center gap-2 text-xs font-mono text-[#C4C8D4]">
                <span className="w-2 h-2 rounded-full bg-[#2BB673]" aria-hidden="true" />
                <span>19 Wilayah Terdata</span>
              </div>
              <span className="text-white/20">/</span>
              <span className="text-xs font-mono text-[#D8A93A] uppercase">
                7 Kota &amp; 12 Kabupaten
              </span>
            </div>
          </div>

          {/* Authentic 19-Region West Sumatra Choropleth Map + 8-Entity Live Inspector */}
          <SumbarInteractiveMap
            initialMapStats={liveMapStats}
            hideHeader
            title="PETA PERSEBARAN EKOSISTEM SUMATERA BARAT"
          />
        </div>
      </section>

      {/* Band 2: Warm Editorial Stone Hairline Index of All 19 Regions with Live 8-Entity Metrics */}
      <section className="bg-[#F3F0E8] text-[#111216] py-8 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealBlock>
            {/* Sliding-Underline Filter Tabs + Search */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 border-b border-[#111216]/14 pb-3.5 mb-6 sm:mb-8">
              <div
                role="tablist"
                aria-label="Filter tipe wilayah"
                className="flex items-center gap-6"
              >
                {FILTER_TABS.map((tab) => {
                  const active = filterType === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setFilterType(tab.id)}
                      className={`relative pb-3 font-heading text-base sm:text-lg font-black uppercase tracking-wider transition-colors min-h-[44px] flex items-center cursor-pointer ${
                        active ? "text-[#111216]" : "text-[#4E5260] hover:text-[#111216]"
                      }`}
                    >
                      <span>{tab.label}</span>
                      {active &&
                        (prefersReduced ? (
                          <span className="absolute left-0 right-0 bottom-0 h-[2.5px] bg-[#B80D3B]" />
                        ) : (
                          <motion.span
                            layoutId="regions-filter-underline"
                            transition={{ type: "spring", stiffness: 420, damping: 34 }}
                            className="absolute left-0 right-0 bottom-0 h-[2.5px] bg-[#B80D3B]"
                          />
                        ))}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full md:w-72">
                <Search
                  className="w-4 h-4 text-[#4E5260] absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama atau kode wilayah..."
                  aria-label="Cari wilayah"
                  className="w-full min-h-[44px] bg-transparent border-b border-[#111216]/25 focus:border-[#B80D3B] pl-7 pr-2 text-sm text-[#111216] placeholder:text-[#4E5260]/70 outline-none transition-colors"
                />
              </div>
            </div>

            {/* Clean Full-Width Editorial Hairline Table/List for All 19 Regions */}
            {filteredRegions.length > 0 ? (
              <div className="border-t border-[#111216]/14 divide-y divide-[#111216]/14">
                {/* Desktop Column Header */}
                <div className="hidden lg:grid lg:grid-cols-12 gap-4 py-3 text-[11px] font-mono font-bold uppercase tracking-wider text-[#4E5260]">
                  <div className="col-span-4">Wilayah</div>
                  <div className="col-span-1 text-right">Total</div>
                  <div className="col-span-1 text-right">Atlet</div>
                  <div className="col-span-1 text-right">Tim</div>
                  <div className="col-span-2 text-right">Komunitas</div>
                  <div className="col-span-1 text-right">Venue</div>
                  <div className="col-span-2 text-right">Terverifikasi</div>
                </div>

                {filteredRegions.map((region) => {
                  const stat = liveMapStats[region.code];
                  const totalEntities = stat?.totalEntities ?? 0;
                  const players = stat?.players ?? 0;
                  const teams = stat?.teams ?? 0;
                  const communities = stat?.communities ?? 0;
                  const venues = stat?.venues ?? 0;
                  const verifiedCount = stat?.verified ?? region.verifiedCount ?? 0;

                  return (
                    <Link
                      key={region.code}
                      href={`/regions/${region.slug}`}
                      className="group py-4 px-2 -mx-2 hover:bg-[#111216]/[0.03] transition-colors grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-center"
                    >
                      {/* Region Name & Code */}
                      <div className="lg:col-span-4 flex items-baseline gap-3.5 min-w-0">
                        <span className="font-mono text-xs font-bold text-[#8A6208] w-10 shrink-0">
                          {region.code}
                        </span>
                        <div className="min-w-0">
                          <div className="font-heading text-xl font-black uppercase text-[#111216] group-hover:text-[#B80D3B] transition-colors truncate">
                            {region.name}
                          </div>
                          <div className="text-[11px] font-mono uppercase tracking-wider text-[#4E5260]">
                            {region.type === "kota" ? "Kota" : "Kabupaten"}
                            {region.isPilot ? " / Wilayah Pilot" : ""}
                          </div>
                        </div>
                      </div>

                      {/* Desktop Numeric Columns */}
                      <div className="hidden lg:block lg:col-span-1 text-right font-heading text-lg font-black text-[#111216] tabular-nums">
                        {totalEntities}
                      </div>
                      <div className="hidden lg:block lg:col-span-1 text-right font-mono text-xs font-bold text-[#4E5260] tabular-nums">
                        {players}
                      </div>
                      <div className="hidden lg:block lg:col-span-1 text-right font-mono text-xs font-bold text-[#4E5260] tabular-nums">
                        {teams}
                      </div>
                      <div className="hidden lg:block lg:col-span-2 text-right font-mono text-xs font-bold text-[#4E5260] tabular-nums">
                        {communities}
                      </div>
                      <div className="hidden lg:block lg:col-span-1 text-right font-mono text-xs font-bold text-[#4E5260] tabular-nums">
                        {venues}
                      </div>
                      <div className="hidden lg:flex lg:col-span-2 items-center justify-end gap-2 font-mono text-xs font-bold text-[#8A6208] tabular-nums">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{verifiedCount}</span>
                        <ChevronRight
                          className="w-4 h-4 text-[#4E5260] group-hover:text-[#B80D3B] group-hover:translate-x-0.5 transition-all ml-1"
                          aria-hidden="true"
                        />
                      </div>

                      {/* Mobile Compact Metrics Row (Total, Atlet, Verified on < sm; full on sm+) */}
                      <div className="flex lg:hidden items-center justify-between gap-2 pl-[54px] text-xs font-mono text-[#4E5260]">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                          <span>
                            <strong className="text-[#111216]">{totalEntities}</strong> Total
                          </span>
                          <span>
                            <strong className="text-[#111216]">{players}</strong> Atlet
                          </span>
                          <span className="hidden sm:inline">
                            <strong className="text-[#111216]">{teams}</strong> Tim
                          </span>
                          <span className="hidden sm:inline">
                            <strong className="text-[#111216]">{communities}</strong> Komunitas
                          </span>
                          <span className="hidden sm:inline">
                            <strong className="text-[#111216]">{venues}</strong> Venue
                          </span>
                          <span className="text-[#8A6208] font-bold">
                            {verifiedCount} Verified
                          </span>
                        </div>
                        <ChevronRight
                          className="w-4 h-4 text-[#4E5260] group-hover:text-[#B80D3B] shrink-0"
                          aria-hidden="true"
                        />
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="py-12 border-b border-[#111216]/14 text-sm text-[#4E5260]">
                Tidak ada wilayah yang cocok dengan pencarian Anda.
              </div>
            )}
          </RevealBlock>
        </div>
      </section>
    </div>
  );
}
