"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Pause, Play } from "lucide-react";
import type { SponsorLogoItem } from "@/lib/services/ads";

interface SponsorLogoStripProps {
  sponsors?: SponsorLogoItem[];
}

function isSafeLogoUrl(raw: string | null | undefined): string | null {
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

function sanitizeSponsorHref(raw: string | null | undefined): string | null {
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

function sendSponsorClickBeacon(sponsorId: string) {
  if (typeof window === "undefined" || !sponsorId) return;
  const payload = JSON.stringify({ sponsorId });
  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "application/json" });
      if (navigator.sendBeacon("/api/sponsors/track", blob)) {
        return;
      }
    }
    fetch("/api/sponsors/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Non-blocking telemetry
  }
}

export function SponsorLogoStrip({ sponsors = [] }: SponsorLogoStripProps) {
  const [paused, setPaused] = useState(false);

  const validSponsors = useMemo(() => {
    return sponsors
      .map((item) => {
        const safeLogo = isSafeLogoUrl(item.logoUrl);
        if (!safeLogo) return null;
        return {
          ...item,
          logoUrl: safeLogo,
          websiteUrl: sanitizeSponsorHref(item.websiteUrl),
        };
      })
      .filter((item): item is SponsorLogoItem => item !== null);
  }, [sponsors]);

  // Honest 1-line editorial invitation when no active sponsors exist (zero fake logos per R-18)
  if (validSponsors.length === 0) {
    return (
      <section
        aria-label="Ruang Partner dan Sponsor Resmi ESPORT SUMBAR"
        className="w-full bg-[#0F1118] border-y border-white/10 text-[#F7F6F2]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5 bg-[#D8A93A] rotate-45 shrink-0"
            />
            <span className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-[0.14em] text-[#D8A93A]">
              PARTNER &amp; SPONSOR RESMI ESPORT SUMBAR
            </span>
          </div>
          <Link
            href="/contact"
            className="link-editorial text-xs font-semibold text-[#A8ABB6] hover:text-[#F7F6F2] transition-colors min-h-[44px] inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D91147] rounded-sm"
          >
            <span>Ajukan Kemitraan</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    );
  }

  const useMarquee = validSponsors.length >= 5;
  const renderedItems = useMarquee ? [...validSponsors, ...validSponsors] : validSponsors;

  const renderFlagshipSponsor = (item: SponsorLogoItem, keySuffix: string) => {
    const content = (
      <>
        <div className="flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.logoUrl}
            alt={item.name}
            width={280}
            height={74}
            loading="lazy"
            decoding="async"
            className="h-14 sm:h-16 md:h-[74px] w-auto max-w-[210px] sm:max-w-[260px] md:max-w-[280px] object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
          />
        </div>
        <span className="text-[11px] font-mono uppercase tracking-wider text-[#A8ABB6] group-hover/logo:text-[#F7F6F2] transition-colors text-center max-w-[240px] truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
          {item.name}
        </span>
      </>
    );

    const stageClass =
      "group/logo flex flex-col items-center justify-center gap-2.5 py-1.5 min-h-[44px] max-w-full opacity-95 hover:opacity-100 hover:scale-[1.04] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D91147]";

    if (item.websiteUrl) {
      const isExternal = item.websiteUrl.startsWith("https://");
      return (
        <a
          key={`${item.id}-${keySuffix}`}
          href={item.websiteUrl}
          target={isExternal ? "_blank" : undefined}
          rel={isExternal ? "sponsored noopener noreferrer" : undefined}
          onClick={() => sendSponsorClickBeacon(item.id)}
          aria-label={`Kunjungi partner resmi ${item.name}`}
          title={item.name}
          className={stageClass}
        >
          {content}
        </a>
      );
    }

    return (
      <div
        key={`${item.id}-${keySuffix}`}
        title={item.name}
        className={stageClass}
      >
        {content}
      </div>
    );
  };

  const renderMarqueeSponsor = (
    item: SponsorLogoItem,
    keySuffix: string,
    isDuplicate: boolean
  ) => {
    const content = (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.logoUrl}
          alt={isDuplicate ? "" : item.name}
          width={240}
          height={74}
          loading="lazy"
          decoding="async"
          className="h-14 sm:h-16 md:h-[74px] w-auto max-w-[190px] sm:max-w-[240px] object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
        />
        <span className="text-[11px] font-mono uppercase tracking-wider text-[#A8ABB6] group-hover/logo:text-[#F7F6F2] transition-colors text-center max-w-[220px] truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
          {item.name}
        </span>
      </>
    );

    const stageClass =
      "group/logo shrink-0 min-h-[44px] py-1.5 inline-flex flex-col items-center justify-center gap-2 opacity-95 hover:opacity-100 hover:scale-[1.04] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D91147]";

    if (item.websiteUrl) {
      const isExternal = item.websiteUrl.startsWith("https://");
      return (
        <a
          key={`${item.id}-${keySuffix}`}
          href={item.websiteUrl}
          target={isExternal ? "_blank" : undefined}
          rel={isExternal ? "sponsored noopener noreferrer" : undefined}
          onClick={() => sendSponsorClickBeacon(item.id)}
          aria-label={isDuplicate ? undefined : `Kunjungi partner resmi ${item.name}`}
          aria-hidden={isDuplicate ? true : undefined}
          tabIndex={isDuplicate ? -1 : undefined}
          title={item.name}
          className={stageClass}
        >
          {content}
        </a>
      );
    }

    return (
      <div
        key={`${item.id}-${keySuffix}`}
        aria-hidden={isDuplicate ? true : undefined}
        title={item.name}
        className={stageClass}
      >
        {content}
      </div>
    );
  };

  return (
    <section
      aria-label="Partner dan Sponsor Resmi ESPORT SUMBAR"
      className="relative w-full bg-[#0F1118] border-y border-white/10 text-[#F7F6F2] overflow-hidden group"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
        {/* Refined Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 sm:mb-7">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5 bg-[#D8A93A] rotate-45 shrink-0"
            />
            <span className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-[0.14em] text-[#D8A93A] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              PARTNER &amp; SPONSOR RESMI ESPORT SUMBAR
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {useMarquee && (
              <button
                type="button"
                onClick={() => setPaused((prev) => !prev)}
                aria-label={
                  paused ? "Lanjutkan gerakan logo partner" : "Jeda gerakan logo partner"
                }
                aria-pressed={paused}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-white/15 text-[#A8ABB6] hover:text-[#F7F6F2] hover:border-white/30 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D91147]"
              >
                {paused ? (
                  <Play className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Pause className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            )}

            <Link
              href="/contact"
              className="link-editorial text-xs font-semibold text-[#A8ABB6] hover:text-[#F7F6F2] transition-colors min-h-[44px] inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D91147] rounded-sm drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
            >
              <span>Ajukan Kemitraan</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Adaptive Showcase: Borderless Flagship Stage (1-4) vs Full-Color Pausable Marquee (5+) */}
        {useMarquee ? (
          <div className="overflow-hidden py-1">
            <div
              className={`animate-marawa-marquee items-center gap-10 sm:gap-14 pr-10 sm:pr-14 ${
                paused ? "marawa-marquee-paused" : ""
              }`}
            >
              {renderedItems.map((item, idx) =>
                renderMarqueeSponsor(item, `m-${idx}`, idx >= validSponsors.length)
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-12 py-1">
            {renderedItems.map((item, idx) =>
              renderFlagshipSponsor(item, `s-${idx}`)
            )}
          </div>
        )}
      </div>
    </section>
  );
}
