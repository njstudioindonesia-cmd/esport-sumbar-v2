"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useMotionTemplate,
} from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import {
  RotateCw,
  Trophy,
  Calendar,
  Gamepad2,
  Users,
  MapPin,
  CheckCircle2,
  Shield,
  GraduationCap,
  Crown,
  Briefcase,
  Flame,
  Building2,
  ShieldCheck,
  Monitor,
} from "lucide-react";
import { EsportCardProps, CardRarity, CardSize } from "@/types/card";
import { VerificationBadge } from "./VerificationBadge";
import { BrandWatermark, IssuedBy } from "@/components/brand";

const RARITY_CONFIG: Record<
  CardRarity,
  {
    name: string;
    material: string;
    frameBorder: string;
    badgeBg: string;
    badgeText: string;
    topTint: string;
  }
> = {
  rookie: {
    name: "Rookie",
    material: "Matte Bronze",
    frameBorder: "border-[#A8744F]/75",
    badgeBg: "bg-[#1C1410] border border-[#A8744F]/60",
    badgeText: "text-[#E2B48D]",
    topTint: "from-[#211712] via-[#0C0C26] to-[#08081E]",
  },
  contender: {
    name: "Contender",
    material: "Satin Silver",
    frameBorder: "border-[#98A6BD]/75",
    badgeBg: "bg-[#141A26] border border-[#98A6BD]/60",
    badgeText: "text-[#E2E8F0]",
    topTint: "from-[#171E2E] via-[#0C0C26] to-[#08081E]",
  },
  elite: {
    name: "Elite",
    material: "Brushed Gold",
    frameBorder: "border-[#D4AF37]/85 ring-1 ring-[#D4AF37]/30",
    badgeBg: "bg-[#1F1A0D] border border-[#D4AF37]/75",
    badgeText: "text-[#FDE68A]",
    topTint: "from-[#241E0F] via-[#0C0C26] to-[#08081E]",
  },
  legend: {
    name: "Legend",
    material: "Prismatic Obsidian",
    frameBorder: "border-[#8B5CF6]/80 ring-1 ring-[#8B5CF6]/30",
    badgeBg: "bg-[#1A132B] border border-[#8B5CF6]/65",
    badgeText: "text-[#DDD6FE]",
    topTint: "from-[#1A1330] via-[#0C0C26] to-[#08081E]",
  },
};

const DESIGNED_AVATAR_PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Crect width='200' height='200' fill='%230C0C26'/%3E%3Ccircle cx='100' cy='75' r='36' fill='%231D1D4A'/%3E%3Cpath d='M42 180c0-32 26-58 58-58s58 26 58 58H42z' fill='%231D1D4A'/%3E%3Cpath d='M85 84L100 112L115 84H108L100 100L92 84H85Z' fill='%23D91147'/%3E%3C/svg%3E";

const DESIGNED_TEAM_PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Crect width='200' height='200' fill='%230C0C26'/%3E%3Cpolygon points='100,28 164,65 164,135 100,172 36,135 36,65' fill='%231D1D4A' stroke='%23242456' stroke-width='3'/%3E%3Cpath d='M80 85L100 124L120 85H110L100 105L90 85H80Z' fill='%23D91147'/%3E%3C/svg%3E";

// Strictly locked 5:7 aspect ratio across every size
const SIZE_CLASSES: Record<CardSize, string> = {
  sm: "w-[250px] aspect-[5/7]",
  md: "w-[300px] aspect-[5/7]",
  lg: "w-[350px] aspect-[5/7]",
  mobile: "w-[280px] sm:w-[300px] max-w-full aspect-[5/7]",
  fluid: "w-full max-w-[320px] aspect-[5/7]",
};

const ENTITY_LABEL: Record<string, string> = {
  player: "Atlet",
  coach: "Pelatih",
  team: "Tim",
  community: "Komunitas",
  venue: "Venue",
  campus: "Kampus",
  school: "Sekolah",
};

export function EsportCard({
  type = "player",
  rarity = "rookie",
  verification = "unverified",
  data,
  size = "md",
  interactive = true,
  enableGyroscope = false,
  className = "",
  initialFlipped = false,
  onClick,
}: EsportCardProps) {
  const [isFlipped, setIsFlipped] = useState(initialFlipped);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const rectRef = useRef<DOMRect | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      setReducedMotion(mediaQuery.matches);
      const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mediaQuery.addEventListener("change", listener);
      return () => mediaQuery.removeEventListener("change", listener);
    }
  }, []);

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const rotateX = useSpring(
    useTransform(mouseY, [0, 1], reducedMotion ? [0, 0] : [10, -10]),
    { stiffness: 260, damping: 24 }
  );
  const rotateY = useSpring(
    useTransform(mouseX, [0, 1], reducedMotion ? [0, 0] : [-10, 10]),
    { stiffness: 260, damping: 24 }
  );

  const glareX = useTransform(mouseX, [0, 1], ["0%", "100%"]);
  const glareY = useTransform(mouseY, [0, 1], ["0%", "100%"]);
  const glareBackground = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 35%, transparent 70%)`;

  const handleMouseEnter = () => {
    if (!interactive || reducedMotion) return;
    setIsHovered(true);
    rectRef.current = cardRef.current?.getBoundingClientRect() ?? null;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive || reducedMotion || isFlipped) return;
    const rect = rectRef.current || cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    mouseX.set(Math.min(Math.max(x, 0), 1));
    mouseY.set(Math.min(Math.max(y, 0), 1));
  };

  const handleMouseLeave = () => {
    rectRef.current = null;
    setIsHovered(false);
    if (!interactive || reducedMotion) return;
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  const touchStartPos = useRef<{ x: number; y: number } | null>(null);
  const isTouchDragging = useRef(false);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartPos.current = { x: touch.clientX, y: touch.clientY };
    isTouchDragging.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartPos.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    if (
      Math.abs(touch.clientX - touchStartPos.current.x) > 6 ||
      Math.abs(touch.clientY - touchStartPos.current.y) > 6
    ) {
      isTouchDragging.current = true;
    }
  };

  const handleTouchEnd = () => {
    touchStartPos.current = null;
  };

  const handleFlip = (e?: React.MouseEvent | React.TouchEvent | React.KeyboardEvent) => {
    if (e) e.stopPropagation();
    setIsFlipped((prev) => !prev);
  };

  const handleCardClick = (e: React.MouseEvent) => {
    if (isTouchDragging.current) {
      isTouchDragging.current = false;
      return;
    }
    if (onClick) {
      onClick(e);
      return;
    }
    if (interactive) {
      handleFlip(e);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!interactive && !onClick) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (onClick) {
        onClick(e as unknown as React.MouseEvent);
      } else if (interactive) {
        handleFlip(e);
      }
    }
  };

  useEffect(() => {
    if (!interactive || !enableGyroscope || reducedMotion || typeof window === "undefined") return;
    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma !== null && e.beta !== null && !isFlipped) {
        const clampedGamma = Math.min(Math.max(e.gamma, -25), 25);
        const clampedBeta = Math.min(Math.max(e.beta - 45, -25), 25);
        mouseX.set((clampedGamma + 25) / 50);
        mouseY.set((clampedBeta + 25) / 50);
      }
    };

    if (
      window.DeviceOrientationEvent &&
      typeof (DeviceOrientationEvent as any).requestPermission !== "function"
    ) {
      window.addEventListener("deviceorientation", handleOrientation, { passive: true });
    }
    return () => {
      window.removeEventListener("deviceorientation", handleOrientation);
    };
  }, [interactive, enableGyroscope, reducedMotion, isFlipped, mouseX, mouseY]);

  const config = RARITY_CONFIG[rarity] ?? RARITY_CONFIG.rookie;
  const slug =
    data.slug ||
    (data.ign || data.teamName || data.displayName || "profil")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  const siteBaseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://esport-sumbar-v2.vercel.app"
  ).replace(/\/$/, "");
  const publicUrl = `${siteBaseUrl}/${type}/${slug}`;

  const primaryHeading =
    type === "team"
      ? data.teamName || data.displayName
      : type === "campus"
      ? data.campus?.clubName || data.displayName
      : type === "school"
      ? data.school?.schoolName || data.displayName
      : data.ign || data.displayName;

  const secondarySubtitle =
    type === "team"
      ? `Divisi: ${data.game || "Esport"}`
      : type === "community"
      ? `Fokus: ${data.game || "Multi-Game"}`
      : type === "venue"
      ? data.venue?.venueType || "Gaming Arena"
      : type === "campus"
      ? data.campus?.campusName || data.displayName
      : type === "school"
      ? `${data.school?.educationLevel || "Sekolah"} • Ekskul`
      : type === "coach"
      ? `Pelatih • ${data.displayName}`
      : data.displayName;

  const isCompact = size === "sm";

  return (
    <div
      className={`relative select-none touch-pan-y ${SIZE_CLASSES[size]} ${className}`}
      ref={cardRef}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      style={{
        perspective: 1000,
        WebkitPerspective: 1000,
      }}
    >
      <motion.div
        role={interactive || onClick ? "button" : undefined}
        tabIndex={interactive || onClick ? 0 : undefined}
        aria-label={`Kartu digital ${primaryHeading}, tekan Enter untuk membalik kartu`}
        onKeyDown={handleKeyDown}
        className="w-full h-full relative cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D79]"
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.55, ease: [0.23, 1, 0.32, 1] }}
        style={{
          rotateX: isFlipped ? 0 : rotateX,
          transformStyle: "preserve-3d",
          WebkitTransformStyle: "preserve-3d",
          willChange: isHovered ? "transform" : "auto",
        }}
        onClick={handleCardClick}
      >
        {/* ==================== FRONT FACE ==================== */}
        <div
          className={`absolute inset-0 w-full h-full rounded-2xl border ${config.frameBorder} bg-gradient-to-b ${config.topTint} overflow-hidden flex flex-col justify-between shadow-xl`}
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "rotateY(0deg) translateZ(1px)",
            WebkitTransform: "rotateY(0deg) translateZ(1px)",
            zIndex: isFlipped ? 0 : 10,
            pointerEvents: isFlipped ? "none" : "auto",
          }}
        >
          {!reducedMotion && interactive && !isFlipped && isHovered && (
            <motion.div
              className="absolute inset-0 pointer-events-none z-30"
              style={{ background: glareBackground }}
            />
          )}

          {/* Top Bar: Rarity + Entity Type + Verification */}
          <div className="relative z-20 flex items-center justify-between gap-1.5 px-3 pt-3 pb-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${config.badgeBg}`}
              >
                <Shield className="w-3 h-3 text-current opacity-85 shrink-0" />
                <span
                  className={`font-heading uppercase tracking-wider text-xs font-bold leading-none ${config.badgeText}`}
                >
                  {config.name}
                </span>
              </span>
              <span className="px-2 py-0.5 rounded bg-[#14143A] border border-[#242456] text-xs font-heading font-semibold uppercase tracking-wide text-[#C8CEEA] leading-none">
                {ENTITY_LABEL[type] || "Entitas"}
              </span>
            </div>

            <div className="shrink-0">
              <VerificationBadge
                status={verification}
                regionCode={data.region.code}
                badgeNumber={data.badgeNumber}
                size={size}
              />
            </div>
          </div>

          {/* Portrait / Emblem Visual Stage */}
          <div className="relative flex-1 mx-3 my-1 rounded-xl overflow-hidden bg-[#14143A] border border-[#242456]">
            {type === "team" ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-b from-[#14143A] to-[#0C0C26]">
                <div className="w-24 h-24 rounded-2xl bg-[#0C0C26] border border-[#242456] flex items-center justify-center p-2.5 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={data.logoUrl || data.avatarUrl || DESIGNED_TEAM_PLACEHOLDER}
                    alt={primaryHeading}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = DESIGNED_TEAM_PLACEHOLDER;
                    }}
                  />
                </div>
                <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#05051A] border border-[#242456]">
                  <Users className="w-3.5 h-3.5 text-[#2BB673]" />
                  <span className="text-xs font-mono text-[#C8CEEA]">
                    Roster{" "}
                    <strong className="text-white">
                      {data.rosterCount?.current ?? 0}/{data.rosterCount?.max ?? 7}
                    </strong>
                  </span>
                </div>
              </div>
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={data.avatarUrl || DESIGNED_AVATAR_PLACEHOLDER}
                  alt={primaryHeading}
                  className="w-full h-full object-cover object-top"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = DESIGNED_AVATAR_PLACEHOLDER;
                  }}
                />
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0C0C26] via-[#0C0C26]/70 to-transparent" />
                <div className="absolute bottom-2 left-2 right-2 z-10 flex items-center">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#05051A]/90 border border-[#242456] text-xs font-medium text-[#F5F7FF] truncate max-w-full">
                    {type === "coach" ? (
                      <GraduationCap className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    ) : type === "community" ? (
                      <Flame className="w-3.5 h-3.5 text-[#FF4D79] shrink-0" />
                    ) : type === "venue" ? (
                      <Building2 className="w-3.5 h-3.5 text-[#FF4D79] shrink-0" />
                    ) : type === "campus" ? (
                      <GraduationCap className="w-3.5 h-3.5 text-[#FF4D79] shrink-0" />
                    ) : type === "school" ? (
                      <ShieldCheck className="w-3.5 h-3.5 text-[#FF4D79] shrink-0" />
                    ) : (
                      <Gamepad2 className="w-3.5 h-3.5 text-[#FF4D79] shrink-0" />
                    )}
                    <span className="truncate">
                      {type === "venue"
                        ? data.venue?.venueType || "Arena Esport"
                        : type === "coach"
                        ? data.certification?.isCertified
                          ? data.certification.name
                          : data.game || "Pelatih Esport"
                        : `${data.game || "Esport"}${data.role ? ` • ${data.role}` : ""}`}
                    </span>
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Identity Block + Footer */}
          <div className="relative z-20 px-3 pt-1.5 pb-3 flex flex-col gap-2 bg-[#0C0C26]">
            <div>
              <h3
                className={`font-heading font-bold uppercase tracking-tight leading-tight text-white truncate ${
                  isCompact ? "text-lg" : "text-xl"
                }`}
              >
                {primaryHeading}
              </h3>
              <p className="text-xs text-[#8E97B4] truncate">{secondarySubtitle}</p>
            </div>

            {/* Meta 2-col row */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#242456] text-xs text-[#C8CEEA]">
              <div className="flex items-center gap-1.5 min-w-0">
                {type === "team" || type === "community" ? (
                  <Crown className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                ) : type === "venue" ? (
                  <Monitor className="w-3.5 h-3.5 text-[#FF4D79] shrink-0" />
                ) : type === "coach" ? (
                  <Briefcase className="w-3.5 h-3.5 text-[#8E97B4] shrink-0" />
                ) : (
                  <Users className="w-3.5 h-3.5 text-[#8E97B4] shrink-0" />
                )}
                <span className="truncate">
                  {type === "team"
                    ? data.captainOrManager?.name || "Kapten Tim"
                    : type === "community"
                    ? data.captainOrManager?.name || "Pengurus"
                    : type === "venue"
                    ? data.venue?.capacityUnits
                      ? `${data.venue.capacityUnits} Station`
                      : "Gaming Hub"
                    : type === "campus"
                    ? data.campus?.clubName || "UKM Esport"
                    : type === "school"
                    ? "Ekskul Pelajar"
                    : type === "coach"
                    ? data.team?.name || "Pelatih Mandiri"
                    : data.team?.name || "Free Agent"}
                </span>
              </div>
              <div className="flex items-center justify-end gap-1 min-w-0">
                <MapPin className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                <span className="truncate">{data.region.name}</span>
              </div>
            </div>

            {/* Footer: Brand Mark + ESPORT ID + Accessible Flip Button (QR moved cleanly to back face) */}
            <div className="pt-2 border-t border-[#242456] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="relative w-5 h-3.5 shrink-0">
                  <Image
                    src="/brand/logo-mark-pink.png"
                    alt="ESPORT SUMBAR"
                    fill
                    sizes="20px"
                    className="object-contain"
                  />
                </div>
                <span className="text-xs font-mono font-semibold text-white truncate">
                  {data.esportId}
                </span>
              </div>

              {interactive && (
                <button
                  type="button"
                  onClick={handleFlip}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-xs font-semibold text-[#C8CEEA] hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  aria-label="Balik kartu untuk melihat kode QR dan rekam jejak"
                >
                  <RotateCw className="w-3.5 h-3.5 text-[#FF4D79]" />
                  <span>Balik</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ==================== BACK FACE ==================== */}
        <div
          className={`absolute inset-0 w-full h-full rounded-2xl border ${config.frameBorder} bg-[#0C0C26] overflow-hidden flex flex-col justify-between p-3.5 shadow-xl`}
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "rotateY(180deg) translateZ(1px)",
            WebkitTransform: "rotateY(180deg) translateZ(1px)",
            zIndex: isFlipped ? 10 : 0,
            pointerEvents: isFlipped ? "auto" : "none",
          }}
        >
          <BrandWatermark variant="pink" opacity={0.05} size={220} position="center" />

          {/* Back Header */}
          <div className="relative z-10 flex items-center justify-between gap-2 pb-2 border-b border-[#242456]">
            <div className="flex items-center gap-1.5 min-w-0">
              {type === "team" ? (
                <Users className="w-4 h-4 text-[#FF4D79] shrink-0" />
              ) : type === "coach" ? (
                <GraduationCap className="w-4 h-4 text-[#D4AF37] shrink-0" />
              ) : type === "venue" ? (
                <Building2 className="w-4 h-4 text-[#FF4D79] shrink-0" />
              ) : (
                <Trophy className="w-4 h-4 text-[#D4AF37] shrink-0" />
              )}
              <span className="font-heading uppercase tracking-wide text-sm font-bold text-white truncate">
                {type === "team"
                  ? "Roster & Struktur Tim"
                  : type === "coach"
                  ? "Rekam Kepelatihan"
                  : type === "community"
                  ? "Profil Komunitas"
                  : type === "venue"
                  ? "Fasilitas Arena"
                  : type === "campus"
                  ? "UKM Kampus"
                  : type === "school"
                  ? "Ekskul Sekolah"
                  : "Rekam Jejak Atlet"}
              </span>
            </div>

            {interactive && (
              <button
                type="button"
                onClick={handleFlip}
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-xs font-semibold text-[#C8CEEA] hover:text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
                aria-label="Kembali ke sisi depan kartu"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Depan</span>
              </button>
            )}
          </div>

          {/* Back Body */}
          <div className="relative z-10 flex-1 py-2.5 overflow-hidden flex flex-col gap-2 text-xs">
            {type === "team" ? (
              <>
                <span className="font-mono uppercase text-[#8E97B4]">
                  Roster Aktif ({data.rosterCount?.current ?? 0}/{data.rosterCount?.max ?? 7})
                </span>
                {data.rosterMembers && data.rosterMembers.length > 0 ? (
                  <div className="grid grid-cols-2 gap-1.5">
                    {data.rosterMembers.slice(0, 4).map((m, idx) => (
                      <div
                        key={idx}
                        className="p-1.5 rounded-lg bg-[#14143A] border border-[#242456] flex items-center gap-1.5 min-w-0"
                      >
                        <div className="w-6 h-6 rounded-md bg-[#05051A] flex items-center justify-center text-xs font-bold text-white shrink-0 overflow-hidden">
                          {m.avatarUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={m.avatarUrl} alt={m.ign} className="w-full h-full object-cover" />
                          ) : (
                            <span>{(m.ign || "A").slice(0, 1).toUpperCase()}</span>
                          )}
                        </div>
                        <span className="text-xs font-semibold text-white truncate">{m.ign}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#8E97B4]">Belum ada roster atlet terhubung.</p>
                )}
                {data.coachName && (
                  <div className="px-2.5 py-1.5 rounded-lg bg-[#14143A] border border-[#242456] flex justify-between gap-2">
                    <span className="text-[#8E97B4]">Pelatih</span>
                    <span className="font-semibold text-white truncate">{data.coachName}</span>
                  </div>
                )}
              </>
            ) : type === "coach" ? (
              <>
                <div className="p-2.5 rounded-lg bg-[#14143A] border border-[#242456]">
                  <span className="text-[#8E97B4] block">Sertifikasi</span>
                  <span className="font-semibold text-white block truncate mt-0.5">
                    {data.certification?.isCertified
                      ? data.certification.name
                      : "Belum ada sertifikasi tercatat"}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-[#14143A] border border-[#242456]">
                  <span className="text-[#8E97B4] block">Klub Binaan</span>
                  <span className="font-semibold text-white block truncate mt-0.5">
                    {data.team?.name || "Terbuka untuk Tim / Institusi"}
                  </span>
                </div>
              </>
            ) : type === "community" ? (
              <div className="p-2.5 rounded-lg bg-[#14143A] border border-[#242456] flex flex-col gap-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-[#8E97B4]">Fokus</span>
                  <span className="font-semibold text-white truncate">{data.game || "Multi-Game"}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#8E97B4]">Anggota</span>
                  <span className="font-semibold text-white">
                    {data.community?.memberCount ? `${data.community.memberCount} Atlet` : "Terbuka"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#8E97B4]">Wilayah</span>
                  <span className="font-semibold text-white truncate">{data.region.name}</span>
                </div>
              </div>
            ) : type === "venue" ? (
              <div className="p-2.5 rounded-lg bg-[#14143A] border border-[#242456] flex flex-col gap-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-[#8E97B4]">Kapasitas</span>
                  <span className="font-semibold text-white">
                    {data.venue?.capacityUnits ? `${data.venue.capacityUnits} Unit` : "Arena Aktif"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#8E97B4]">Turnamen</span>
                  <span className="font-semibold text-white">
                    {data.venue?.isTournamentReady ? "Siap Turnamen" : "Latihan & Mabar"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#8E97B4]">Kota</span>
                  <span className="font-semibold text-white truncate">{data.region.name}</span>
                </div>
              </div>
            ) : type === "campus" || type === "school" ? (
              <div className="p-2.5 rounded-lg bg-[#14143A] border border-[#242456] flex flex-col gap-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-[#8E97B4]">Institusi</span>
                  <span className="font-semibold text-white truncate">
                    {type === "campus"
                      ? data.campus?.campusName || data.displayName
                      : data.school?.schoolName || data.displayName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#8E97B4]">Cabang</span>
                  <span className="font-semibold text-white truncate">{data.game || "Multi-Game"}</span>
                </div>
                {type === "school" && (
                  <p className="text-xs text-[#2BB673] pt-1 border-t border-[#242456]">
                    Privasi pelajar dilindungi UU PDP No. 27/2022.
                  </p>
                )}
              </div>
            ) : (
              <>
                <span className="font-mono uppercase text-[#8E97B4]">Prestasi Terbaru</span>
                {data.achievements && data.achievements.length > 0 ? (
                  <div className="flex flex-col gap-1.5">
                    {data.achievements.slice(0, 2).map((item, idx) => (
                      <div
                        key={idx}
                        className="p-2 rounded-lg bg-[#14143A] border border-[#242456] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">{item.title}</p>
                          <p className="text-xs text-[#8E97B4] truncate">
                            {item.placement} ({item.year})
                          </p>
                        </div>
                        {item.isValidated && (
                          <CheckCircle2 className="w-4 h-4 text-[#2BB673] shrink-0" />
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#8E97B4]">Belum ada prestasi tervalidasi.</p>
                )}
              </>
            )}
          </div>

          {/* Generous Scannable QR Block (>= 72px with crisp white quiet zone) */}
          <div className="relative z-10 pt-2.5 border-t border-[#242456] flex items-center gap-3">
            <div className="p-2 bg-white rounded-lg shrink-0">
              <QRCodeSVG value={publicUrl} size={isCompact ? 72 : 80} level="M" />
            </div>
            <div className="flex flex-col gap-1 min-w-0 text-left">
              <span className="text-xs font-mono font-bold text-white truncate">
                {data.esportId}
              </span>
              <span className="text-xs text-[#8E97B4] leading-snug">
                Pindai QR untuk verifikasi keaslian profil.
              </span>
              <div className="mt-0.5">
                <IssuedBy variant="badge" />
              </div>
              {(data.joinedAt || data.foundedAt) && (
                <div className="flex items-center gap-1 text-xs text-[#8E97B4]">
                  <Calendar className="w-3 h-3 shrink-0" />
                  <span className="truncate">{data.foundedAt || data.joinedAt}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
