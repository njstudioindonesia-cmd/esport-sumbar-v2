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
import { RotateCw, ShieldCheck } from "lucide-react";
import { formatStatsForCard } from "@esport-sumbar/domain";
import { EsportCardProps, CardRarity, CardSize } from "@/types/card";

/**
 * ESPORT SUMBAR V5: "MARAWA MONOLITH" ORIGINAL COLLECTOR CARD SYSTEM
 * Strictly faithful to ref_v5_brand_card_system_1797943296676.jpg:
 * - ONE 100% consistent precision chamfered 5:7 monolith silhouette across all 8 entities (Front & Back)
 * - ZERO EA FC shield cloning, ZERO V-taper clipping, 100% rectangular interior safe frame
 * - Signature vertical 3-color Marawa heritage spine (Obsidian / Minang Crimson / Songket Gold)
 * - Signature metallic twin-peak Bagonjong crest emblem centered cleanly in the top rail
 * - 4 unmistakable physical materials (Burnished Copper, Brushed Platinum, 24K Songket Gold, Forged Carbon Legend)
 */
interface MonolithTierTheme {
  name: string;
  material: string;
  rimStops: [string, string, string, string];
  innerHairline: string;
  bodyStops: [string, string];
  accentInk: string;
  ovrInk: string;
  badgeBorder: string;
  badgeText: string;
  dividerColor: string;
  labelInk: string;
  valueInk: string;
  serialInk: string;
  bagonjongFill: [string, string];
  dropShadow: string;
  flipBtnClass: string;
}

const MONOLITH_THEMES: Record<CardRarity, MonolithTierTheme> = {
  rookie: {
    name: "ROOKIE",
    material: "Burnished Copper-Bronze",
    rimStops: ["#E5AA80", "#B97549", "#724023", "#D18E62"],
    innerHairline: "rgba(229, 170, 128, 0.45)",
    bodyStops: ["#1E1714", "#110D0B"],
    accentInk: "#E5AA80",
    ovrInk: "#FAF3EB",
    badgeBorder: "rgba(229, 170, 128, 0.55)",
    badgeText: "#F2C5A4",
    dividerColor: "rgba(229, 170, 128, 0.28)",
    labelInk: "#C6A48D",
    valueInk: "#FAF3EB",
    serialInk: "#B5947E",
    bagonjongFill: ["#E8B088", "#9D5F38"],
    dropShadow: "drop-shadow(0 18px 34px rgba(0, 0, 0, 0.58))",
    flipBtnClass:
      "border-[#E5AA80]/45 text-[#F2C5A4] hover:bg-[#E5AA80]/15 hover:border-[#E5AA80]",
  },
  contender: {
    name: "CONTENDER",
    material: "Brushed Titanium-Silver",
    rimStops: ["#F1F5F9", "#AEB9C9", "#5C687A", "#CBD5E1"],
    innerHairline: "rgba(226, 232, 240, 0.46)",
    bodyStops: ["#171E2B", "#0D1119"],
    accentInk: "#E2E8F0",
    ovrInk: "#FFFFFF",
    badgeBorder: "rgba(226, 232, 240, 0.55)",
    badgeText: "#E2E8F0",
    dividerColor: "rgba(203, 213, 225, 0.28)",
    labelInk: "#9FB0C7",
    valueInk: "#F8FAFC",
    serialInk: "#94A3B8",
    bagonjongFill: ["#F8FAFC", "#8A9BB2"],
    dropShadow: "drop-shadow(0 18px 34px rgba(0, 0, 0, 0.62))",
    flipBtnClass:
      "border-[#CBD5E1]/45 text-[#E2E8F0] hover:bg-white/10 hover:border-white/75",
  },
  elite: {
    name: "ELITE",
    material: "24K Songket Gold",
    rimStops: ["#FFF1AC", "#E2B542", "#8F6512", "#F6D776"],
    innerHairline: "rgba(246, 215, 118, 0.55)",
    bodyStops: ["#1B1509", "#0D0A04"],
    accentInk: "#F6D776",
    ovrInk: "#FFF9E0",
    badgeBorder: "rgba(246, 215, 118, 0.65)",
    badgeText: "#F6D776",
    dividerColor: "rgba(246, 215, 118, 0.34)",
    labelInk: "#D8BC74",
    valueInk: "#FFFDF5",
    serialInk: "#C5A85E",
    bagonjongFill: ["#FFF0A6", "#B68419"],
    dropShadow: "drop-shadow(0 20px 38px rgba(180, 130, 20, 0.28))",
    flipBtnClass:
      "border-[#F6D776]/55 text-[#F6D776] hover:bg-[#F6D776]/15 hover:border-[#FFF1AC]",
  },
  legend: {
    name: "LEGEND",
    material: "Forged Carbon Marawa",
    rimStops: ["#D91147", "#F6D776", "#D91147", "#F6D776"],
    innerHairline: "rgba(246, 215, 118, 0.58)",
    bodyStops: ["#130E16", "#08070B"],
    accentInk: "#F6D776",
    ovrInk: "#FFFFFF",
    badgeBorder: "rgba(246, 215, 118, 0.72)",
    badgeText: "#FDE68A",
    dividerColor: "rgba(246, 215, 118, 0.34)",
    labelInk: "#D4B678",
    valueInk: "#FFFFFF",
    serialInk: "#C2A670",
    bagonjongFill: ["#FDE68A", "#D8A93A"],
    dropShadow: "drop-shadow(0 22px 42px rgba(217, 17, 71, 0.28))",
    flipBtnClass:
      "border-[#F6D776]/55 text-[#FDE68A] hover:bg-[#D91147]/25 hover:border-[#FDE68A]",
  },
};

const ENTITY_TAG_LABELS: Record<string, string> = {
  player: "ATLET",
  team: "TIM",
  coach: "PELATIH",
  organizer: "EVENT ORGANIZER",
  community: "KOMUNITAS",
  venue: "VENUE",
  campus: "KAMPUS",
  school: "SEKOLAH",
};

const DESIGNED_AVATAR_PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 240'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23232734'/%3E%3Cstop offset='1' stop-color='%230D0E13'/%3E%3C/linearGradient%3E%3C/defs%3E%3Ccircle cx='120' cy='86' r='44' fill='url(%23g)'/%3E%3Cpath d='M36 236c0-48 38-84 84-84s84 36 84 84H36z' fill='url(%23g)'/%3E%3Cpath d='M98 110L120 138L142 110H132L120 125L108 110H98Z' fill='%23D91147'/%3E%3C/svg%3E";

const DESIGNED_TEAM_PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Cpolygon points='100,18 174,56 174,142 100,182 26,142 26,56' fill='%2312141B' stroke='%23D8A93A' stroke-width='4'/%3E%3Cpath d='M62 72 L86 112 L100 94 L114 112 L138 72 L124 128 L100 110 L76 128 Z' fill='%23D91147'/%3E%3C/svg%3E";

/**
 * UNIFIED MARAWA MONOLITH GEOMETRY (viewBox 300x420)
 * Precision 45-degree bevel ONLY on outer top-right (282->296) & outer bottom-left (18->4).
 * Inner content safe rectangle is 100% unclipped at every size.
 */
const MONOLITH_OUTER_PATH =
  "M 14 4 L 280 4 L 296 20 L 296 406 Q 296 416 286 416 L 20 416 L 4 400 L 4 14 Q 4 4 14 4 Z";

const MONOLITH_INNER_PATH =
  "M 17 10 L 277 10 L 290 23 L 290 403 Q 290 410 283 410 L 23 410 L 10 397 L 10 17 Q 10 10 17 10 Z";

const MONOLITH_CLIP_POLYGON =
  "polygon(1.3% 1.0%, 93.3% 1.0%, 98.7% 4.8%, 98.7% 99.0%, 6.7% 99.0%, 1.3% 95.2%)";

// Locked 5:7 physical collector ratio across every size
const SIZE_CLASSES: Record<CardSize, string> = {
  sm: "w-[248px] aspect-[5/7]",
  md: "w-[292px] aspect-[5/7]",
  lg: "w-[336px] aspect-[5/7]",
  mobile: "w-[276px] sm:w-[292px] max-w-full aspect-[5/7]",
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
  if (up.includes("RUSHER") || up.includes("ENTRY") || up.includes("DUELIST") || up.includes("FRAG"))
    return "FRAG";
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

/**
 * Minimalist Bagonjong Twin-Peak Architectural Crest Emblem (Original ESPORT SUMBAR Mark)
 */
function BagonjongCrest({
  fillTop,
  fillBottom,
  uid,
  className = "w-7 h-5",
}: {
  fillTop: string;
  fillBottom: string;
  uid: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 44 30" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`bgj-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={fillTop} />
          <stop offset="100%" stopColor={fillBottom} />
        </linearGradient>
      </defs>
      {/* Sculpted Rumah Gadang twin-spire silhouette with crisp central notch */}
      <path
        d="M3 4 L14 26 L22 18 L30 26 L41 4 L30 14 L22 9 L14 14 Z"
        fill={`url(#bgj-${uid})`}
      />
      <path d="M16 25 L22 20 L28 25 L22 28 Z" fill={fillTop} opacity="0.9" />
    </svg>
  );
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
    useTransform(mouseY, [0, 1], reducedMotion ? [0, 0] : [7, -7]),
    { stiffness: 260, damping: 24 }
  );
  const rotateY = useSpring(
    useTransform(mouseX, [0, 1], reducedMotion ? [0, 0] : [-7, 7]),
    { stiffness: 260, damping: 24 }
  );

  const glareX = useTransform(mouseX, [0, 1], ["0%", "100%"]);
  const glareY = useTransform(mouseY, [0, 1], ["0%", "100%"]);
  const glareBackground = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 34%, transparent 68%)`;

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

  const theme = MONOLITH_THEMES[rarity] ?? MONOLITH_THEMES.rookie;
  const isCompetitive = type === "player" || type === "team" || type === "coach";
  const isVerified = verification === "verified";
  const isCompact = size === "sm";
  const entityTag = ENTITY_TAG_LABELS[type] || "ENTITAS";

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
      ? `${data.region.name} • ${data.rosterCount?.current ?? 0}/${data.rosterCount?.max ?? 7} Roster`
      : type === "organizer"
      ? `${data.organizer?.organizationType || "Event Organizer"} • ${data.region.name}`
      : type === "venue"
      ? `${data.venue?.venueType || "Gaming Arena"} • ${data.region.name}`
      : type === "community"
      ? `${data.region.name} • ${data.game || "Multi-Game"}`
      : type === "campus"
      ? `${data.campus?.campusName || data.region.name}`
      : type === "school"
      ? `${data.school?.educationLevel || "Sekolah"} • ${data.region.name}`
      : type === "coach"
      ? `${data.region.name} • ${data.team?.name || data.communityAffiliation?.name || data.displayName}`
      : `${data.region.name} • ${data.team?.name || data.communityAffiliation?.name || data.displayName}`;

  const showAffiliationEmblems =
    (type === "player" || type === "coach") &&
    Boolean(data.team?.name || data.communityAffiliation?.name);

  const ovrValue =
    data.rating?.ovr ??
    (rarity === "legend" ? 90 : rarity === "elite" ? 82 : rarity === "contender" ? 71 : 58);
  const roleCode = shortenRoleCode(data.role, type);
  const gameCode = shortenGameCode(data.game);
  const regionCode = (data.region?.code || "SB").toUpperCase().slice(0, 6);

  // Build 6-stat (competitive + EO -> 3x2 grid) or 4-metric (ecosystem -> 2x2 grid)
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

  const isSixStat = statItems.length >= 6;
  const col1 = isSixStat ? [statItems[0], statItems[3]] : [statItems[0], statItems[2]];
  const col2 = isSixStat ? [statItems[1], statItems[4]] : [statItems[1], statItems[3]];
  const col3 = isSixStat ? [statItems[2], statItems[5]] : null;

  const isEmblemEntity = type === "team" || type === "organizer";
  const heroImageSrc = isEmblemEntity
    ? data.logoUrl || data.avatarUrl || DESIGNED_TEAM_PLACEHOLDER
    : data.avatarUrl || DESIGNED_AVATAR_PLACEHOLDER;

  const backAffiliation =
    type === "team"
      ? `Tim • ${data.game || "Esport"}`
      : type === "organizer"
      ? data.organizer?.organizationType || "Event Organizer"
      : type === "community"
      ? `Komunitas • ${data.region.name}`
      : type === "venue"
      ? data.venue?.venueType || "Gaming Arena"
      : [data.team?.name, data.communityAffiliation?.name].filter(Boolean).join(" • ") ||
        data.campus?.campusName ||
        data.school?.schoolName ||
        "Independen Sumbar";

  const backRecordText =
    data.rating && (data.rating.matchesPlayed ?? 0) > 0
      ? `${data.rating.wins ?? 0}W - ${data.rating.losses ?? 0}L (${data.rating.esbrPoints ?? 1200} PTS)`
      : `OVR ${ovrValue} • ${data.rating?.isProvisional ? "Provisional" : theme.name}`;

  const renderChassisSvg = (faceId: string, isBackFace: boolean) => (
    <svg
      viewBox="0 0 300 420"
      className="absolute inset-0 w-full h-full pointer-events-none"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`rim-${uid}-${faceId}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={theme.rimStops[0]} />
          <stop offset="36%" stopColor={theme.rimStops[1]} />
          <stop offset="72%" stopColor={theme.rimStops[2]} />
          <stop offset="100%" stopColor={theme.rimStops[3]} />
        </linearGradient>

        <linearGradient id={`body-${uid}-${faceId}`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={theme.bodyStops[0]} />
          <stop offset="100%" stopColor={theme.bodyStops[1]} />
        </linearGradient>

        <linearGradient id={`sheen-${uid}-${faceId}`} x1="0%" y1="0%" x2="100%" y2="75%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.11" />
          <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.0" />
          <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
        </linearGradient>

        {/* Elite Songket Minang Geometric Corner Filigree */}
        <pattern
          id={`songket-${uid}-${faceId}`}
          width="22"
          height="22"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M11 2 L20 11 L11 20 L2 11 Z M11 6 L16 11 L11 16 L6 11 Z"
            fill="none"
            stroke="#F6D776"
            strokeWidth="0.75"
            strokeOpacity="0.24"
          />
        </pattern>

        {/* Legend Forged Carbon Diagonal Weave */}
        <pattern
          id={`carbon-${uid}-${faceId}`}
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="5" height="5" fill="#FFFFFF" fillOpacity="0.045" />
          <rect x="5" y="5" width="5" height="5" fill="#FFFFFF" fillOpacity="0.045" />
        </pattern>

        <clipPath id={`clip-${uid}-${faceId}`}>
          <path d={MONOLITH_INNER_PATH} />
        </clipPath>
      </defs>

      {/* Outer Metallic Bevel Monolith Frame */}
      <path d={MONOLITH_OUTER_PATH} fill={`url(#rim-${uid}-${faceId})`} />

      {/* Interior Dark Anodized Chassis */}
      <g clipPath={`url(#clip-${uid}-${faceId})`}>
        <rect x="0" y="0" width="300" height="420" fill={`url(#body-${uid}-${faceId})`} />

        {/* Subtle Brushed Satin Diagonal Reflection */}
        <polygon points="0,30 190,0 265,0 0,210" fill={`url(#sheen-${uid}-${faceId})`} />

        {/* Tier Signature Surface Craft */}
        {rarity === "elite" && !isBackFace && (
          <rect x="192" y="10" width="98" height="224" fill={`url(#songket-${uid}-${faceId})`} />
        )}
        {rarity === "legend" && (
          <rect x="0" y="0" width="300" height="420" fill={`url(#carbon-${uid}-${faceId})`} />
        )}

        {/* Original Signature Vertical 3-Color Marawa Heritage Spine (Left Inner Margin) */}
        <rect x="15" y="58" width="2.2" height="302" fill="#0B0C10" />
        <rect x="17.2" y="58" width="2.4" height="302" fill="#D91147" />
        <rect x="19.6" y="58" width="2.2" height="302" fill="#D8A93A" />
      </g>

      {/* Crisp Inner Metallic Hairline Trim */}
      <path
        d={MONOLITH_INNER_PATH}
        fill="none"
        stroke={theme.innerHairline}
        strokeWidth="1.2"
      />
    </svg>
  );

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
        filter: theme.dropShadow,
      }}
    >
      {/* Legend Bagonjong Gold Crown Crest (Mounted cleanly above top bezel, zero content overlap) */}
      {rarity === "legend" && !isFlipped && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-[10px] left-1/2 -translate-x-1/2 z-30"
        >
          <svg viewBox="0 0 64 18" className="w-14 h-4">
            <path
              d="M6 17 L16 6 L25 12 L32 2 L39 12 L48 6 L58 17 Z"
              fill="#F6D776"
              stroke="#8F6512"
              strokeWidth="1.2"
            />
          </svg>
        </div>
      )}

      {/* Outer 3D Pointer Tilt Layer (isolated from 180-degree flip layer) */}
      <motion.div
        className="w-full h-full relative"
        style={{
          rotateX: isFlipped ? 0 : rotateX,
          rotateY: isFlipped ? 0 : rotateY,
          transformStyle: "preserve-3d",
          WebkitTransformStyle: "preserve-3d",
          willChange: isHovered ? "transform" : "auto",
        }}
      >
        <motion.div
          role={interactive || onClick ? "button" : undefined}
          tabIndex={interactive || onClick ? 0 : undefined}
          aria-label={`Kartu kolektor ${theme.name} ${primaryHeading} OVR ${ovrValue}, tekan Enter untuk membalik kartu`}
          onKeyDown={handleKeyDown}
          className="w-full h-full relative cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91147] rounded-xl"
          animate={{ rotateY: isFlipped ? 180 : 0 }}
          transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
          style={{
            transformStyle: "preserve-3d",
            WebkitTransformStyle: "preserve-3d",
          }}
          onClick={handleCardClick}
        >
        {/* ==================== FRONT FACE (MARAWA MONOLITH) ==================== */}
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
          {renderChassisSvg("front", false)}

          {/* Guaranteed 100% Unclipped Interior Layout */}
          <div
            className="absolute inset-0 w-full h-full flex flex-col justify-between overflow-hidden"
            style={{ clipPath: MONOLITH_CLIP_POLYGON }}
          >
            {/* Dynamic Pointer Sheen */}
            {!reducedMotion && interactive && !isFlipped && isHovered && (
              <motion.div
                className="absolute inset-0 pointer-events-none z-30"
                style={{ background: glareBackground }}
              />
            )}

            {/* ZONE 1: TOP CREDENTIAL RAIL (Brand + Bagonjong Crest + Tier/Verified) */}
            <div
              className={`relative z-20 flex items-center justify-between gap-1 shrink-0 ${
                isCompact ? "px-4 pt-3 pb-2" : "px-5 pt-3.5 pb-2.5"
              }`}
              style={{ borderBottom: `1px solid ${theme.dividerColor}` }}
            >
              <div className="flex flex-col leading-none min-w-0">
                <span className="font-heading text-[11px] sm:text-[12px] font-extrabold tracking-wider uppercase text-[#F7F6F2] truncate">
                  ESPORT SUMBAR
                </span>
                <span
                  className="font-mono text-[8.5px] font-bold uppercase tracking-widest mt-0.5 truncate"
                  style={{ color: theme.labelInk }}
                >
                  + {entityTag}
                </span>
              </div>

              <BagonjongCrest
                fillTop={theme.bagonjongFill[0]}
                fillBottom={theme.bagonjongFill[1]}
                uid={`${uid}-f`}
                className={isCompact ? "w-6 h-4 shrink-0" : "w-7 h-5 shrink-0"}
              />

              <div className="flex items-center gap-1 shrink-0">
                <span
                  className="px-1.5 py-[2px] rounded-[4px] font-mono text-[8.5px] font-bold uppercase tracking-wider leading-none flex items-center gap-1"
                  style={{
                    border: `1px solid ${theme.badgeBorder}`,
                    color: theme.badgeText,
                    backgroundColor: "rgba(0, 0, 0, 0.35)",
                  }}
                >
                  <span>{theme.name}</span>
                  {isVerified && (
                    <ShieldCheck
                      className="w-2.5 h-2.5 text-[#F6D776] shrink-0"
                      aria-label="Terverifikasi Resmi"
                    />
                  )}
                </span>
              </div>
            </div>

            {/* ZONE 2: HERO PORTRAIT / EMBLEM + RIGHT TELEMETRY RAIL */}
            <div
              className={`relative z-20 flex-1 flex items-stretch min-h-0 overflow-hidden ${
                isCompact ? "pl-[26px] pr-3.5" : "pl-[30px] pr-4"
              }`}
              style={{ borderBottom: `1px solid ${theme.dividerColor}` }}
            >
              {/* Left-Center Studio Portrait / Emblem */}
              <div className="relative flex-1 flex items-end justify-center overflow-hidden pr-2 pt-1.5">
                {isEmblemEntity ? (
                  <div className="w-full h-full flex items-center justify-center pb-2">
                    <div className="w-[82px] h-[82px] sm:w-[96px] sm:h-[96px] rounded-xl bg-black/45 border border-white/15 p-2 flex items-center justify-center">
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
                          "linear-gradient(to bottom, rgba(0,0,0,1) 74%, rgba(0,0,0,0.08) 100%)",
                        maskImage:
                          "linear-gradient(to bottom, rgba(0,0,0,1) 74%, rgba(0,0,0,0.08) 100%)",
                      }}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = DESIGNED_AVATAR_PLACEHOLDER;
                      }}
                    />

                    {/* Connected Team & Community Logo Emblems (Zero clipping, docked on portrait bottom fade) */}
                    {showAffiliationEmblems && (
                      <div
                        className="absolute bottom-1.5 left-1 right-1 z-20 flex flex-wrap items-center justify-center gap-1"
                        aria-label="Afiliasi Tim dan Komunitas Terhubung"
                      >
                        {data.team?.name && (
                          <div
                            title={`Tim: ${data.team.name}`}
                            className="inline-flex items-center gap-1 pl-0.5 pr-1.5 py-0.5 rounded-md bg-[#0B0C10]/85 border border-white/20 backdrop-blur-[2px] max-w-[100%]"
                          >
                            {data.team.logoUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={data.team.logoUrl}
                                alt={`Logo ${data.team.name}`}
                                className={`${
                                  isCompact ? "w-4 h-4" : "w-5 h-5"
                                } rounded-[4px] object-cover shrink-0 bg-black/50`}
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = DESIGNED_TEAM_PLACEHOLDER;
                                }}
                              />
                            ) : (
                              <span
                                className={`${
                                  isCompact ? "w-4 h-4 text-[7px]" : "w-5 h-5 text-[8px]"
                                } rounded-[4px] bg-[#D91147]/25 border border-[#D91147]/50 text-[#F7F6F2] font-heading font-extrabold flex items-center justify-center shrink-0`}
                              >
                                {data.team.name.slice(0, 2).toUpperCase()}
                              </span>
                            )}
                            <span
                              className={`font-heading font-bold uppercase tracking-wide text-[#F7F6F2] truncate leading-none ${
                                isCompact ? "text-[8px] max-w-[66px]" : "text-[9px] max-w-[82px]"
                              }`}
                            >
                              {data.team.name}
                            </span>
                          </div>
                        )}

                        {data.communityAffiliation?.name && (
                          <div
                            title={`Komunitas: ${data.communityAffiliation.name}`}
                            className="inline-flex items-center gap-1 pl-0.5 pr-1.5 py-0.5 rounded-md bg-[#0B0C10]/85 border border-[#D8A93A]/45 backdrop-blur-[2px] max-w-[100%]"
                          >
                            {data.communityAffiliation.logoUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={data.communityAffiliation.logoUrl}
                                alt={`Logo ${data.communityAffiliation.name}`}
                                className={`${
                                  isCompact ? "w-4 h-4" : "w-5 h-5"
                                } rounded-[4px] object-cover shrink-0 bg-black/50`}
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = DESIGNED_TEAM_PLACEHOLDER;
                                }}
                              />
                            ) : (
                              <span
                                className={`${
                                  isCompact ? "w-4 h-4 text-[7px]" : "w-5 h-5 text-[8px]"
                                } rounded-[4px] bg-[#D8A93A]/20 border border-[#D8A93A]/55 text-[#F6D776] font-heading font-extrabold flex items-center justify-center shrink-0`}
                              >
                                {data.communityAffiliation.name.slice(0, 2).toUpperCase()}
                              </span>
                            )}
                            <span
                              className={`font-heading font-bold uppercase tracking-wide text-[#F6D776] truncate leading-none ${
                                isCompact ? "text-[8px] max-w-[62px]" : "text-[9px] max-w-[78px]"
                              }`}
                            >
                              {data.communityAffiliation.name}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right High-Contrast OVR + Role + Game + Region Column */}
              <div
                className={`${
                  isCompact ? "w-[62px]" : "w-[70px]"
                } shrink-0 flex flex-col items-center justify-center text-center pl-2 py-2`}
                style={{ borderLeft: `1px solid ${theme.dividerColor}` }}
              >
                <span
                  className={`font-heading font-extrabold leading-[0.86] tabular-nums tracking-tight ${
                    isCompact ? "text-[34px]" : "text-[42px]"
                  }`}
                  style={{ color: theme.ovrInk }}
                >
                  {ovrValue}
                </span>

                {data.rating?.isProvisional && isCompetitive && (
                  <span className="mt-0.5 px-1 py-[1px] rounded-[3px] text-[7.5px] font-mono font-bold uppercase tracking-wider bg-white/10 text-[#F6D776]">
                    PRO
                  </span>
                )}

                <span
                  className={`font-heading font-bold uppercase tracking-wider mt-1.5 leading-none ${
                    isCompact ? "text-[11px]" : "text-[12px]"
                  }`}
                  style={{ color: theme.accentInk }}
                >
                  {roleCode}
                </span>

                <span
                  className={`font-mono font-bold uppercase tracking-wide mt-1 leading-none ${
                    isCompact ? "text-[9.5px]" : "text-[10.5px]"
                  } text-[#F7F6F2]`}
                >
                  {gameCode}
                </span>

                <span
                  className="font-mono font-semibold uppercase tracking-widest mt-1 leading-none text-[9px]"
                  style={{ color: theme.labelInk }}
                >
                  {regionCode}
                </span>
              </div>
            </div>

            {/* ZONE 3: IDENTITY NAMEPLATE BAND */}
            <div
              className={`relative z-20 shrink-0 text-center ${
                isCompact ? "pl-[26px] pr-4 py-2" : "pl-[30px] pr-5 py-2.5"
              }`}
              style={{ borderBottom: `1px solid ${theme.dividerColor}` }}
            >
              <h3
                className={`font-heading font-extrabold uppercase tracking-wider leading-none truncate ${
                  isCompact ? "text-[19px]" : "text-[22px]"
                }`}
                style={{ color: theme.valueInk }}
              >
                {primaryHeading}
              </h3>
              <p
                className="text-[10.5px] font-medium truncate mt-1 leading-tight"
                style={{ color: theme.labelInk }}
              >
                {secondarySubtitle}
              </p>
            </div>

            {/* ZONE 4: BORDERLESS TABULAR TELEMETRY STRIP (3x2 or 2x2) */}
            <div
              className={`relative z-20 shrink-0 ${
                isCompact ? "pl-[26px] pr-3.5 py-2" : "pl-[30px] pr-4 py-2.5"
              }`}
              style={{ borderBottom: `1px solid ${theme.dividerColor}` }}
            >
              <div
                className={`grid ${isSixStat ? "grid-cols-3" : "grid-cols-2"} items-center`}
              >
                {[col1, col2, ...(col3 ? [col3] : [])].map((column, colIdx) => (
                  <div
                    key={colIdx}
                    className={`flex flex-col gap-1 ${
                      colIdx > 0 ? "pl-2" : ""
                    } ${colIdx < (col3 ? 2 : 1) ? "pr-2" : ""}`}
                    style={
                      colIdx > 0
                        ? { borderLeft: `1px solid ${theme.dividerColor}` }
                        : undefined
                    }
                  >
                    {column.map((st) => (
                      <div
                        key={st.code}
                        className="flex items-baseline justify-between gap-1 leading-none"
                      >
                        <span
                          className={`font-heading font-bold uppercase tracking-wide inline-flex items-baseline gap-1 ${
                            isCompact ? "text-[10px]" : "text-[11px]"
                          }`}
                          style={{ color: theme.labelInk }}
                        >
                          <span>{st.code}</span>
                          {"weightLabel" in st && typeof st.weightLabel === "string" && st.weightLabel && (
                            <span className="font-mono text-[7.5px] opacity-75">
                              {st.weightLabel}
                            </span>
                          )}
                        </span>
                        <span
                          className={`font-heading font-extrabold tabular-nums ${
                            isCompact ? "text-[13px]" : "text-[14.5px]"
                          }`}
                          style={{ color: theme.valueInk }}
                        >
                          {st.value}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* ZONE 5: SERIAL BAR & FLIP FOOTER (100% Clear of Bottom-Left Chamfer) */}
            <div
              className={`relative z-20 shrink-0 flex items-center justify-between gap-2 ${
                isCompact ? "pl-6 pr-3.5 py-2" : "pl-7 pr-4 py-2.5"
              }`}
            >
              <span
                className="font-mono text-[8.5px] sm:text-[9px] font-semibold uppercase tracking-wider truncate"
                style={{ color: theme.serialInk }}
              >
                {data.esportId || "ESB-SB-00000"}
              </span>

              {interactive && (
                <button
                  type="button"
                  onClick={handleFlip}
                  aria-label={`Balik kartu ${primaryHeading} untuk melihat QR dan data verifikasi`}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] border text-[9.5px] font-bold transition-colors cursor-pointer shrink-0 ${theme.flipBtnClass}`}
                >
                  <RotateCw className="w-2.5 h-2.5" aria-hidden="true" />
                  <span>Balik</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ==================== BACK FACE (EXACT MATCHING MONOLITH) ==================== */}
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
          {renderChassisSvg("back", true)}

          <div
            className="absolute inset-0 w-full h-full flex flex-col justify-between overflow-hidden"
            style={{ clipPath: MONOLITH_CLIP_POLYGON }}
          >
            {/* BACK ZONE 1: HEADER */}
            <div
              className={`relative z-20 flex items-center justify-between gap-2 shrink-0 ${
                isCompact ? "px-4 pt-3 pb-2" : "px-5 pt-3.5 pb-2.5"
              }`}
              style={{ borderBottom: `1px solid ${theme.dividerColor}` }}
            >
              <div className="flex flex-col leading-none min-w-0">
                <span className="font-heading text-[11px] sm:text-[12px] font-extrabold tracking-wider uppercase text-[#F7F6F2] truncate">
                  ESPORT SUMBAR
                </span>
                <span
                  className="font-mono text-[8.5px] font-bold uppercase tracking-widest mt-0.5 truncate"
                  style={{ color: isVerified ? "#F6D776" : theme.labelInk }}
                >
                  {isVerified ? "+ TERVERIFIKASI RESMI" : `+ KARTU ${entityTag}`}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className="font-heading text-lg font-extrabold tabular-nums leading-none"
                  style={{ color: theme.accentInk }}
                >
                  {ovrValue}
                </span>
                <BagonjongCrest
                  fillTop={theme.bagonjongFill[0]}
                  fillBottom={theme.bagonjongFill[1]}
                  uid={`${uid}-b`}
                  className="w-6 h-4 shrink-0"
                />
              </div>
            </div>

            {/* BACK ZONE 2: STRUCTURED TELEMETRY ROWS */}
            <div
              className={`relative z-20 flex flex-col shrink-0 ${
                isCompact ? "pl-[26px] pr-4 pt-2" : "pl-[30px] pr-5 pt-3"
              }`}
            >
              {[
                { label: "WILAYAH", val: data.region?.name || "Sumatera Barat" },
                { label: "GAME", val: data.game || "Multi-Game" },
                { label: "AFILIASI", val: backAffiliation },
                { label: "REKOR", val: backRecordText },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-baseline justify-between gap-2 py-1.5"
                  style={{ borderBottom: `1px solid ${theme.dividerColor}` }}
                >
                  <span
                    className="font-mono text-[8.5px] sm:text-[9px] font-bold uppercase tracking-wider shrink-0"
                    style={{ color: theme.labelInk }}
                  >
                    {row.label}
                  </span>
                  <span
                    className="font-heading text-[12px] sm:text-[13px] font-bold uppercase tracking-wide truncate text-right inline-flex items-center justify-end gap-1.5 min-w-0"
                    style={{ color: theme.valueInk }}
                  >
                    {row.label === "AFILIASI" && showAffiliationEmblems ? (
                      <>
                        {data.team?.logoUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={data.team.logoUrl}
                            alt={data.team.name}
                            className="w-3.5 h-3.5 rounded-[3px] object-cover shrink-0 border border-white/20"
                          />
                        )}
                        {data.communityAffiliation?.logoUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={data.communityAffiliation.logoUrl}
                            alt={data.communityAffiliation.name}
                            className="w-3.5 h-3.5 rounded-[3px] object-cover shrink-0 border border-[#D8A93A]/45"
                          />
                        )}
                        <span className="truncate">{row.val}</span>
                      </>
                    ) : (
                      row.val
                    )}
                  </span>
                </div>
              ))}
            </div>

            {/* BACK ZONE 3: UNCLIPPED PURE-WHITE QUIET-ZONE QR CODE */}
            <div
              className={`relative z-20 flex-1 flex flex-col items-center justify-center gap-1.5 ${
                isCompact ? "pl-[26px] pr-4 py-2" : "pl-[30px] pr-5 py-3"
              }`}
            >
              <div className="p-2 rounded-lg bg-white shadow-md">
                <QRCodeSVG
                  value={publicUrl}
                  size={isCompact ? 76 : 92}
                  level="M"
                  bgColor="#FFFFFF"
                  fgColor="#0B0C10"
                />
              </div>
              <span
                className="font-mono text-[8px] uppercase tracking-widest text-center"
                style={{ color: theme.labelInk }}
              >
                Pindai untuk verifikasi profil
              </span>
            </div>

            {/* BACK ZONE 4: REGISTRY SERIAL & RETURN BUTTON */}
            <div
              className={`relative z-20 shrink-0 flex items-center justify-between gap-2 ${
                isCompact ? "pl-6 pr-3.5 py-2" : "pl-7 pr-4 py-2.5"
              }`}
              style={{ borderTop: `1px solid ${theme.dividerColor}` }}
            >
              <span
                className="font-mono text-[8.5px] font-bold uppercase tracking-wider truncate"
                style={{ color: theme.serialInk }}
              >
                ESPORT SUMBAR REGISTRY
              </span>

              {interactive && (
                <button
                  type="button"
                  onClick={handleFlip}
                  aria-label={`Kembali ke sisi depan kartu ${primaryHeading}`}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] border text-[9.5px] font-bold transition-colors cursor-pointer shrink-0 ${theme.flipBtnClass}`}
                >
                  <RotateCw className="w-2.5 h-2.5" aria-hidden="true" />
                  <span>Depan</span>
                </button>
              )}
            </div>
          </div>
        </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
