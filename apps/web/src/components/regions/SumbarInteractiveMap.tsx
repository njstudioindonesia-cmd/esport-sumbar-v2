"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck, MapPin, RefreshCw } from "lucide-react";
import { getSpecialCardMeta } from "@esport-sumbar/domain";
import { REGIONS_DETAIL } from "@/data/regions";
import {
  SUMBAR_MAP_VIEWBOX,
  SUMBAR_REGION_GEOMETRIES,
  SUMBAR_GEOMETRY_BY_CODE,
  NEIGHBOR_SUMATRA_BACKDROP,
  MENTAWAI_FRAME,
  type SumbarRegionGeometry,
} from "@/data/sumbar-map-geometry";
import type { RegionMapStat } from "@/lib/services/stats";

export type MapCategoryKey =
  | "all"
  | "player"
  | "team"
  | "community"
  | "venue"
  | "organizer"
  | "coach"
  | "campus"
  | "school";

interface CategoryTabSpec {
  id: MapCategoryKey;
  label: string;
  statKey: keyof Pick<
    RegionMapStat,
    | "totalEntities"
    | "players"
    | "teams"
    | "communities"
    | "venues"
    | "organizers"
    | "coaches"
    | "campuses"
    | "schools"
  >;
}

const CATEGORY_TABS: CategoryTabSpec[] = [
  { id: "all", label: "Semua", statKey: "totalEntities" },
  { id: "player", label: "Atlet", statKey: "players" },
  { id: "team", label: "Tim", statKey: "teams" },
  { id: "community", label: "Komunitas", statKey: "communities" },
  { id: "venue", label: "Venue", statKey: "venues" },
  { id: "organizer", label: "EO", statKey: "organizers" },
  { id: "coach", label: "Pelatih", statKey: "coaches" },
  { id: "campus", label: "Kampus", statKey: "campuses" },
  { id: "school", label: "Sekolah", statKey: "schools" },
];

interface EntityBreakdownSpec {
  entityType: Exclude<MapCategoryKey, "all">;
  label: string;
  statKey: keyof Pick<
    RegionMapStat,
    | "players"
    | "teams"
    | "coaches"
    | "communities"
    | "venues"
    | "organizers"
    | "campuses"
    | "schools"
  >;
}

const EIGHT_ENTITY_BREAKDOWN: EntityBreakdownSpec[] = [
  { entityType: "player", label: "Atlet", statKey: "players" },
  { entityType: "team", label: "Klub & Tim", statKey: "teams" },
  { entityType: "coach", label: "Pelatih", statKey: "coaches" },
  { entityType: "community", label: "Komunitas", statKey: "communities" },
  { entityType: "venue", label: "Venue / Arena", statKey: "venues" },
  { entityType: "organizer", label: "Event Organizer", statKey: "organizers" },
  { entityType: "campus", label: "UKM Kampus", statKey: "campuses" },
  { entityType: "school", label: "Ekskul Sekolah", statKey: "schools" },
];

const ENTITY_SHORT_LABEL: Record<string, string> = {
  player: "Atlet",
  coach: "Pelatih",
  team: "Tim",
  community: "Komunitas",
  venue: "Venue",
  organizer: "EO",
  campus: "Kampus",
  school: "Sekolah",
};

interface RegionPreviewProfile {
  id: string;
  slug: string;
  entityType: string;
  displayName: string;
  ign?: string | null;
  avatarUrl?: string | null;
  mainGameName?: string | null;
  mainGameShort?: string | null;
  verificationStatus?: string | null;
  specialCardType?: string | null;
  specialCardLabel?: string | null;
}

// Client-side session cache so hovering/switching back between regions is instant (0ms)
const regionProfilesCache = new Map<string, RegionPreviewProfile[]>();

function buildBaselineStatsMap(
  incoming?: Record<string, RegionMapStat>
): Record<string, RegionMapStat> {
  const result: Record<string, RegionMapStat> = {};
  for (const reg of REGIONS_DETAIL) {
    const existing = incoming?.[reg.code];
    result[reg.code] = {
      regionId: existing?.regionId || reg.id,
      regionName: existing?.regionName || reg.name,
      regionCode: reg.code,
      regionSlug: existing?.regionSlug || reg.slug,
      type: existing?.type || reg.type,
      totalEntities: Number(existing?.totalEntities) || 0,
      players: Number(existing?.players) || 0,
      coaches: Number(existing?.coaches) || 0,
      teams: Number(existing?.teams) || 0,
      communities: Number(existing?.communities) || 0,
      venues: Number(existing?.venues) || 0,
      organizers: Number(existing?.organizers) || 0,
      campuses: Number(existing?.campuses) || 0,
      schools: Number(existing?.schools) || 0,
      verified: Number(existing?.verified) || 0,
    };
  }
  return result;
}

function getChoroplethFill(count: number): string {
  if (count >= 20) return "#D8A93A";
  if (count >= 5) return "#9E1338";
  if (count >= 1) return "#4A232D";
  return "#1A1E29";
}

function getDefaultSelectedCode(statsMap: Record<string, RegionMapStat>): string {
  let bestCode = "PDG";
  let bestCount = -1;
  for (const reg of REGIONS_DETAIL) {
    const count = statsMap[reg.code]?.totalEntities ?? 0;
    if (count > bestCount && count > 0) {
      bestCount = count;
      bestCode = reg.code;
    }
  }
  return bestCode;
}

export interface SumbarInteractiveMapProps {
  initialMapStats?: Record<string, RegionMapStat>;
  onSelectRegion?: (regionCode: string) => void;
  title?: string;
  hideHeader?: boolean;
}

export function SumbarInteractiveMap({
  initialMapStats,
  onSelectRegion,
  title = "PETA PERSEBARAN EKOSISTEM SUMATERA BARAT",
  hideHeader = false,
}: SumbarInteractiveMapProps) {
  const [statsMap, setStatsMap] = useState<Record<string, RegionMapStat>>(() =>
    buildBaselineStatsMap(initialMapStats)
  );
  const [selectedCode, setSelectedCode] = useState<string>(() =>
    getDefaultSelectedCode(buildBaselineStatsMap(initialMapStats))
  );
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<MapCategoryKey>("all");
  const hasUserSelectedRef = useRef(false);

  const [previewProfiles, setPreviewProfiles] = useState<RegionPreviewProfile[]>([]);
  const [previewLoading, setPreviewLoading] = useState<boolean>(false);
  const [previewError, setPreviewError] = useState<boolean>(false);
  const [retryCounter, setRetryCounter] = useState<number>(0);

  // Sync if parent passes updated initialMapStats
  useEffect(() => {
    if (initialMapStats && Object.keys(initialMapStats).length > 0) {
      const normalized = buildBaselineStatsMap(initialMapStats);
      setStatsMap(normalized);
      if (!hasUserSelectedRef.current) {
        setSelectedCode(getDefaultSelectedCode(normalized));
      }
    }
  }, [initialMapStats]);

  // Self-hydrate from /api/stats if no initialMapStats were supplied
  useEffect(() => {
    const hasSeededData =
      initialMapStats &&
      Object.values(initialMapStats).some((s) => (s?.totalEntities ?? 0) > 0);
    if (hasSeededData) return;

    let cancelled = false;
    async function hydrateMapStats() {
      try {
        const res = await fetch("/api/stats");
        if (!res.ok || cancelled) return;
        const json = await res.json();
        if (!cancelled && json?.mapStats) {
          const normalized = buildBaselineStatsMap(json.mapStats);
          setStatsMap(normalized);
          if (!hasUserSelectedRef.current) {
            setSelectedCode(getDefaultSelectedCode(normalized));
          }
        }
      } catch {
        // Keep zeroed 19-region baseline cleanly
      }
    }
    hydrateMapStats();
    return () => {
      cancelled = true;
    };
  }, [initialMapStats]);

  // Fetch 2-3 live regional preview profiles with per-session client Map cache
  useEffect(() => {
    const cached = regionProfilesCache.get(selectedCode);
    if (cached && retryCounter === 0) {
      setPreviewProfiles(cached);
      setPreviewLoading(false);
      setPreviewError(false);
      return;
    }

    const controller = new AbortController();
    setPreviewLoading(true);
    setPreviewError(false);

    async function loadProfiles() {
      try {
        const res = await fetch(
          `/api/profiles?region_code=${encodeURIComponent(selectedCode)}&limit=3`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("fetch_failed");
        const json = await res.json();
        const items: RegionPreviewProfile[] = Array.isArray(json?.profiles)
          ? json.profiles.slice(0, 3)
          : [];
        regionProfilesCache.set(selectedCode, items);
        if (!controller.signal.aborted) {
          setPreviewProfiles(items);
          setPreviewLoading(false);
        }
      } catch (err: any) {
        if (err?.name === "AbortError") return;
        if (!controller.signal.aborted) {
          setPreviewProfiles([]);
          setPreviewLoading(false);
          setPreviewError(true);
        }
      }
    }

    loadProfiles();
    return () => controller.abort();
  }, [selectedCode, retryCounter]);

  const activeCategorySpec = useMemo(
    () => CATEGORY_TABS.find((t) => t.id === activeCategory) || CATEGORY_TABS[0],
    [activeCategory]
  );

  const getMetricForCode = useCallback(
    (code: string): number => {
      const stat = statsMap[code];
      if (!stat) return 0;
      return Number(stat[activeCategorySpec.statKey]) || 0;
    },
    [statsMap, activeCategorySpec]
  );

  const summaryCounts = useMemo(() => {
    let activeRegions = 0;
    let totalInCategory = 0;
    for (const reg of REGIONS_DETAIL) {
      const val = getMetricForCode(reg.code);
      totalInCategory += val;
      if (val > 0) activeRegions += 1;
    }
    return { activeRegions, totalInCategory };
  }, [getMetricForCode]);

  const handleSelectRegion = useCallback(
    (code: string) => {
      hasUserSelectedRef.current = true;
      setSelectedCode(code);
      setRetryCounter(0);
      onSelectRegion?.(code);
    },
    [onSelectRegion]
  );

  const handleRegionKeyDown = useCallback(
    (e: React.KeyboardEvent, code: string) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleSelectRegion(code);
      }
    },
    [handleSelectRegion]
  );

  const selectedStat = statsMap[selectedCode] || buildBaselineStatsMap()["PDG"];
  const selectedRegionDetail =
    REGIONS_DETAIL.find((r) => r.code === selectedCode) || REGIONS_DETAIL[0];

  const calloutCode = hoveredCode || selectedCode;
  const calloutGeo = SUMBAR_GEOMETRY_BY_CODE[calloutCode];
  const calloutCount = getMetricForCode(calloutCode);

  // Separate polygons so mainland counties render first, cities on top
  const baseRegionGeometries = useMemo(
    () => SUMBAR_REGION_GEOMETRIES.filter((g) => !g.isEnclaveCity),
    []
  );
  const enclaveCityGeometries = useMemo(
    () => SUMBAR_REGION_GEOMETRIES.filter((g) => g.isEnclaveCity),
    []
  );
  const cityMarkerNodes = useMemo(
    () => SUMBAR_REGION_GEOMETRIES.filter((g) => g.type === "kota"),
    []
  );

  // Quick-select chips sorted by highest active count across all 19 regions for 1-tap switching
  const quickRegions = useMemo(() => {
    return [...REGIONS_DETAIL].sort((a, b) => {
      const diff = getMetricForCode(b.code) - getMetricForCode(a.code);
      if (diff !== 0) return diff;
      if (a.code === "PDG") return -1;
      if (b.code === "PDG") return 1;
      return a.name.localeCompare(b.name);
    });
  }, [getMetricForCode]);

  const alphabeticalRegions = useMemo(
    () => [...REGIONS_DETAIL].sort((a, b) => a.name.localeCompare(b.name)),
    []
  );

  return (
    <div className="w-full flex flex-col">
      {/* Top Header Strip + Live Active Summary */}
      {!hideHeader && (
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-white/12">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest text-[#D8A93A]">
              <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>19 KABUPATEN &amp; KOTA</span>
              <span className="text-white/25">/</span>
              <span className="text-[#A8ABB6]">DATA LANGSUNG EKOSISTEM</span>
            </div>
            <h2 className="font-heading text-3xl sm:text-4xl font-black uppercase tracking-tight text-[#F7F6F2] mt-1 leading-[0.98]">
              {title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-6 font-mono text-xs border-t lg:border-t-0 border-white/10 pt-3 lg:pt-0">
            <div className="flex items-baseline gap-2">
              <span className="font-heading text-2xl font-black text-[#D8A93A] tabular-nums">
                {summaryCounts.activeRegions}/19
              </span>
              <span className="text-[11px] uppercase tracking-wider text-[#A8ABB6]">
                Wilayah Aktif
              </span>
            </div>
            <span className="text-white/20" aria-hidden="true">
              |
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-heading text-2xl font-black text-[#F7F6F2] tabular-nums">
                {summaryCounts.totalInCategory}
              </span>
              <span className="text-[11px] uppercase tracking-wider text-[#A8ABB6]">
                {activeCategory === "all" ? "Total Entitas" : activeCategorySpec.label}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Category Choropleth Filter Bar (Sliding Underline Style, Zero Pill Soup) */}
      <div
        role="tablist"
        aria-label="Filter kategori choropleth peta Sumatera Barat"
        className="flex items-center gap-5 sm:gap-6 overflow-x-auto scrollbar-none border-b border-white/10"
      >
        {CATEGORY_TABS.map((tab) => {
          const isActive = activeCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveCategory(tab.id)}
              className={`relative py-3.5 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer min-h-[44px] flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8A93A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0C10] ${
                isActive ? "text-[#F7F6F2]" : "text-[#A8ABB6] hover:text-[#F7F6F2]"
              }`}
            >
              <span>{tab.label}</span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#D91147]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Main Split Stage: 60% Choropleth Map Canvas + 40% Region Intelligence Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border-x border-b border-white/10 bg-[#14161D]">
        {/* LEFT 7 COLS (~60%): Authentic 19-Region Choropleth SVG Canvas */}
        <div className="lg:col-span-7 bg-[#0E1016] flex flex-col justify-between">
          <div className="relative w-full p-3 sm:p-5">
            {/* Pointer-Safe Active / Hovered Callout Pill (Top-Left, Zero Mouse Collision) */}
            <div
              aria-live="polite"
              className="flex items-center justify-between gap-3 pb-3 mb-1 border-b border-white/10"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[#1A1E29] border border-[#D8A93A]/40 text-[#D8A93A] shrink-0">
                  {calloutCode}
                </span>
                <span className="font-heading text-lg sm:text-xl font-black uppercase text-[#F7F6F2] truncate">
                  {calloutGeo?.name || selectedStat.regionName}
                </span>
              </div>
              <div className="font-mono text-xs text-[#A8ABB6] shrink-0 tabular-nums">
                <strong className="text-[#F7F6F2]">{calloutCount}</strong>{" "}
                {activeCategory === "all" ? "Entitas" : activeCategorySpec.label}
              </div>
            </div>

            {/* Interactive SVG Map */}
            <svg
              viewBox={SUMBAR_MAP_VIEWBOX}
              className="w-full h-auto max-h-[500px] select-none block"
              role="group"
              aria-label="Peta interaktif choropleth 19 Kabupaten dan Kota Provinsi Sumatera Barat"
            >
              {/* Ocean background */}
              <rect x="0" y="0" width="760" height="640" fill="#0B0D13" rx="6" />

              {/* Subtle neighboring provinces landmass silhouette */}
              <g aria-hidden="true">
                {NEIGHBOR_SUMATRA_BACKDROP.map((neighbor) => (
                  <g key={neighbor.id}>
                    <path
                      d={neighbor.path}
                      fill="#101218"
                      stroke="#1D2230"
                      strokeWidth="1"
                    />
                    <text
                      x={neighbor.labelX}
                      y={neighbor.labelY}
                      textAnchor="middle"
                      className="fill-[#4E5365] font-mono text-[10px] font-bold tracking-[0.22em] pointer-events-none"
                    >
                      {neighbor.label}
                    </text>
                  </g>
                ))}
              </g>

              {/* Subtle marine geography labels */}
              <g aria-hidden="true" className="pointer-events-none">
                <text
                  x="116"
                  y="214"
                  textAnchor="middle"
                  className="fill-[#3F4658] font-mono text-[9px] tracking-[0.25em]"
                >
                  SAMUDERA HINDIA
                </text>
                <text
                  x="312"
                  y="454"
                  textAnchor="middle"
                  transform="rotate(56 312 454)"
                  className="fill-[#3F4658] font-mono text-[8px] tracking-[0.22em]"
                >
                  SELAT MENTAWAI
                </text>
              </g>

              {/* Minimalist Compass + Scale Mark (Top-Right) */}
              <g aria-hidden="true" transform="translate(706, 44)">
                <circle cx="0" cy="0" r="18" fill="#101218" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
                <path d="M 0 -12 L 4 2 L 0 -1 L -4 2 Z" fill="#D8A93A" />
                <path d="M 0 12 L 3 2 L 0 4 L -3 2 Z" fill="#4E5365" />
                <text
                  x="0"
                  y="-22"
                  textAnchor="middle"
                  className="fill-[#A8ABB6] font-mono text-[9px] font-bold"
                >
                  U
                </text>
              </g>

              {/* Offshore Kepulauan Mentawai Cartographic Frame */}
              <g aria-hidden="true">
                <rect
                  x={MENTAWAI_FRAME.x}
                  y={MENTAWAI_FRAME.y}
                  width={MENTAWAI_FRAME.width}
                  height={MENTAWAI_FRAME.height}
                  rx="6"
                  fill="#0D1017"
                  stroke="rgba(216,169,58,0.28)"
                  strokeWidth="1"
                  strokeDasharray="4 3"
                />
                <text
                  x={MENTAWAI_FRAME.titleX}
                  y={MENTAWAI_FRAME.titleY}
                  className="fill-[#D8A93A] font-mono text-[9px] font-bold tracking-[0.14em]"
                >
                  KEPULAUAN MENTAWAI (MTW)
                </text>
                <path
                  d={MENTAWAI_FRAME.corridorPath}
                  fill="none"
                  stroke="rgba(216,169,58,0.34)"
                  strokeWidth="1.2"
                  strokeDasharray="3 4"
                />
              </g>

              {/* LAYER 1: Mainland Kabupaten + Kota Padang + Offshore Mentawai Polygons */}
              <g>
                {baseRegionGeometries.map((geo) => {
                  const count = getMetricForCode(geo.code);
                  const isSelected = selectedCode === geo.code;
                  const isHovered = hoveredCode === geo.code;
                  const fill = getChoroplethFill(count);
                  const isLightGoldFill = count >= 20;

                  return (
                    <g
                      key={geo.code}
                      role="button"
                      tabIndex={0}
                      aria-label={`${geo.name}, ${count} ${
                        activeCategory === "all" ? "entitas" : activeCategorySpec.label
                      }`}
                      aria-pressed={isSelected}
                      onClick={() => handleSelectRegion(geo.code)}
                      onKeyDown={(e) => handleRegionKeyDown(e, geo.code)}
                      onMouseEnter={() => setHoveredCode(geo.code)}
                      onMouseLeave={() => setHoveredCode((prev) => (prev === geo.code ? null : prev))}
                      className="cursor-pointer focus:outline-none group"
                    >
                      <path
                        d={geo.path}
                        fill={fill}
                        stroke={
                          isSelected
                            ? "#F6D776"
                            : isHovered
                            ? "#F7F6F2"
                            : "#0B0C10"
                        }
                        strokeWidth={isSelected ? 2.4 : isHovered ? 1.8 : 1.15}
                        strokeLinejoin="round"
                        className="transition-colors duration-150 group-focus-visible:stroke-[#F6D776] group-focus-visible:stroke-[3]"
                      />

                      {/* Region Code Label */}
                      <text
                        x={geo.labelX}
                        y={geo.labelY}
                        textAnchor="middle"
                        className={`font-mono font-bold pointer-events-none select-none ${
                          geo.isCapital ? "text-[11px]" : "text-[10px]"
                        } ${
                          isLightGoldFill
                            ? "fill-[#0B0C10]"
                            : isSelected || isHovered
                            ? "fill-[#F7F6F2]"
                            : "fill-[#C4C8D4]"
                        }`}
                      >
                        {geo.shortLabel}
                      </text>
                    </g>
                  );
                })}
              </g>

              {/* Subtle island micro-labels inside Mentawai frame */}
              <g aria-hidden="true" className="pointer-events-none">
                <text x="150" y="366" className="fill-[#6E7487] font-mono text-[8px]">
                  Siberut
                </text>
                <text x="196" y="454" className="fill-[#6E7487] font-mono text-[8px]">
                  Sipora
                </text>
                <text x="154" y="516" className="fill-[#6E7487] font-mono text-[8px]">
                  Pagai
                </text>
              </g>

              {/* LAYER 2: Enclave & Coastal City Polygons */}
              <g>
                {enclaveCityGeometries.map((geo) => {
                  const count = getMetricForCode(geo.code);
                  const isSelected = selectedCode === geo.code;
                  const isHovered = hoveredCode === geo.code;
                  const fill = getChoroplethFill(count);

                  return (
                    <path
                      key={`poly-${geo.code}`}
                      d={geo.path}
                      fill={fill}
                      stroke={
                        isSelected
                          ? "#F6D776"
                          : isHovered
                          ? "#F7F6F2"
                          : "rgba(247,246,242,0.55)"
                      }
                      strokeWidth={isSelected ? 2.2 : 1.2}
                      strokeLinejoin="round"
                      className="cursor-pointer transition-colors duration-150"
                      onClick={() => handleSelectRegion(geo.code)}
                      onMouseEnter={() => setHoveredCode(geo.code)}
                      onMouseLeave={() => setHoveredCode((prev) => (prev === geo.code ? null : prev))}
                    />
                  );
                })}
              </g>

              {/* LAYER 3: Accessible High-Contrast City Marker Nodes (7 Kota) */}
              <g>
                {cityMarkerNodes.map((city: SumbarRegionGeometry) => {
                  const mx = city.markerX ?? city.labelX;
                  const my = city.markerY ?? city.labelY;
                  const count = getMetricForCode(city.code);
                  const isSelected = selectedCode === city.code;
                  const isHovered = hoveredCode === city.code;

                  return (
                    <g
                      key={`node-${city.code}`}
                      role="button"
                      tabIndex={0}
                      aria-label={`${city.name}, ${count} ${
                        activeCategory === "all" ? "entitas" : activeCategorySpec.label
                      }`}
                      aria-pressed={isSelected}
                      onClick={() => handleSelectRegion(city.code)}
                      onKeyDown={(e) => handleRegionKeyDown(e, city.code)}
                      onMouseEnter={() => setHoveredCode(city.code)}
                      onMouseLeave={() => setHoveredCode((prev) => (prev === city.code ? null : prev))}
                      className="cursor-pointer focus:outline-none group"
                    >
                      {/* Generous invisible hit area so small enclave cities are always effortless to click */}
                      <circle cx={mx} cy={my} r="16" fill="transparent" />

                      {/* Keyboard focus ring (R-32 visible focus indicator) */}
                      <circle
                        cx={mx}
                        cy={my}
                        r="13"
                        fill="none"
                        stroke="transparent"
                        strokeWidth="2"
                        className="group-focus-visible:stroke-[#F6D776]"
                      />

                      {(isSelected || city.isCapital) && (
                        <circle
                          cx={mx}
                          cy={my}
                          r={city.isCapital ? 10 : 9}
                          fill="none"
                          stroke={isSelected ? "#F6D776" : "#D8A93A"}
                          strokeWidth={isSelected ? "1.8" : "1.2"}
                          opacity={isSelected ? 1 : 0.7}
                        />
                      )}

                      <circle
                        cx={mx}
                        cy={my}
                        r={city.isCapital ? 5.5 : 4.5}
                        fill={
                          isSelected
                            ? "#F6D776"
                            : isHovered
                            ? "#F7F6F2"
                            : count >= 20
                            ? "#D8A93A"
                            : count > 0
                            ? "#D91147"
                            : "#F7F6F2"
                        }
                        stroke="#0B0C10"
                        strokeWidth="1.6"
                      />

                      {!city.isCapital && (
                        <text
                          x={city.labelX}
                          y={city.labelY}
                          textAnchor="middle"
                          className={`font-mono text-[9px] font-bold pointer-events-none select-none ${
                            isSelected
                              ? "fill-[#F6D776]"
                              : isHovered
                              ? "fill-[#F7F6F2]"
                              : "fill-[#E2E4EC]"
                          }`}
                          style={{ paintOrder: "stroke", stroke: "#0B0C10", strokeWidth: 3 }}
                        >
                          {city.shortLabel}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>

            {/* Bottom Legend + Scale Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 mt-1 border-t border-white/10 text-[11px] font-mono text-[#A8ABB6]">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#1A1E29] border border-white/15" />
                  <span>0</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#4A232D] border border-white/15" />
                  <span>1-4</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#9E1338] border border-white/15" />
                  <span>5-19</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#D8A93A] border border-white/15" />
                  <span>20+ Entitas</span>
                </span>
              </div>

              <div className="flex items-center gap-2 text-[10px] text-[#8B8F9C]">
                <span className="inline-block w-8 h-[2px] bg-[#A8ABB6]/60" />
                <span>Skala ~50 km</span>
              </div>
            </div>
          </div>

          {/* Single-Row Quick-Selector Pill Strip + Compact Region Jump Select */}
          <div className="border-t border-white/10 bg-[#11131A] px-3 sm:px-5 py-3 flex items-center gap-2">
            <div className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              {quickRegions.map((reg) => {
                const isSelected = selectedCode === reg.code;
                const val = getMetricForCode(reg.code);
                return (
                  <button
                    key={reg.code}
                    type="button"
                    onClick={() => handleSelectRegion(reg.code)}
                    aria-pressed={isSelected}
                    className={`min-h-[44px] px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs font-mono font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8A93A] ${
                      isSelected
                        ? "bg-[#D91147] border-[#D91147] text-white"
                        : "bg-[#14161D] border-white/12 text-[#A8ABB6] hover:border-white/30 hover:text-[#F7F6F2]"
                    }`}
                  >
                    <span>{reg.code}</span>
                    <span
                      className={`tabular-nums ${
                        isSelected ? "text-white/90" : "text-[#D8A93A]"
                      }`}
                    >
                      {val}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="shrink-0">
              <label htmlFor="sumbar-region-select" className="sr-only">
                Pilih cepat dari 19 wilayah Sumatera Barat
              </label>
              <select
                id="sumbar-region-select"
                value={selectedCode}
                onChange={(e) => handleSelectRegion(e.target.value)}
                aria-label="Pilih wilayah Sumatera Barat"
                className="w-[88px] sm:w-48 min-h-[44px] px-2.5 sm:px-3 bg-[#1A1E29] border border-white/15 focus:border-[#D8A93A] rounded-lg text-xs font-semibold text-[#F7F6F2] outline-none cursor-pointer"
              >
                {alphabeticalRegions.map((reg) => {
                  const val = getMetricForCode(reg.code);
                  return (
                    <option key={reg.code} value={reg.code}>
                      {reg.name} ({reg.code}) : {val}{" "}
                      {activeCategory === "all" ? "Entitas" : activeCategorySpec.label}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
        </div>

        {/* RIGHT 5 COLS (~40%): Region Intelligence Inspector Panel (Anti-Box Hairline Architecture) */}
        <div className="lg:col-span-5 bg-[#14161D] border-t lg:border-t-0 lg:border-l border-white/10 p-4 sm:p-6 flex flex-col justify-between gap-4 sm:gap-6">
          <div className="flex flex-col gap-4 sm:gap-5">
            {/* Inspector Header */}
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider mb-1.5">
                <span className="px-2 py-0.5 rounded bg-[#0B0C10] border border-[#D8A93A]/40 text-[#D8A93A] font-bold">
                  {selectedStat.regionCode}
                </span>
                <span className="text-[#A8ABB6]">
                  {selectedStat.type === "kota" ? "Kota Otonom" : "Kabupaten"}
                </span>
                <span className="text-white/20">/</span>
                <span className="text-[#D8A93A] inline-flex items-center gap-1 font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{selectedStat.verified} Terverifikasi</span>
                </span>
              </div>

              <div className="flex items-end justify-between gap-4">
                <h3 className="font-heading text-2xl sm:text-4xl font-black uppercase tracking-tight text-[#F7F6F2] leading-[0.96]">
                  {selectedStat.regionName}
                </h3>
                <div className="text-right shrink-0">
                  <span className="font-heading text-3xl sm:text-4xl font-black text-[#D8A93A] tabular-nums leading-none block">
                    {selectedStat.totalEntities}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#A8ABB6]">
                    Total Entitas
                  </span>
                </div>
              </div>

              <p className="hidden sm:block text-xs text-[#A8ABB6] leading-relaxed mt-2">
                {selectedRegionDetail.description}
              </p>
            </div>

            {/* Anti-Box 2-Column Hairline 8-Entity Breakdown Grid */}
            <div>
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#8B8F9C] pb-2">
                <span>Sebaran 8 Bidang Ekosistem</span>
              </div>
              <div className="grid grid-cols-2 border-t border-white/10">
                {EIGHT_ENTITY_BREAKDOWN.map((item, idx) => {
                  const val = Number(selectedStat[item.statKey]) || 0;
                  const isRightCol = idx % 2 === 1;
                  return (
                    <Link
                      key={item.entityType}
                      href={`/regions/${selectedStat.regionSlug}?type=${item.entityType}`}
                      className={`py-2.5 px-2.5 border-b border-white/10 ${
                        isRightCol ? "border-l border-white/10" : ""
                      } hover:bg-white/[0.04] transition-colors flex items-center justify-between gap-2 group min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D8A93A]`}
                    >
                      <span className="text-xs text-[#A8ABB6] group-hover:text-[#F7F6F2] transition-colors truncate">
                        {item.label}
                      </span>
                      <span
                        className={`font-heading text-lg font-black tabular-nums shrink-0 ${
                          val > 0 ? "text-[#F7F6F2] group-hover:text-[#D8A93A]" : "text-[#6E7487]"
                        }`}
                      >
                        {val}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Live Regional Profiles Preview (2-3 Real Profiles from DB) */}
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#D8A93A]">
                  Profil Terbaru di {selectedStat.regionName}
                </span>
                <span className="font-mono text-[10px] text-[#8B8F9C]">Live DB</span>
              </div>

              {previewLoading ? (
                <div className="divide-y divide-white/10" aria-busy="true">
                  {[0, 1, 2].map((idx) => (
                    <div key={idx} className="py-3 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-white/10 animate-pulse shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3.5 w-32 rounded bg-white/10 animate-pulse" />
                        <div className="h-2.5 w-24 rounded bg-white/[0.06] animate-pulse" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : previewError ? (
                <div className="py-4 flex items-center justify-between gap-3 text-xs text-[#A8ABB6]">
                  <span>Gagal memuat pratinjau profil wilayah ini.</span>
                  <button
                    type="button"
                    onClick={() => {
                      regionProfilesCache.delete(selectedCode);
                      setRetryCounter((c) => c + 1);
                    }}
                    className="min-h-[36px] px-3 rounded-lg border border-white/15 hover:bg-white/10 text-[#F7F6F2] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Coba Lagi</span>
                  </button>
                </div>
              ) : previewProfiles.length === 0 ? (
                <p className="py-4 text-xs text-[#A8ABB6] leading-relaxed">
                  Belum ada profil terdaftar di wilayah ini.
                </p>
              ) : (
                <div className="divide-y divide-white/10">
                  {previewProfiles.map((p) => {
                    const labelName = p.ign || p.displayName;
                    const initials = labelName.slice(0, 2).toUpperCase();
                    const entityLabel = ENTITY_SHORT_LABEL[p.entityType] || p.entityType;
                    const specialMeta = getSpecialCardMeta(p.specialCardType);

                    return (
                      <Link
                        key={p.id}
                        href={`/${p.entityType}/${p.slug}`}
                        className="py-2.5 px-1.5 -mx-1.5 hover:bg-white/[0.04] transition-colors flex items-center justify-between gap-3 group min-h-[52px]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-lg overflow-hidden bg-[#0B0C10] border border-white/15 shrink-0 flex items-center justify-center">
                            {p.avatarUrl ? (
                              <img
                                src={p.avatarUrl}
                                alt={labelName}
                                width={36}
                                height={36}
                                className="w-full h-full object-cover object-top"
                              />
                            ) : (
                              <span className="font-heading text-xs font-black text-[#D8A93A]">
                                {initials}
                              </span>
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-heading text-base font-extrabold uppercase text-[#F7F6F2] group-hover:text-[#D8A93A] transition-colors truncate">
                                {labelName}
                              </span>
                              {p.verificationStatus === "verified" && (
                                <ShieldCheck
                                  className="w-3.5 h-3.5 text-[#D8A93A] shrink-0"
                                  aria-label="Terverifikasi"
                                />
                              )}
                              {specialMeta && (
                                <span
                                  className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase shrink-0 border"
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
                            <span className="font-mono text-[11px] text-[#A8ABB6] block truncate">
                              {entityLabel}
                              {p.mainGameShort || p.mainGameName
                                ? ` / ${p.mainGameShort || p.mainGameName}`
                                : ""}
                            </span>
                          </div>
                        </div>

                        <ArrowRight
                          className="w-4 h-4 text-[#8B8F9C] group-hover:text-[#D8A93A] shrink-0 transition-colors"
                          aria-hidden="true"
                        />
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Primary CTA to Full Region Detail Page */}
          <div className="pt-2">
            <Link
              href={`/regions/${selectedStat.regionSlug}`}
              className="w-full min-h-[46px] px-5 py-3 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] active:scale-[0.985] text-white text-xs sm:text-sm font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D776] focus-visible:ring-offset-2 focus-visible:ring-offset-[#14161D]"
            >
              <span>Lihat Detail Daerah</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
