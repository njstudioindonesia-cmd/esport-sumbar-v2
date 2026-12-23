"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, Pause, Play } from "lucide-react";
import type { AdBannerItem, AdTier } from "@/lib/services/ads";

export interface AdBannerSlotProps {
  ads?: AdBannerItem[];
  tier: AdTier;
  placementSlot: string;
  fallbackPlacements?: string[];
  tone?: "dark" | "light";
  className?: string;
}

const IMPRESSION_DEDUP_MS = 30 * 60 * 1000; // 30 minutes per session
const DWELL_TIME_MS = 1000; // IAB standard >= 1s continuous >= 50% viewability
const ROTATION_INTERVAL_MS = 7000;

const PLACEMENT_META: Record<string, { label: string; dimensions: string }> = {
  home_premium_prime: {
    label: "Beranda Prime · Bawah Hero & Sponsor Bar",
    dimensions: "Desktop 1200×260 px · Mobile 720×280 px",
  },
  tournaments_premium_top: {
    label: "Turnamen Atas · Puncak Jadwal Kompetisi",
    dimensions: "Desktop 1200×260 px · Mobile 720×280 px",
  },
  leaderboard_premium_top: {
    label: "Peringkat Atas · Puncak Podium OVR",
    dimensions: "Desktop 1200×260 px · Mobile 720×280 px",
  },
  home_standard_mid: {
    label: "Beranda Tengah · Transisi Peringkat & Galeri Kartu",
    dimensions: "Desktop 970×180 px · Mobile 640×220 px",
  },
  explore_standard_mid: {
    label: "Jelajah Direktori · Atas Daftar Ekosistem",
    dimensions: "Desktop 970×180 px · Mobile 640×220 px",
  },
  news_standard_mid: {
    label: "Berita & Agenda · Bawah Laporan Utama",
    dimensions: "Desktop 970×180 px · Mobile 640×220 px",
  },
  news_detail_basic: {
    label: "Detail Artikel · Bawah Isi Berita",
    dimensions: "Desktop 728×110 px · Mobile 640×160 px",
  },
  profile_basic_footer: {
    label: "Profil Publik · Footer Halaman Entitas",
    dimensions: "Desktop 728×110 px · Mobile 640×160 px",
  },
  directory_basic_inline: {
    label: "Direktori Entitas · Bagian Bawah Katalog",
    dimensions: "Desktop 728×110 px · Mobile 640×160 px",
  },
};

const TIER_SPEC: Record<
  AdTier,
  {
    tierTitle: string;
    badgeLabel: string;
    badgeClass: string;
    placeholderPillDark: string;
    placeholderPillLight: string;
    accentLine: string;
    aspectClass: string;
    radiusClass: string;
    desktopWidth: number;
    desktopHeight: number;
    mobileWidth: number;
    mobileHeight: number;
    defaultDimensions: string;
  }
> = {
  premium: {
    tierTitle: "PREMIUM",
    badgeLabel: "SPONSOR UTAMA",
    badgeClass: "bg-[#D8A93A] text-[#0B0C10]",
    placeholderPillDark: "bg-[#D8A93A]/18 text-[#FDE68A] border border-[#D8A93A]/45",
    placeholderPillLight: "bg-[#D8A93A]/18 text-[#7C5600] border border-[#D8A93A]/55",
    accentLine: "bg-[#D8A93A]",
    aspectClass: "aspect-[16/7] sm:aspect-[5/1]",
    radiusClass: "rounded-lg",
    desktopWidth: 1200,
    desktopHeight: 240,
    mobileWidth: 720,
    mobileHeight: 315,
    defaultDimensions: "Desktop 1200×260 px · Mobile 720×280 px",
  },
  standard: {
    tierTitle: "STANDARD",
    badgeLabel: "PARTNER",
    badgeClass: "bg-[#11131A]/90 text-[#F7F6F2] border border-white/20",
    placeholderPillDark: "bg-[#D91147]/18 text-[#FF85A5] border border-[#D91147]/45",
    placeholderPillLight: "bg-[#D91147]/12 text-[#9E0B33] border border-[#D91147]/40",
    accentLine: "bg-[#D91147]",
    aspectClass: "aspect-[16/6] sm:aspect-[5.4/1]",
    radiusClass: "rounded-lg",
    desktopWidth: 970,
    desktopHeight: 180,
    mobileWidth: 640,
    mobileHeight: 240,
    defaultDimensions: "Desktop 970×180 px · Mobile 640×220 px",
  },
  basic: {
    tierTitle: "BASIC",
    badgeLabel: "IKLAN",
    badgeClass: "bg-[#11131A]/90 text-[#A8ABB6] border border-white/15",
    placeholderPillDark: "bg-white/[0.07] text-[#D5D7E0] border border-white/20",
    placeholderPillLight: "bg-[#111216]/[0.07] text-[#353845] border border-[#111216]/25",
    accentLine: "bg-[#8B8F9C]",
    aspectClass: "aspect-[4/1] sm:aspect-[6.6/1]",
    radiusClass: "rounded-md",
    desktopWidth: 728,
    desktopHeight: 110,
    mobileWidth: 640,
    mobileHeight: 160,
    defaultDimensions: "Desktop 728×110 px · Mobile 640×160 px",
  },
};

function sanitizeClientTargetUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || /[\u0000-\u001F\u007F]/.test(trimmed)) {
    return null;
  }
  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.startsWith("/\\") || trimmed.includes("\\")) {
      return null;
    }
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "169.254.169.254" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function sanitizeClientImageUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || /[\u0000-\u001F\u007F]/.test(trimmed)) {
    return null;
  }
  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.startsWith("/\\") || trimmed.includes("\\")) {
      return null;
    }
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    const host = parsed.hostname.toLowerCase();
    const envHost = (() => {
      try {
        return process.env.NEXT_PUBLIC_SUPABASE_URL
          ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname.toLowerCase()
          : null;
      } catch {
        return null;
      }
    })();
    if (
      host.endsWith(".supabase.co") ||
      host.endsWith(".supabase.in") ||
      (envHost && host === envHost)
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function detectDeviceType(): "desktop" | "mobile" {
  if (typeof window === "undefined") return "desktop";
  return window.innerWidth < 768 ? "mobile" : "desktop";
}

function sendAdEvent(
  bannerId: string,
  eventType: "impression" | "click",
  placementSlot: string
) {
  if (typeof window === "undefined" || !bannerId) return;
  const payload = JSON.stringify({
    bannerId,
    eventType,
    placementSlot,
    deviceType: detectDeviceType(),
  });

  try {
    if (
      eventType === "click" &&
      typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function"
    ) {
      const blob = new Blob([payload], { type: "application/json" });
      if (navigator.sendBeacon("/api/ads/track", blob)) {
        return;
      }
    }
    fetch("/api/ads/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Non-blocking ad telemetry
  }
}

export function AdBannerSlot({
  ads = [],
  tier,
  placementSlot,
  fallbackPlacements,
  tone = "dark",
  className = "",
}: AdBannerSlotProps) {
  const [liveAds, setLiveAds] = useState<AdBannerItem[] | null>(null);
  const placementsQuery = useMemo(() => {
    const unique = Array.from(
      new Set([placementSlot, ...(fallbackPlacements || [])].filter(Boolean))
    );
    return unique.join(",");
  }, [placementSlot, fallbackPlacements]);

  // Live non-blocking refresh from /api/ads (no-store) so Admin publishes appear immediately even behind warm CDN cache
  useEffect(() => {
    if (typeof window === "undefined" || !placementsQuery) return;
    let cancelled = false;
    const controller = new AbortController();

    fetch(`/api/ads?placements=${encodeURIComponent(placementsQuery)}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json || !Array.isArray(json.ads)) return;
        setLiveAds(json.ads);
      })
      .catch(() => {
        // Keep initial SSR props if client refresh fails or aborts
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [placementsQuery]);

  const effectiveAds = liveAds !== null ? liveAds : ads;

  const validAds = useMemo(() => {
    return (effectiveAds || [])
      .map((ad) => {
        const safeDesktop = sanitizeClientImageUrl(ad.desktopImageUrl);
        if (!safeDesktop) return null;
        const safeMobile = sanitizeClientImageUrl(ad.mobileImageUrl) || safeDesktop;
        return {
          ...ad,
          desktopImageUrl: safeDesktop,
          mobileImageUrl: safeMobile,
          targetUrl: sanitizeClientTargetUrl(ad.targetUrl),
        };
      })
      .filter((ad): ad is AdBannerItem => ad !== null);
  }, [effectiveAds]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
      if (e.matches) setIsPaused(true);
    };
    const syncInitial = () => {
      if (mq.matches) {
        setPrefersReducedMotion(true);
        setIsPaused(true);
      }
    };
    syncInitial();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const goToNext = useCallback(() => {
    if (validAds.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % validAds.length);
  }, [validAds.length]);

  const goToPrev = useCallback(() => {
    if (validAds.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + validAds.length) % validAds.length);
  }, [validAds.length]);

  // Multi-ad rotation respecting hover, focus, manual pause, and prefers-reduced-motion
  useEffect(() => {
    if (
      validAds.length <= 1 ||
      isPaused ||
      isHovered ||
      isFocused ||
      prefersReducedMotion
    ) {
      return;
    }
    const timer = setInterval(goToNext, ROTATION_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [validAds.length, isPaused, isHovered, isFocused, prefersReducedMotion, goToNext]);

  const safeIndex = validAds.length > 0 ? activeIndex % validAds.length : 0;
  const activeAd = validAds[safeIndex] ?? null;

  // IAB-aligned viewability tracking: >= 50% visible for >= 1000ms + 30-min sessionStorage dedup
  useEffect(() => {
    if (typeof window === "undefined" || !activeAd?.id) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const dedupKey = `esb_ad_imp:${activeAd.id}:${placementSlot}`;
    try {
      const lastSeenRaw = window.sessionStorage.getItem(dedupKey);
      if (lastSeenRaw) {
        const lastSeen = Number(lastSeenRaw);
        if (!Number.isNaN(lastSeen) && Date.now() - lastSeen < IMPRESSION_DEDUP_MS) {
          return;
        }
      }
    } catch {
      // sessionStorage may be unavailable in private contexts
    }

    let dwellTimer: ReturnType<typeof setTimeout> | null = null;
    let tracked = false;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry || tracked) return;

        if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
          if (!dwellTimer) {
            dwellTimer = setTimeout(() => {
              if (tracked) return;
              tracked = true;
              try {
                window.sessionStorage.setItem(dedupKey, String(Date.now()));
              } catch {
                // ignore storage write errors
              }
              sendAdEvent(activeAd.id, "impression", placementSlot);
            }, DWELL_TIME_MS);
          }
        } else if (dwellTimer) {
          clearTimeout(dwellTimer);
          dwellTimer = null;
        }
      },
      { threshold: 0.5 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (dwellTimer) clearTimeout(dwellTimer);
    };
  }, [activeAd?.id, placementSlot]);

  const spec = TIER_SPEC[tier];
  const isLight = tone === "light";
  const slotInfo = PLACEMENT_META[placementSlot] || {
    label: placementSlot,
    dimensions: spec.defaultDimensions,
  };

  // Non-clickable editorial SPACE AVAILABLE visual slot when no published ad is scheduled
  if (!activeAd) {
    return (
      <aside
        aria-label={`Space Available ${spec.tierTitle} (${placementSlot})`}
        className={`w-full ${className}`}
      >
        <div
          className={`relative w-full overflow-hidden border border-dashed select-none flex items-center justify-center px-4 py-4 sm:px-8 ${spec.aspectClass} ${spec.radiusClass} ${
            isLight
              ? "bg-[#ECE8DD]/80 border-[#111216]/28 text-[#111216]"
              : "bg-[#11131A]/85 border-white/18 text-[#F7F6F2]"
          }`}
          style={{
            backgroundImage: isLight
              ? "repeating-linear-gradient(-45deg, rgba(17,18,22,0.03) 0, rgba(17,18,22,0.03) 8px, transparent 8px, transparent 18px)"
              : "repeating-linear-gradient(-45deg, rgba(255,255,255,0.025) 0, rgba(255,255,255,0.025) 8px, transparent 8px, transparent 18px)",
          }}
        >
          {/* Left tier accent rail */}
          <span
            aria-hidden="true"
            className={`absolute left-0 top-0 bottom-0 w-1 ${spec.accentLine}`}
          />

          {/* Subtle corner registration ticks */}
          <span
            aria-hidden="true"
            className={`absolute top-2 right-2.5 font-mono text-[9px] font-bold uppercase tracking-widest ${
              isLight ? "text-[#4E5260]" : "text-[#8B8F9C]"
            }`}
          >
            SLOT: {placementSlot}
          </span>

          <div className="w-full max-w-4xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-6">
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded-sm font-mono text-[10px] font-extrabold uppercase tracking-wider ${
                    isLight ? spec.placeholderPillLight : spec.placeholderPillDark
                  }`}
                >
                  {spec.tierTitle} · {spec.badgeLabel}
                </span>
                <span
                  className={`font-mono text-[10px] uppercase tracking-wider truncate ${
                    isLight ? "text-[#4E5260]" : "text-[#A8ABB6]"
                  }`}
                >
                  {slotInfo.label}
                </span>
              </div>

              <p
                className={`font-heading font-black uppercase tracking-[0.14em] leading-none ${
                  tier === "premium"
                    ? "text-xl sm:text-3xl lg:text-4xl"
                    : tier === "standard"
                    ? "text-lg sm:text-2xl"
                    : "text-base sm:text-xl"
                }`}
              >
                SPACE AVAILABLE
              </p>
            </div>

            <div className="flex flex-col sm:items-end gap-0.5 shrink-0">
              <span
                className={`font-mono text-[10px] sm:text-[11px] font-semibold ${
                  isLight ? "text-[#22252E]" : "text-[#D5D7E0]"
                }`}
              >
                {slotInfo.dimensions}
              </span>
              <span
                className={`font-mono text-[9px] sm:text-[10px] uppercase tracking-wider ${
                  isLight ? "text-[#4E5260]" : "text-[#8B8F9C]"
                }`}
              >
                Ruang Iklan Resmi ESPORT SUMBAR
              </span>
            </div>
          </div>
        </div>
      </aside>
    );
  }

  const hasMultiple = validAds.length > 1;
  const safeHref = activeAd.targetUrl;
  const isExternal = Boolean(safeHref && safeHref.startsWith("https://"));

  const bannerMedia = (
    <div
      className={`relative w-full overflow-hidden bg-[#13151C] border ${
        isLight ? "border-[#111216]/14" : "border-white/12"
      } ${spec.aspectClass} ${spec.radiusClass}`}
    >
      {/* Desktop artwork */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={activeAd.desktopImageUrl}
        alt={activeAd.altText}
        width={spec.desktopWidth}
        height={spec.desktopHeight}
        loading={tier === "premium" ? "eager" : "lazy"}
        className="hidden sm:block w-full h-full object-cover transition-transform duration-500 ease-out group-hover/ad:scale-[1.015]"
      />
      {/* Mobile artwork */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={activeAd.mobileImageUrl}
        alt={activeAd.altText}
        width={spec.mobileWidth}
        height={spec.mobileHeight}
        loading={tier === "premium" ? "eager" : "lazy"}
        className="block sm:hidden w-full h-full object-cover transition-transform duration-500 ease-out group-hover/ad:scale-[1.015]"
      />

      {/* Restrained editorial gradient scrim strictly behind bottom typography */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#0B0C10]/85 via-[#0B0C10]/20 to-transparent pointer-events-none"
      />

      {/* Top-Left Architectural Tier & Advertiser Tag */}
      <div className="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-4 z-10 flex flex-wrap items-center gap-1.5">
        <span
          className={`px-2 py-0.5 rounded-sm font-mono text-[10px] font-extrabold uppercase tracking-wider ${spec.badgeClass}`}
        >
          {spec.badgeLabel}
        </span>
        {activeAd.advertiserName && (
          <span className="px-2 py-0.5 rounded-sm bg-[#0B0C10]/80 border border-white/15 font-mono text-[10px] font-semibold text-[#F7F6F2] truncate max-w-[180px] sm:max-w-[260px]">
            {activeAd.advertiserName}
          </span>
        )}
      </div>

      {/* Bottom Headline & Optional CTA Label */}
      <div className="absolute inset-x-3 sm:inset-x-5 bottom-2.5 sm:bottom-3.5 z-10 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p
            className={`font-heading font-black uppercase text-[#F7F6F2] tracking-tight leading-tight line-clamp-1 ${
              tier === "premium"
                ? "text-base sm:text-2xl"
                : tier === "standard"
                ? "text-sm sm:text-xl"
                : "text-xs sm:text-base"
            }`}
          >
            {activeAd.title}
          </p>
          {activeAd.subtitle && tier !== "basic" && (
            <p className="hidden sm:block text-xs text-[#D5D7E0] line-clamp-1 mt-0.5">
              {activeAd.subtitle}
            </p>
          )}
        </div>

        {safeHref && (
          <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[#D91147] text-white font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-wider">
            <span>{activeAd.ctaLabel || "Selengkapnya"}</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </span>
        )}
      </div>
    </div>
  );

  return (
    <aside
      ref={containerRef}
      aria-label={`Ruang ${spec.badgeLabel}: ${activeAd.title}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      className={`w-full ${className}`}
    >
      <div className="relative">
        {safeHref ? (
          <a
            href={safeHref}
            target={isExternal && activeAd.openInNewTab ? "_blank" : undefined}
            rel={isExternal ? "sponsored noopener noreferrer" : "sponsored"}
            onClick={() => sendAdEvent(activeAd.id, "click", placementSlot)}
            className="group/ad block w-full focus-visible:outline-2 focus-visible:outline-[#D91147] rounded-lg"
          >
            {bannerMedia}
          </a>
        ) : (
          <div className="group/ad w-full">{bannerMedia}</div>
        )}

        {/* Multi-ad rotation controls (only shown when > 1 ad is active for this slot) */}
        {hasMultiple && (
          <div
            className={`mt-2 flex items-center justify-between gap-2 text-xs ${
              isLight ? "text-[#4E5260]" : "text-[#A8ABB6]"
            }`}
          >
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Pilih banner partner">
              {validAds.map((item, idx) => {
                const selected = idx === safeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-label={`Tampilkan banner ${idx + 1}: ${item.title}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-2 rounded-sm transition-all cursor-pointer ${
                      selected
                        ? "w-6 bg-[#D91147]"
                        : isLight
                        ? "w-2 bg-[#111216]/25 hover:bg-[#111216]/50"
                        : "w-2 bg-white/25 hover:bg-white/50"
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={goToPrev}
                aria-label="Banner sebelumnya"
                className={`min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-sm border transition-colors cursor-pointer ${
                  isLight
                    ? "border-[#111216]/18 hover:bg-[#111216]/8 text-[#111216]"
                    : "border-white/14 hover:bg-white/10 text-[#F7F6F2]"
                }`}
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setIsPaused((prev) => !prev)}
                aria-label={isPaused ? "Putar rotasi banner" : "Jeda rotasi banner"}
                aria-pressed={isPaused}
                className={`min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-sm border transition-colors cursor-pointer ${
                  isLight
                    ? "border-[#111216]/18 hover:bg-[#111216]/8 text-[#111216]"
                    : "border-white/14 hover:bg-white/10 text-[#F7F6F2]"
                }`}
              >
                {isPaused ? (
                  <Play className="w-3 h-3" aria-hidden="true" />
                ) : (
                  <Pause className="w-3 h-3" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={goToNext}
                aria-label="Banner berikutnya"
                className={`min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-sm border transition-colors cursor-pointer ${
                  isLight
                    ? "border-[#111216]/18 hover:bg-[#111216]/8 text-[#111216]"
                    : "border-white/14 hover:bg-white/10 text-[#F7F6F2]"
                }`}
              >
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
