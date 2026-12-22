"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Search, ChevronRight, ArrowRight, MapPin } from "lucide-react";
import { REGIONS_DETAIL, RegionDetail } from "@/data/regions";
import { RevealBlock } from "@/components/motion/EditorialMotion";

const REGION_COORDINATES: Record<string, { x: number; y: number }> = {
  PAS: { x: 320, y: 80 },
  PSB: { x: 230, y: 120 },
  AGM: { x: 300, y: 160 },
  BKT: { x: 345, y: 165 },
  LPK: { x: 420, y: 150 },
  PYK: { x: 400, y: 175 },
  PPJ: { x: 330, y: 205 },
  TND: { x: 375, y: 215 },
  PRM: { x: 260, y: 230 },
  PDP: { x: 285, y: 245 },
  PDG: { x: 305, y: 295 },
  SWL: { x: 440, y: 240 },
  SLK: { x: 380, y: 275 },
  KSL: { x: 400, y: 310 },
  SJJ: { x: 470, y: 280 },
  DHM: { x: 530, y: 350 },
  SLS: { x: 430, y: 380 },
  PSS: { x: 350, y: 440 },
  MTW: { x: 120, y: 360 },
};

const FILTER_TABS = [
  { id: "all" as const, label: "Semua (19)" },
  { id: "kota" as const, label: "7 Kota" },
  { id: "kabupaten" as const, label: "12 Kabupaten" },
];

export function DesktopRegionsView() {
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const [filterType, setFilterType] = useState<"all" | "kota" | "kabupaten">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeRegion, setActiveRegion] = useState<RegionDetail>(
    REGIONS_DETAIL.find((r) => r.code === "PDG") || REGIONS_DETAIL[0]
  );
  const [liveMapStats, setLiveMapStats] = useState<Record<string, any>>({});

  useEffect(() => {
    async function loadStats() {
      try {
        const res = await fetch("/api/stats");
        if (res.ok) {
          const json = await res.json();
          if (json.mapStats) {
            setLiveMapStats(json.mapStats);
          }
        }
      } catch {
        // Ignored gracefully
      }
    }
    loadStats();
  }, []);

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

  const activeVerifiedCount =
    liveMapStats[activeRegion.code]?.verified ?? activeRegion.verifiedCount ?? 0;

  return (
    <div className="w-full flex flex-col">
      {/* Band 1: Arena Obsidian Masthead + Interactive Schematic Map Stage */}
      <section className="bg-[#0B0C10] text-[#F7F6F2] border-b border-white/12 py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="Navigasi halaman"
            className="flex items-center gap-2 text-xs font-mono text-[#8B8F9C] mb-6"
          >
            <Link href="/" className="hover:text-[#F7F6F2] transition-colors">
              Beranda
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-[#D8A93A] font-bold">19 Wilayah</span>
          </nav>

          {/* Header Strip */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/12">
            <div>
              <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Peta Geografis Sumatera Barat</span>
              </span>
              <h1 className="font-heading text-4xl sm:text-6xl font-black uppercase tracking-tight text-[#F7F6F2] mt-2 leading-[0.95]">
                19 Wilayah Ranah Minang
              </h1>
            </div>

            <div className="flex items-center gap-6 border-t md:border-t-0 border-white/12 pt-4 md:pt-0">
              <div className="flex items-center gap-2 text-xs font-mono text-[#A8ABB6]">
                <span className="w-2 h-2 rounded-full bg-[#2BB673]" aria-hidden="true" />
                <span>19 Wilayah Terdata</span>
              </div>
              <span className="text-white/20">/</span>
              <span className="text-xs font-mono text-[#D8A93A] uppercase">
                7 Kota &amp; 12 Kabupaten
              </span>
            </div>
          </div>

          {/* 12-Column Editorial Map + Active Region Inspector (Zero Nested Boxes) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 pt-8 items-center">
            {/* Left 7 Cols: Interactive SVG Schematic Map */}
            <div className="lg:col-span-7 flex flex-col">
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[#8B8F9C] mb-3">
                <span>Peta Interaktif Sebaran</span>
                <span className="text-[#D8A93A]">Klik titik wilayah untuk membuka direktori</span>
              </div>

              <div className="w-full py-2 border-y border-white/10">
                <svg
                  viewBox="0 0 620 500"
                  className="w-full h-auto max-h-[420px]"
                  role="img"
                  aria-label="Peta skematik 19 Kota dan Kabupaten Sumatera Barat"
                >
                  {/* Connecting Geographic Corridors */}
                  <g
                    stroke="rgba(247,246,242,0.14)"
                    strokeWidth="1.2"
                    strokeDasharray="3 4"
                  >
                    <line x1="320" y1="80" x2="230" y2="120" />
                    <line x1="320" y1="80" x2="300" y2="160" />
                    <line x1="300" y1="160" x2="345" y2="165" />
                    <line x1="345" y1="165" x2="400" y2="175" />
                    <line x1="400" y1="175" x2="420" y2="150" />
                    <line x1="345" y1="165" x2="330" y2="205" />
                    <line x1="330" y1="205" x2="375" y2="215" />
                    <line x1="300" y1="160" x2="285" y2="245" />
                    <line x1="285" y1="245" x2="260" y2="230" />
                    <line x1="285" y1="245" x2="305" y2="295" />
                    <line x1="375" y1="215" x2="380" y2="275" />
                    <line x1="380" y1="275" x2="440" y2="240" />
                    <line x1="440" y1="240" x2="470" y2="280" />
                    <line x1="380" y1="275" x2="400" y2="310" />
                    <line x1="470" y1="280" x2="530" y2="350" />
                    <line x1="400" y1="310" x2="430" y2="380" />
                    <line x1="305" y1="295" x2="350" y2="440" />
                    <line
                      x1="305"
                      y1="295"
                      x2="120"
                      y2="360"
                      stroke="#D8A93A"
                      strokeWidth="1"
                      strokeDasharray="4 4"
                      opacity="0.45"
                    />
                  </g>

                  {REGIONS_DETAIL.map((region) => {
                    const coords = REGION_COORDINATES[region.code] || { x: 300, y: 250 };
                    const isSelected = activeRegion.code === region.code;
                    const isCity = region.type === "kota";

                    return (
                      <g
                        key={region.code}
                        className="cursor-pointer"
                        onClick={() => router.push(`/regions/${region.slug}`)}
                        onMouseEnter={() => setActiveRegion(region)}
                      >
                        {(isSelected || region.isPilot) && (
                          <circle
                            cx={coords.x}
                            cy={coords.y}
                            r={isSelected ? 20 : 14}
                            fill="none"
                            stroke={isSelected ? "#D91147" : "#D8A93A"}
                            strokeWidth={isSelected ? "1.8" : "1"}
                            opacity={isSelected ? 0.9 : 0.45}
                          />
                        )}

                        <circle
                          cx={coords.x}
                          cy={coords.y}
                          r={isCity ? 9 : 7}
                          fill={
                            isSelected
                              ? "#D91147"
                              : region.isPilot
                              ? "#D8A93A"
                              : "#2BB673"
                          }
                          stroke="#0B0C10"
                          strokeWidth="2.5"
                        />

                        <text
                          x={coords.x}
                          y={coords.y - 13}
                          textAnchor="middle"
                          className={`font-mono font-bold transition-colors ${
                            isSelected
                              ? "fill-[#F7F6F2] text-[11px]"
                              : "fill-[#A8ABB6] text-[9px]"
                          }`}
                        >
                          {region.code}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-3 text-[11px] font-mono text-[#A8ABB6]">
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#2BB673]" />
                  <span>Wilayah Aktif</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D8A93A]" />
                  <span>Wilayah Pilot</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D91147]" />
                  <span>Sedang Dipilih</span>
                </span>
              </div>
            </div>

            {/* Right 5 Cols: Open Architectural Region Inspector */}
            <div className="lg:col-span-5 lg:border-l lg:border-white/12 lg:pl-10 flex flex-col gap-6">
              <div>
                <div className="flex items-center gap-3 text-xs font-mono uppercase tracking-widest mb-2">
                  <span className="text-[#D8A93A] font-bold">{activeRegion.code}</span>
                  <span className="text-[#8B8F9C]">/</span>
                  <span className="text-[#A8ABB6]">
                    {activeRegion.type === "kota" ? "Kota Otonom" : "Kabupaten"}
                  </span>
                  {activeRegion.isPilot && (
                    <>
                      <span className="text-[#8B8F9C]">/</span>
                      <span className="text-[#FF4D79] font-bold">Pilot</span>
                    </>
                  )}
                </div>

                <h2 className="font-heading text-4xl sm:text-5xl font-black uppercase text-[#F7F6F2] leading-[0.95]">
                  {activeRegion.name}
                </h2>
                <p className="text-sm text-[#A8ABB6] mt-3 leading-relaxed">
                  Direktori publik atlet, pelatih, tim, event organizer, komunitas, venue, kampus,
                  dan sekolah yang berdomisili di {activeRegion.name}.
                </p>
              </div>

              <div className="grid grid-cols-2 divide-x divide-white/12 border-y border-white/12 py-4">
                <div className="pr-5">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#8B8F9C] block">
                    Terverifikasi
                  </span>
                  <span className="font-heading text-4xl font-black text-[#D8A93A] tabular-nums">
                    {activeVerifiedCount}
                  </span>
                </div>
                <div className="pl-5">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#8B8F9C] block">
                    Kode ESPORT ID
                  </span>
                  <span className="font-mono text-xl font-bold text-[#F7F6F2] mt-1.5 block">
                    ESB-{activeRegion.code}
                  </span>
                </div>
              </div>

              <div>
                <Link
                  href={`/regions/${activeRegion.slug}`}
                  className="btn-v5-primary text-xs uppercase tracking-wider"
                >
                  <span>Buka Direktori {activeRegion.name}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 2: Warm Editorial Stone Hairline Index of All 19 Regions */}
      <section className="bg-[#F3F0E8] text-[#111216] py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealBlock>
            {/* Sliding-Underline Filter Tabs + Search */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#111216]/14 pb-4 mb-8">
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
                  className="w-full min-h-[42px] bg-transparent border-b border-[#111216]/25 focus:border-[#B80D3B] pl-7 pr-2 text-sm text-[#111216] placeholder:text-[#4E5260]/70 outline-none transition-colors"
                />
              </div>
            </div>

            {/* Clean 2-Column Editorial Hairline Directory */}
            {filteredRegions.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 border-t border-[#111216]/14">
                {filteredRegions.map((region) => {
                  const verifiedCount =
                    liveMapStats[region.code]?.verified ?? region.verifiedCount ?? 0;
                  return (
                    <Link
                      key={region.code}
                      href={`/regions/${region.slug}`}
                      onMouseEnter={() => setActiveRegion(region)}
                      className="group py-4 border-b border-[#111216]/14 flex items-center justify-between gap-4 hover:bg-[#111216]/[0.025] px-2 -mx-2 transition-colors"
                    >
                      <div className="flex items-baseline gap-4 min-w-0">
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

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-mono text-[#4E5260] tabular-nums">
                          <strong className="text-[#111216]">{verifiedCount}</strong> Terverifikasi
                        </span>
                        <ChevronRight className="w-4 h-4 text-[#4E5260] group-hover:text-[#B80D3B] group-hover:translate-x-0.5 transition-all" />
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
