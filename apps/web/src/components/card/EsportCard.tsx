"use client";

import React, { useState, useRef, useEffect, useId } from "react";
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
  ShieldCheck,
  Award,
  Sparkles,
  CheckCircle2,
  Users,
  Calendar,
  MapPin,
} from "lucide-react";
import { formatStatsForCard } from "@esport-sumbar/domain";
import { EsportCardProps, CardRarity, CardSize } from "@/types/card";

/**
 * 4 Unmistakable EA FC Collector Tier Material Specifications
 * Strictly faithful to ref_v4_eafc_4tier_cards_1797939524432.jpg:
 * - rookie: Burnished Matte Bronze (light metallic bronze + crisp dark espresso ink)
 * - contender: Brushed Platinum Silver (cool satin chrome + crisp slate-graphite ink)
 * - elite: 24K Championship Gold (gold foil + Minang geometric filigree + dark gold lower stage)
 * - legend: Crowned Carbon Obsidian + Iridescent Crimson-Gold-Violet Prismatic Bevel
 */
interface TierTheme {
  name: string;
  material: string;
  isLightUpper: boolean;
  isLightLower: boolean;
  ovrColor: string;
  railTextColor: string;
  railMutedColor: string;
  nameColor: string;
  subColor: string;
  statLabelColor: string;
  statValueColor: string;
  dividerColor: string;
  crestRibbonBg: string;
  crestRibbonText: string;
  rimOuterStops: [string, string, string, string];
  rimInnerColor: string;
  upperBgStops: [string, string, string];
  lowerBgStops: [string, string];
  glowShadow: string;
  flipBtnClass: string;
}

const TIER_THEMES: Record<CardRarity, TierTheme> = {
  rookie: {
    name: "ROOKIE",
    material: "Burnished Bronze",
    isLightUpper: true,
    isLightLower: true,
    ovrColor: "text-[#2B150A]",
    railTextColor: "text-[#3B1E0F]",
    railMutedColor: "text-[#542D18]",
    nameColor: "text-[#241108]",
    subColor: "text-[#4D2815]",
    statLabelColor: "text-[#512A16]",
    statValueColor: "text-[#210E06]",
    dividerColor: "rgba(66, 34, 16, 0.34)",
    crestRibbonBg: "#2E170B",
    crestRibbonText: "#F3C7A3",
    rimOuterStops: ["#E5B289", "#A66A42", "#6C3E21", "#D89E72"],
    rimInnerColor: "#F2CAA8",
    upperBgStops: ["#D7A27B", "#BA7E55", "#935A36"],
    lowerBgStops: ["#C48A62", "#9D633E"],
    glowShadow: "drop-shadow(0 14px 28px rgba(154, 92, 54, 0.32))",
    flipBtnClass: "bg-[#2C160B]/85 text-[#F6D3B6] border-[#E5B289]/50 hover:bg-[#2C160B]",
  },
  contender: {
    name: "CONTENDER",
    material: "Platinum Silver",
    isLightUpper: true,
    isLightLower: true,
    ovrColor: "text-[#111927]",
    railTextColor: "text-[#1E293B]",
    railMutedColor: "text-[#334155]",
    nameColor: "text-[#0F172A]",
    subColor: "text-[#334155]",
    statLabelColor: "text-[#334155]",
    statValueColor: "text-[#0B1120]",
    dividerColor: "rgba(30, 41, 59, 0.28)",
    crestRibbonBg: "#182234",
    crestRibbonText: "#E2E8F0",
    rimOuterStops: ["#F1F5F9", "#94A3B8", "#475569", "#CBD5E1"],
    rimInnerColor: "#FFFFFF",
    upperBgStops: ["#E2E8F0", "#B8C4D4", "#8D9DB2"],
    lowerBgStops: ["#D5DEE8", "#A3B1C4"],
    glowShadow: "drop-shadow(0 14px 28px rgba(148, 163, 184, 0.28))",
    flipBtnClass: "bg-[#151F30]/85 text-[#F1F5F9] border-[#CBD5E1]/50 hover:bg-[#0F172A]",
  },
  elite: {
    name: "ELITE",
    material: "24K Championship Gold",
    isLightUpper: true,
    isLightLower: false,
    ovrColor: "text-[#291C04]",
    railTextColor: "text-[#3A2706]",
    railMutedColor: "text-[#593C0A]",
    nameColor: "text-[#FDE68A]",
    subColor: "text-[#E5C672]",
    statLabelColor: "text-[#D4AF37]",
    statValueColor: "text-[#FFFDF5]",
    dividerColor: "rgba(212, 175, 55, 0.45)",
    crestRibbonBg: "#1A1305",
    crestRibbonText: "#FDE68A",
    rimOuterStops: ["#FFF0A8", "#D4AF37", "#8A620E", "#F5D061"],
    rimInnerColor: "#FEF0A5",
    upperBgStops: ["#F5D87B", "#D9AF3E", "#A67C19"],
    lowerBgStops: ["#1E1708", "#0E0A03"],
    glowShadow: "drop-shadow(0 18px 34px rgba(212, 175, 55, 0.34))",
    flipBtnClass: "bg-[#1B1406]/90 text-[#FDE68A] border-[#D4AF37]/70 hover:bg-[#2B2009]",
  },
  legend: {
    name: "LEGEND",
    material: "Prismatic Obsidian",
    isLightUpper: false,
    isLightLower: false,
    ovrColor: "text-[#FBE082]",
    railTextColor: "text-[#FFF6D6]",
    railMutedColor: "text-[#E2C287]",
    nameColor: "text-[#FBE082]",
    subColor: "text-[#E2E8F0]",
    statLabelColor: "text-[#F5C563]",
    statValueColor: "text-[#FFFFFF]",
    dividerColor: "rgba(245, 197, 99, 0.42)",
    crestRibbonBg: "#2E0B1A",
    crestRibbonText: "#FDE68A",
    rimOuterStops: ["#F7D774", "#FF2E63", "#9333EA", "#F7D774"],
    rimInnerColor: "#FDE68A",
    upperBgStops: ["#1F1024", "#0C0B17", "#230B18"],
    lowerBgStops: ["#160914", "#07060E"],
    glowShadow: "drop-shadow(0 20px 38px rgba(217, 17, 71, 0.36))",
    flipBtnClass: "bg-[#240B1A]/90 text-[#FDE68A] border-[#F7D774]/60 hover:bg-[#380E25]",
  },
};

const DESIGNED_AVATAR_PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 240'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%231E2440'/%3E%3Cstop offset='1' stop-color='%230A0D1C'/%3E%3C/linearGradient%3E%3C/defs%3E%3Ccircle cx='120' cy='86' r='44' fill='url(%23g)'/%3E%3Cpath d='M36 236c0-48 38-84 84-84s84 36 84 84H36z' fill='url(%23g)'/%3E%3Cpath d='M100 100L120 134L140 100H131L120 119L109 100H100Z' fill='%23D91147'/%3E%3C/svg%3E";

const DESIGNED_TEAM_PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Cpolygon points='100,18 172,56 172,138 100,182 28,138 28,56' fill='%2311162C' stroke='%23D4AF37' stroke-width='4'/%3E%3Cpath d='M74 78L100 130L126 78H113L100 104L87 78H74Z' fill='%23D91147'/%3E%3C/svg%3E";

// Exact percentage clip-paths matching our 300x420 SVG sculpted silhouettes
// Vertical walls extend cleanly to y=82.9% (348/420) so 6-stat grid & QR code sit 100% inside the safe zone!
const SHIELD_CLIP_POLYGON =
  "polygon(50% 2.9%, 64% 4.8%, 83% 7.4%, 95% 9.8%, 96.7% 12.4%, 96.7% 82.9%, 93.3% 87.6%, 82% 91.9%, 50% 98.1%, 18% 91.9%, 6.7% 87.6%, 3.3% 82.9%, 3.3% 12.4%, 5% 9.8%, 17% 7.4%, 36% 4.8%)";

const CREST_CLIP_POLYGON =
  "polygon(30% 3.8%, 70% 3.8%, 95.3% 10.5%, 96.7% 14%, 96.7% 83.8%, 85.3% 92.4%, 50% 97.6%, 14.7% 92.4%, 3.3% 83.8%, 3.3% 14%, 4.7% 10.5%)";

const SHIELD_OUTER_PATH =
  "M 150 12 L 192 20 L 249 31 L 285 41 L 290 52 L 290 348 L 280 368 L 246 386 L 150 412 L 54 386 L 20 368 L 10 348 L 10 52 L 15 41 L 51 31 L 108 20 Z";

const SHIELD_INNER_PATH =
  "M 150 20 L 190 27 L 245 38 L 279 47 L 282 56 L 282 344 L 273 362 L 242 379 L 150 404 L 58 379 L 27 362 L 18 344 L 18 56 L 21 47 L 55 38 L 110 27 Z";

const CREST_OUTER_PATH =
  "M 90 16 L 210 16 L 286 44 L 290 59 L 290 352 L 256 388 L 150 410 L 44 388 L 10 352 L 10 59 L 14 44 Z";

const CREST_INNER_PATH =
  "M 92 24 L 208 24 L 279 50 L 282 62 L 282 348 L 251 380 L 150 401 L 49 380 L 18 348 L 18 62 L 21 50 Z";

// Strictly locked 5:7 aspect ratio across every size
const SIZE_CLASSES: Record<CardSize, string> = {
  sm: "w-[244px] aspect-[5/7]",
  md: "w-[292px] aspect-[5/7]",
  lg: "w-[336px] aspect-[5/7]",
  mobile: "w-[272px] sm:w-[292px] max-w-full aspect-[5/7]",
  fluid: "w-full max-w-[308px] aspect-[5/7]",
};

function shortenRoleCode(role: string | undefined, type: string): string {
  if (type === "team") return "SQUAD";
  if (type === "coach") return "COACH";
  if (type === "organizer") return "EO";
  if (type === "community") return "COMM";
  if (type === "venue") return "ARENA";
  if (type === "campus") return "KAMPUS";
  if (type === "school") return "EKSKUL";
  if (!role) return "FLEX";

  const up = role.trim().toUpperCase();
  if (up.includes("ROAM")) return "ROAM";
  if (up.includes("JUNGL")) return "JGL";
  if (up.includes("MID")) return "MID";
  if (up.includes("GOLD") || up.includes("MARKSMAN") || up.includes("ADC")) return "GOLD";
  if (up.includes("EXP") || up.includes("OFFLAN") || up.includes("TOP")) return "EXP";
  if (up.includes("IGL") || up.includes("CAPTAIN") || up.includes("KAPTEN")) return "IGL";
  if (up.includes("RUSHER") || up.includes("ENTRY") || up.includes("DUELIST") || up.includes("FRAG")) return "FRAG";
  if (up.includes("SNIPER") || up.includes("AWP")) return "SNIP";
  if (up.includes("SUPPORT") || up.includes("SENTINEL")) return "SUPP";
  if (up.includes("ANALYST") || up.includes("ANALIS")) return "ANLS";
  return up.replace(/[^A-Z0-9]/g, "").slice(0, 5) || "FLEX";
}

function shortenGameCode(game?: string): string {
  if (!game) return "ESP";
  const g = game.toLowerCase();
  if (g.includes("mobile legends") || g === "mlbb") return "MLBB";
  if (g.includes("pubg")) return "PUBGM";
  if (g.includes("free fire") || g === "ff") return "FF";
  if (g.includes("valorant")) return "VAL";
  if (g.includes("honor of kings") || g === "hok") return "HOK";
  if (g.includes("efootball")) return "EFB";
  if (g.includes("fc ") || g.includes("fifa")) return "FC25";
  if (g.includes("dota")) return "DOTA2";
  if (g.includes("tekken")) return "TKN8";
  if (g.includes("call of duty") || g.includes("cod")) return "CODM";
  if (g.includes("point blank")) return "PB";
  return game.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 5) || "ESP";
}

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
  const rawUid = useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9]/g, "");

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
    useTransform(mouseY, [0, 1], reducedMotion ? [0, 0] : [9, -9]),
    { stiffness: 260, damping: 24 }
  );
  const rotateY = useSpring(
    useTransform(mouseX, [0, 1], reducedMotion ? [0, 0] : [-9, 9]),
    { stiffness: 260, damping: 24 }
  );

  const glareX = useTransform(mouseX, [0, 1], ["0%", "100%"]);
  const glareY = useTransform(mouseY, [0, 1], ["0%", "100%"]);
  const glareBackground = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.10) 32%, transparent 68%)`;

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

  const theme = TIER_THEMES[rarity] ?? TIER_THEMES.rookie;
  const isCompetitive = type === "player" || type === "team" || type === "coach";
  const isVerified = verification === "verified";
  const isCompact = size === "sm";

  const clipPathValue = isCompetitive ? SHIELD_CLIP_POLYGON : CREST_CLIP_POLYGON;
  const outerPath = isCompetitive ? SHIELD_OUTER_PATH : CREST_OUTER_PATH;
  const innerPath = isCompetitive ? SHIELD_INNER_PATH : CREST_INNER_PATH;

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
      ? `${data.game || "Esport"} • ${data.rosterCount?.current ?? 0}/${data.rosterCount?.max ?? 7} Roster`
      : type === "organizer"
      ? `${data.organizer?.organizationType || "Event Organizer"} • ${data.region.code}`
      : type === "venue"
      ? `${data.venue?.venueType || "Gaming Arena"} • ${data.region.code}`
      : type === "community"
      ? `${data.game || "Multi-Game"} • ${data.region.name}`
      : type === "campus"
      ? data.campus?.campusName || data.region.name
      : type === "school"
      ? `${data.school?.educationLevel || "Sekolah"} • ${data.region.code}`
      : type === "coach"
      ? `${data.team?.name || data.displayName} • ${data.game || "Esport"}`
      : `${data.team?.name || data.displayName}`;

  const ovrValue = data.rating?.ovr ?? (rarity === "legend" ? 90 : rarity === "elite" ? 82 : rarity === "contender" ? 71 : 58);
  const roleCode = shortenRoleCode(data.role, type);
  const gameCode = shortenGameCode(data.game);
  const regionCode = (data.region?.code || "SB").toUpperCase().slice(0, 6);

  // Build 6-stat (competitive) or 4-metric (ecosystem) grid
  const statItems = isCompetitive
    ? formatStatsForCard(type, data.rating?.subStats, ovrValue)
    : type === "organizer"
    ? formatStatsForCard("organizer", data.rating?.subStats, ovrValue)
    : [
        {
          code: type === "venue" ? "UNIT" : "MBR",
          label: type === "venue" ? "Station" : "Anggota",
          value:
            type === "venue"
              ? data.venue?.capacityUnits || 24
              : type === "community"
              ? data.community?.memberCount || 30
              : type === "campus"
              ? data.campus?.memberCount || 25
              : data.school?.studentCount || 20,
        },
        { code: "OVR", label: "Indeks", value: ovrValue },
        { code: "REG", label: "Wilayah", value: regionCode },
        { code: "GAME", label: "Fokus", value: gameCode },
      ];

  const leftStats = isCompetitive ? statItems.slice(0, 3) : statItems.slice(0, 2);
  const rightStats = isCompetitive ? statItems.slice(3, 6) : statItems.slice(2, 4);

  const isEmblemEntity = type === "team" || type === "organizer";
  const heroImageSrc = isEmblemEntity
    ? data.logoUrl || data.avatarUrl || DESIGNED_TEAM_PLACEHOLDER
    : data.avatarUrl || DESIGNED_AVATAR_PLACEHOLDER;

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
        perspective: 1100,
        WebkitPerspective: 1100,
        filter: theme.glowShadow,
      }}
    >
      <motion.div
        role={interactive || onClick ? "button" : undefined}
        tabIndex={interactive || onClick ? 0 : undefined}
        aria-label={`Kartu kolektor ${theme.name} ${primaryHeading} OVR ${ovrValue}, tekan Enter untuk membalik kartu`}
        onKeyDown={handleKeyDown}
        className="w-full h-full relative cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D79] rounded-3xl"
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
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
          className="absolute inset-0 w-full h-full"
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "rotateY(0deg) translateZ(1px)",
            WebkitTransform: "rotateY(0deg) translateZ(1px)",
            zIndex: isFlipped ? 0 : 10,
            pointerEvents: isFlipped ? "none" : "auto",
          }}
        >
          {/* SVG Layered Sculpted Metallic Shield & Foil Textures */}
          <svg
            viewBox="0 0 300 420"
            className="absolute inset-0 w-full h-full pointer-events-none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={theme.rimOuterStops[0]} />
                <stop offset="38%" stopColor={theme.rimOuterStops[1]} />
                <stop offset="72%" stopColor={theme.rimOuterStops[2]} />
                <stop offset="100%" stopColor={theme.rimOuterStops[3]} />
              </linearGradient>

              <linearGradient id={`upper-${uid}`} x1="12%" y1="0%" x2="88%" y2="100%">
                <stop offset="0%" stopColor={theme.upperBgStops[0]} />
                <stop offset="52%" stopColor={theme.upperBgStops[1]} />
                <stop offset="100%" stopColor={theme.upperBgStops[2]} />
              </linearGradient>

              <linearGradient id={`lower-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={theme.lowerBgStops[0]} />
                <stop offset="100%" stopColor={theme.lowerBgStops[1]} />
              </linearGradient>

              <linearGradient id={`sheen-${uid}`} x1="0%" y1="0%" x2="100%" y2="85%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
                <stop offset="28%" stopColor="#FFFFFF" stopOpacity="0.02" />
                <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0.20" />
                <stop offset="76%" stopColor="#FFFFFF" stopOpacity="0.0" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.16" />
              </linearGradient>

              {/* Elite Songket Minang Diamond Filigree Pattern */}
              <pattern
                id={`songket-${uid}`}
                width="26"
                height="26"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M13 2 L24 13 L13 24 L2 13 Z M13 7 L19 13 L13 19 L7 13 Z"
                  fill="none"
                  stroke="#FFF3B0"
                  strokeWidth="0.9"
                  strokeOpacity="0.26"
                />
                <circle cx="13" cy="13" r="1.5" fill="#FFF3B0" fillOpacity="0.32" />
              </pattern>

              {/* Legend Forged Carbon Diagonal Weave Pattern */}
              <pattern
                id={`carbon-${uid}`}
                width="10"
                height="10"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <rect width="5" height="5" fill="#FFFFFF" fillOpacity="0.045" />
                <rect x="5" y="5" width="5" height="5" fill="#FFFFFF" fillOpacity="0.045" />
              </pattern>

              <clipPath id={`clip-${uid}`}>
                <path d={innerPath} />
              </clipPath>
            </defs>

            {/* Legend Crown Top Ornament */}
            {rarity === "legend" && (
              <path
                d="M128 19 L133 7 L143 13 L150 2 L157 13 L167 7 L172 19 Z"
                fill={`url(#rim-${uid})`}
                stroke="#FFF5C0"
                strokeWidth="0.9"
              />
            )}

            {/* Outer Metallic Bevel Frame */}
            <path d={outerPath} fill={`url(#rim-${uid})`} />

            {/* Inner Clipped Foil Body */}
            <g clipPath={`url(#clip-${uid})`}>
              {/* Upper Stage Metallic Foil */}
              <rect x="0" y="0" width="300" height="245" fill={`url(#upper-${uid})`} />

              {/* Lower Stage Foil (Dark Championship Gold Contrast for Elite, Obsidian for Legend) */}
              <rect x="0" y="232" width="300" height="190" fill={`url(#lower-${uid})`} />

              {/* Diagonal Brushed Satin Reflection Bands */}
              <polygon
                points="0,40 165,0 245,0 0,195"
                fill={`url(#sheen-${uid})`}
              />
              <polygon
                points="120,250 300,90 300,175 185,260"
                fill="#FFFFFF"
                fillOpacity={rarity === "legend" ? "0.06" : "0.14"}
              />

              {/* Tier-Specific Signature Surface Patterns */}
              {rarity === "elite" && (
                <rect x="195" y="24" width="95" height="215" fill={`url(#songket-${uid})`} />
              )}
              {rarity === "legend" && (
                <>
                  <rect x="0" y="0" width="300" height="420" fill={`url(#carbon-${uid})`} />
                  {/* Subtle Crimson-Gold Diagonal Energy Vein */}
                  <path
                    d="M 18 242 L 282 242"
                    stroke="#FF2E63"
                    strokeOpacity="0.55"
                    strokeWidth="1.5"
                  />
                </>
              )}
            </g>

            {/* Crisp Inner Metallic Hairline Trim */}
            <path
              d={innerPath}
              fill="none"
              stroke={theme.rimInnerColor}
              strokeOpacity={rarity === "legend" ? "0.7" : "0.62"}
              strokeWidth="1.5"
            />
          </svg>

          {/* Clipped Content Interior matching exact Shield/Crest Polygon */}
          <div
            className="absolute inset-0 w-full h-full flex flex-col justify-between overflow-hidden"
            style={{ clipPath: clipPathValue }}
          >
            {/* Dynamic Pointer Glare Overlay */}
            {!reducedMotion && interactive && !isFlipped && isHovered && (
              <motion.div
                className="absolute inset-0 pointer-events-none z-30"
                style={{ background: glareBackground }}
              />
            )}

            {/* 1. TOP CREST RIBBON ("ESPORT SUMBAR") */}
            <div className="relative z-30 flex justify-center pt-[4.8%] pb-0.5 shrink-0">
              <div
                className="px-2.5 py-[2px] rounded-md border border-white/20 shadow-sm flex flex-col items-center leading-none"
                style={{ backgroundColor: theme.crestRibbonBg }}
              >
                <span
                  className="font-mono text-[8px] tracking-[0.2em] uppercase font-bold opacity-85"
                  style={{ color: theme.crestRibbonText }}
                >
                  ESPORT
                </span>
                <span
                  className="font-heading text-[11px] font-extrabold tracking-wider uppercase -mt-[1px]"
                  style={{ color: theme.crestRibbonText }}
                >
                  SUMBAR
                </span>
              </div>
            </div>

            {/* 2. UPPER HERO STAGE: Left OVR Vertical Rail + Right Studio Portrait/Emblem */}
            <div className="relative z-20 flex-1 flex items-stretch px-[9.5%] pt-0.5 min-h-0 overflow-hidden">
              {/* Left Vertical EA FC Stat Rail */}
              <div className="w-[31%] flex flex-col items-center justify-start pt-1 pr-1 shrink-0 text-center">
                <div className="relative flex flex-col items-center">
                  <span
                    className={`font-heading font-extrabold leading-[0.88] tabular-nums tracking-tight ${
                      isCompact ? "text-[32px]" : "text-[40px]"
                    } ${theme.ovrColor}`}
                  >
                    {ovrValue}
                  </span>
                  {data.rating?.isProvisional && isCompetitive && (
                    <span className="mt-0.5 px-1 py-[1px] rounded text-[8px] font-mono font-bold uppercase tracking-wider bg-black/35 text-white/90">
                      PRO
                    </span>
                  )}
                </div>

                <span
                  className={`font-heading font-bold uppercase tracking-wider mt-1 leading-none ${
                    isCompact ? "text-[11px]" : "text-[12px]"
                  } ${theme.railTextColor}`}
                >
                  {roleCode}
                </span>

                <div
                  className="w-7 h-[1.5px] my-1.5 rounded-full"
                  style={{ backgroundColor: theme.dividerColor }}
                />

                <span
                  className={`font-heading font-bold uppercase tracking-wide leading-none ${
                    isCompact ? "text-[10px]" : "text-[11px]"
                  } ${theme.railMutedColor}`}
                >
                  {regionCode}
                </span>

                <span
                  className={`mt-1 px-1.5 py-[2px] rounded text-[9px] font-mono font-bold uppercase leading-none ${
                    theme.isLightUpper
                      ? "bg-black/15 text-[#111927]"
                      : "bg-white/10 text-[#FDE68A] border border-[#D4AF37]/40"
                  }`}
                >
                  {gameCode}
                </span>

                {/* Verified Gold Seal */}
                {isVerified && (
                  <div
                    className="mt-1.5 w-6 h-6 rounded-full bg-[#1C1405] border border-[#F7D774] flex items-center justify-center shadow-md"
                    title={
                      data.badgeNumber
                        ? `Terverifikasi Resmi • ${data.badgeNumber}`
                        : "Terverifikasi Resmi ESPORT SUMBAR"
                    }
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#F7D774]" />
                  </div>
                )}
              </div>

              {/* Center-Right Hero Portrait / Emblem Stage (strictly contained below top crest ribbon) */}
              <div className="relative flex-1 flex items-end justify-center overflow-hidden rounded-t-xl">
                {isEmblemEntity ? (
                  <div className="w-full h-full flex flex-col items-center justify-center pb-1.5">
                    <div
                      className={`w-[80px] h-[80px] sm:w-[92px] sm:h-[92px] rounded-2xl p-2 flex items-center justify-center border shadow-lg ${
                        theme.isLightUpper
                          ? "bg-[#0E1224]/90 border-black/25"
                          : "bg-[#120F24]/90 border-[#F7D774]/45"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={heroImageSrc}
                        alt={primaryHeading}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = DESIGNED_TEAM_PLACEHOLDER;
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="relative w-full h-full flex items-end justify-center overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={heroImageSrc}
                      alt={primaryHeading}
                      className="w-full h-full object-cover object-top"
                      style={{
                        WebkitMaskImage:
                          "linear-gradient(to bottom, rgba(0,0,0,1) 66%, rgba(0,0,0,0) 100%)",
                        maskImage:
                          "linear-gradient(to bottom, rgba(0,0,0,1) 66%, rgba(0,0,0,0) 100%)",
                      }}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = DESIGNED_AVATAR_PLACEHOLDER;
                      }}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* 3. NAMEPLATE RIBBON + 6-STAT COLLECTOR GRID (inscribed safely above V-taper) */}
            <div className="relative z-20 px-[11%] pb-[7.5%] pt-0.5 flex flex-col shrink-0">
              {/* Top Metallic Divider */}
              <div
                className="w-full h-[1.5px] mb-1"
                style={{ backgroundColor: theme.dividerColor }}
              />

              {/* Primary Nameplate */}
              <div className="text-center">
                <h3
                  className={`font-heading font-extrabold uppercase tracking-wider leading-none truncate ${
                    isCompact ? "text-[17px]" : "text-[20px]"
                  } ${theme.nameColor}`}
                >
                  {primaryHeading}
                </h3>
                <p
                  className={`text-[10px] font-medium truncate mt-0.5 leading-tight ${theme.subColor}`}
                >
                  {secondarySubtitle}
                </p>
              </div>

              {/* Mid Metallic Divider */}
              <div
                className="w-[86%] mx-auto h-[1px] my-1.5"
                style={{ backgroundColor: theme.dividerColor }}
              />

              {/* 2-Column Collector Stat Grid */}
              <div className="grid grid-cols-2 items-center relative px-1.5">
                <div
                  className="absolute left-1/2 top-0.5 bottom-0.5 w-[1px] -translate-x-1/2"
                  style={{ backgroundColor: theme.dividerColor }}
                />

                <div className="flex flex-col gap-[2px] pr-2.5">
                  {leftStats.map((st) => (
                    <div
                      key={st.code}
                      className="flex items-baseline justify-between gap-1 leading-none"
                    >
                      <span
                        className={`font-heading font-bold uppercase tracking-wide ${
                          isCompact ? "text-[10.5px]" : "text-[11.5px]"
                        } ${theme.statLabelColor}`}
                      >
                        {st.code}
                      </span>
                      <span
                        className={`font-heading font-extrabold tabular-nums ${
                          isCompact ? "text-[13.5px]" : "text-[15px]"
                        } ${theme.statValueColor}`}
                      >
                        {st.value}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col gap-[2px] pl-2.5">
                  {rightStats.map((st) => (
                    <div
                      key={st.code}
                      className="flex items-baseline justify-between gap-1 leading-none"
                    >
                      <span
                        className={`font-heading font-bold uppercase tracking-wide ${
                          isCompact ? "text-[10.5px]" : "text-[11.5px]"
                        } ${theme.statLabelColor}`}
                      >
                        {st.code}
                      </span>
                      <span
                        className={`font-heading font-extrabold tabular-nums ${
                          isCompact ? "text-[13.5px]" : "text-[15px]"
                        } ${theme.statValueColor}`}
                      >
                        {st.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Crest Tip: Centered cleanly inside the lower V-point */}
              <div className="mt-2 flex items-center justify-center gap-1.5 px-6">
                <span
                  className={`font-mono text-[9px] uppercase font-bold tracking-wider ${
                    theme.isLightLower ? "text-[#2B150A]/85" : "text-[#FDE68A]/85"
                  }`}
                >
                  {theme.name}
                </span>
                {interactive && (
                  <button
                    type="button"
                    onClick={handleFlip}
                    aria-label={`Balik kartu ${primaryHeading} untuk melihat QR dan statistik rating`}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold transition-colors cursor-pointer ${theme.flipBtnClass}`}
                  >
                    <RotateCw className="w-2.5 h-2.5" />
                    <span>Balik</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ==================== BACK FACE (MATCHING SCULPTED SHIELD) ==================== */}
        <div
          className="absolute inset-0 w-full h-full"
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "rotateY(180deg) translateZ(1px)",
            WebkitTransform: "rotateY(180deg) translateZ(1px)",
            zIndex: isFlipped ? 10 : 0,
            pointerEvents: isFlipped ? "auto" : "none",
          }}
        >
          {/* Sculpted Dark Obsidian-Metallic Back Shield */}
          <svg
            viewBox="0 0 300 420"
            className="absolute inset-0 w-full h-full pointer-events-none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d={outerPath} fill={`url(#rim-${uid})`} />
            <path d={innerPath} fill="#090C1C" />
            <path
              d={innerPath}
              fill="none"
              stroke={theme.rimInnerColor}
              strokeOpacity="0.6"
              strokeWidth="1.4"
            />
          </svg>

          <div
            className="absolute inset-0 w-full h-full flex flex-col justify-between px-[11%] pt-[12%] pb-[13%] text-[#F5F7FF] overflow-hidden"
            style={{ clipPath: clipPathValue }}
          >
            {/* Back Top Header (sits safely inside shield upper shoulders) */}
            <div className="flex items-start justify-between gap-2 pb-1.5 border-b border-white/10">
              <div className="min-w-0">
                <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-[#F7D774] block truncate">
                  {theme.name} • {theme.material}
                </span>
                <span className="font-mono text-[10.5px] font-bold text-white truncate block mt-0.5">
                  {data.esportId}
                </span>
              </div>
              {interactive && (
                <button
                  type="button"
                  onClick={handleFlip}
                  aria-label="Kembali ke sisi depan kartu"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 border border-white/15 hover:bg-white/20 text-[10px] font-semibold text-white shrink-0 cursor-pointer"
                >
                  <RotateCw className="w-2.5 h-2.5" />
                  <span>Depan</span>
                </button>
              )}
            </div>

            {/* ESBR Rating & Track Record Summary */}
            <div className="flex-1 py-1.5 flex flex-col gap-1.5 min-h-0 overflow-hidden">
              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="p-1.5 rounded-lg bg-[#131830] border border-white/10">
                  <span className="text-[9px] font-mono text-[#94A3B8] block">OVR</span>
                  <span className="font-heading text-base font-extrabold text-[#F7D774] leading-none">
                    {ovrValue}
                  </span>
                </div>
                <div className="p-1.5 rounded-lg bg-[#131830] border border-white/10">
                  <span className="text-[9px] font-mono text-[#94A3B8] block">ESBR</span>
                  <span className="font-heading text-sm font-bold text-white leading-none">
                    {data.rating?.esbrPoints ?? 1200}
                  </span>
                </div>
                <div className="p-1.5 rounded-lg bg-[#131830] border border-white/10">
                  <span className="text-[9px] font-mono text-[#94A3B8] block">W-L</span>
                  <span className="font-heading text-sm font-bold text-[#2BB673] leading-none">
                    {data.rating?.wins ?? 0}-{data.rating?.losses ?? 0}
                  </span>
                </div>
              </div>

              {/* Highlights / Achievements */}
              <div className="flex-1 min-h-0">
                <span className="text-[9px] font-mono uppercase tracking-wider text-[#94A3B8] flex items-center gap-1 mb-1">
                  <Trophy className="w-3 h-3 text-[#F7D774]" />
                  <span>Rekam Jejak &amp; Afiliasi</span>
                </span>

                {data.achievements && data.achievements.length > 0 ? (
                  <div className="flex flex-col gap-1">
                    {data.achievements.slice(0, 2).map((ach, i) => (
                      <div
                        key={i}
                        className="px-2 py-1 rounded-lg bg-[#131830] border border-white/10 flex items-center justify-between gap-1.5 text-[10px]"
                      >
                        <span className="text-white font-semibold truncate">{ach.title}</span>
                        <span className="text-[#F7D774] font-mono shrink-0">{ach.year}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="px-2.5 py-1.5 rounded-lg bg-[#131830] border border-white/10 text-[10px] text-[#CBD5E1] flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[#94A3B8] flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#FF4D79]" /> Wilayah
                      </span>
                      <span className="font-semibold text-white truncate max-w-[110px]">
                        {data.region.name}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#94A3B8] flex items-center gap-1">
                        <Users className="w-3 h-3 text-[#F7D774]" /> Afiliasi
                      </span>
                      <span className="font-semibold text-white truncate max-w-[110px]">
                        {data.team?.name ||
                          (type === "organizer"
                            ? data.organizer?.organizationType || "Event Organizer"
                            : type === "team"
                            ? `Tim • ${data.game}`
                            : "Independen")}
                      </span>
                    </div>
                    {data.badgeNumber && (
                      <div className="flex items-center justify-between">
                        <span className="text-[#94A3B8] flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-[#2BB673]" /> Lencana
                        </span>
                        <span className="font-mono text-[#F7D774] truncate max-w-[110px]">
                          {data.badgeNumber}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Scannable QR Verification Block — inscribed safely above lower V-taper (zero corner clipping!) */}
            <div className="pt-2 border-t border-white/10 flex items-center gap-2.5 px-1">
              <div className="p-1.5 rounded-lg bg-white shadow-md shrink-0">
                <QRCodeSVG
                  value={publicUrl}
                  size={isCompact ? 62 : 70}
                  level="M"
                  includeMargin={false}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="inline-flex items-center gap-1 text-[10px] font-bold text-[#F7D774]">
                  <Award className="w-3 h-3 shrink-0" />
                  <span>Pindai Keaslian</span>
                </div>
                <p className="text-[9.5px] text-[#CBD5E1] leading-snug mt-0.5">
                  Verifikasi OVR &amp; kartu resmi ESPORT SUMBAR.
                </p>
                {data.joinedAt && (
                  <span className="mt-0.5 inline-flex items-center gap-1 text-[9px] font-mono text-[#94A3B8]">
                    <Calendar className="w-2.5 h-2.5" /> {data.joinedAt}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
