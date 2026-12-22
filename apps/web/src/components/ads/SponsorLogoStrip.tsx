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
        className="w-full bg-[#11131A] border-y border-white/10 text-[#F7F6F2]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              aria-hidden="true"
              className="w-2 h-2 bg-[#D91147] rotate-45 shrink-0"
            />
            <span className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-widest text-[#A8ABB6]">
              RUANG PARTNER &amp; SPONSOR RESMI ESPORT SUMBAR
            </span>
          </div>
          <Link
            href="/contact"
            className="link-editorial text-xs font-bold text-[#D8A93A] hover:text-[#F7F6F2] transition-colors min-h-[36px] inline-flex items-center gap-1.5"
          >
            <span>Ajukan Kerja Sama</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    );
  }

  const useMarquee = validSponsors.length > 5;
  const renderedItems = useMarquee ? [...validSponsors, ...validSponsors] : validSponsors;

  const renderSponsorItem = (item: SponsorLogoItem, keySuffix: string) => {
    const imgEl = (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={item.logoUrl}
        alt={item.name}
        width={128}
        height={36}
        loading="lazy"
        className="h-8 sm:h-9 w-auto max-w-[136px] object-contain grayscale opacity-75 group-hover/logo:grayscale-0 group-hover/logo:opacity-100 group-focus-visible/logo:grayscale-0 group-focus-visible/logo:opacity-100 transition-all duration-200"
      />
    );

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
          className="group/logo shrink-0 min-h-[44px] px-3 inline-flex items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-[#D91147] transition-opacity"
        >
          {imgEl}
        </a>
      );
    }

    return (
      <div
        key={`${item.id}-${keySuffix}`}
        title={item.name}
        className="group/logo shrink-0 min-h-[44px] px-3 inline-flex items-center justify-center"
      >
        {imgEl}
      </div>
    );
  };

  return (
    <section
      aria-label="Partner dan Sponsor Resmi ESPORT SUMBAR"
      className="relative w-full bg-[#11131A] border-y border-white/10 text-[#F7F6F2] overflow-hidden group"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 py-3">
        <div className="flex items-center justify-between sm:justify-start gap-3 shrink-0 sm:border-r sm:border-white/12 sm:pr-5">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5 bg-[#D8A93A] rotate-45 shrink-0"
            />
            <span className="font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-[#D8A93A] whitespace-nowrap">
              PARTNER &amp; SPONSOR RESMI
            </span>
          </div>

          {useMarquee && (
            <button
              type="button"
              onClick={() => setPaused((prev) => !prev)}
              aria-label={paused ? "Lanjutkan gerakan logo partner" : "Jeda gerakan logo partner"}
              aria-pressed={paused}
              className="sm:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-md border border-white/12 text-[#A8ABB6] hover:text-[#F7F6F2] transition-colors cursor-pointer"
            >
              {paused ? (
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        {useMarquee ? (
          <>
            <div className="flex-1 overflow-hidden">
              <div
                className={`animate-marawa-marquee items-center gap-8 sm:gap-10 pr-8 sm:pr-10 ${
                  paused ? "marawa-marquee-paused" : ""
                }`}
              >
                {renderedItems.map((item, idx) =>
                  renderSponsorItem(item, `m-${idx}`)
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPaused((prev) => !prev)}
              aria-label={paused ? "Lanjutkan gerakan logo partner" : "Jeda gerakan logo partner"}
              aria-pressed={paused}
              className="hidden sm:inline-flex shrink-0 min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-white/12 text-[#A8ABB6] hover:text-[#F7F6F2] hover:border-white/25 transition-colors cursor-pointer"
            >
              {paused ? (
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </>
        ) : (
          <div className="flex-1 flex flex-wrap items-center justify-center sm:justify-start gap-6 sm:gap-10">
            {renderedItems.map((item, idx) =>
              renderSponsorItem(item, `s-${idx}`)
            )}
          </div>
        )}
      </div>
    </section>
  );
}
