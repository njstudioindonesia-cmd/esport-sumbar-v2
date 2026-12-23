"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, ArrowRight } from "lucide-react";

interface LifecycleProgressStripProps {
  hasProfile?: boolean;
  isVerified?: boolean;
  hasRelations?: boolean;
  activeProfileId?: string;
  tone?: "dark" | "light";
}

const PROFILE_SCOPED_PATHS = new Set([
  "/me/card",
  "/me/verification",
  "/me/ecosystem",
  "/me/organizer",
]);

const STAGES = [
  {
    num: "01",
    label: "Kartu & Edit Profil",
    href: "/me/card",
    match: (p: string) =>
      p.startsWith("/me/card") ||
      p.startsWith("/me/edit") ||
      p.startsWith("/me/profile") ||
      p.startsWith("/me/privacy"),
  },
  {
    num: "02",
    label: "Verifikasi",
    href: "/me/verification",
    match: (p: string) => p.startsWith("/me/verification"),
  },
  {
    num: "03",
    label: "Ekosistem",
    href: "/me/ecosystem",
    match: (p: string) => p.startsWith("/me/ecosystem") || p.startsWith("/me/memberships"),
  },
  {
    num: "04",
    label: "Turnamen EO",
    href: "/me/organizer",
    match: (p: string) => p.startsWith("/me/organizer") || p.startsWith("/tournaments"),
  },
  {
    num: "05",
    label: "Booking Venue",
    href: "/me/bookings",
    match: (p: string) => p.startsWith("/me/bookings") || p.startsWith("/me/venue"),
  },
];

/**
 * Structured 5-stage wayfinding strip for signed-in /me/* workspace pages.
 * Keeps Profile Studio, Verification, Ecosystem, EO Tournaments, and Venue Bookings connected.
 */
export function LifecycleProgressStrip({
  hasProfile = true,
  isVerified = false,
  hasRelations = false,
  activeProfileId,
  tone = "dark",
}: LifecycleProgressStripProps) {
  const pathname = usePathname();
  const isLight = tone === "light";

  const buildStageHref = (baseHref: string) => {
    if (activeProfileId && PROFILE_SCOPED_PATHS.has(baseHref)) {
      return `${baseHref}?profile=${encodeURIComponent(activeProfileId)}`;
    }
    return baseHref;
  };

  const statusIndicator = !isVerified
    ? { label: "Tahap Aktif: Ajukan Verifikasi", verified: false }
    : !hasRelations
    ? { label: "Tahap Aktif: Hubungkan Ekosistem", verified: false }
    : { label: "Status: Terverifikasi Resmi", verified: true };

  return (
    <nav
      aria-label="Tahapan Perjalanan Akun ESPORT SUMBAR"
      className={`w-full border-b ${
        isLight
          ? "bg-[#EAE6DC] border-[#111216]/12 text-[#111216]"
          : "bg-[#11131A] border-white/10 text-[#F7F6F2]"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto scrollbar-none">
          {STAGES.map((stage, idx) => {
            const active = stage.match(pathname);
            const completed =
              (idx === 0 && hasProfile) ||
              (idx === 1 && isVerified) ||
              (idx === 2 && hasRelations);

            return (
              <Link
                key={stage.num}
                href={buildStageHref(stage.href)}
                aria-current={active ? "page" : undefined}
                className={`relative min-h-[36px] px-2.5 sm:px-3 py-1.5 text-xs font-bold whitespace-nowrap inline-flex items-center gap-2 transition-colors border-b-2 ${
                  active
                    ? isLight
                      ? "border-[#D91147] text-[#111216]"
                      : "border-[#D91147] text-white"
                    : isLight
                    ? "border-transparent text-[#4E5260] hover:text-[#111216]"
                    : "border-transparent text-[#A8ABB6] hover:text-white"
                }`}
              >
                <span
                  className={`font-mono text-[10px] font-bold inline-flex items-center justify-center w-5 h-5 rounded-sm ${
                    completed
                      ? "bg-[#2BB673]/20 text-[#2BB673]"
                      : active
                      ? "bg-[#D91147] text-white"
                      : isLight
                      ? "bg-[#111216]/10 text-[#4E5260]"
                      : "bg-white/10 text-[#A8ABB6]"
                  }`}
                >
                  {completed ? <Check className="w-3 h-3" aria-hidden="true" /> : stage.num}
                </span>
                <span>{stage.label}</span>
              </Link>
            );
          })}
        </div>

        {!hasProfile ? (
          <Link
            href="/onboarding"
            className={`shrink-0 text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              isLight
                ? "text-[#B80D3B] hover:text-[#111216]"
                : "text-[#D8A93A] hover:text-white"
            }`}
          >
            <span>Buat Kartu Pertama</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        ) : (
          <span
            className={`shrink-0 text-xs font-mono font-bold inline-flex items-center gap-1.5 ${
              statusIndicator.verified
                ? isLight
                  ? "text-[#116B42]"
                  : "text-[#34D399]"
                : isLight
                ? "text-[#B80D3B]"
                : "text-[#D8A93A]"
            }`}
          >
            {statusIndicator.verified && (
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{statusIndicator.label}</span>
          </span>
        )}
      </div>
    </nav>
  );
}
