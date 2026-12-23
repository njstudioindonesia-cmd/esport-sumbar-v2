"use client";

import React, { useId, useState } from "react";
import { Sparkles } from "lucide-react";
import { getSpecialCardMeta, type SpecialCardType } from "@esport-sumbar/domain";

interface SpecialCardVisualSpec {
  name: string;
  kastaRank: number;
  outerPath: string;
  innerPath: string;
  clipPolygon: string;
  rimStops: [string, string, string, string];
  innerHairline: string;
  bodyStops: [string, string];
  accentInk: string;
  labelInk: string;
  badgeBorder: string;
  badgeText: string;
  badgeBg: string;
  dividerColor: string;
  holoBeamGradient: string;
  holoSpectrumGradient: string;
  ribbonBg: string;
  ribbonBorder: string;
  ribbonText: string;
  dropShadow: string;
  surfaceMode: "black_prism" | "legends_aurora" | "pro_aero" | "official_seal" | "gold_bullion";
}

const PREVIEW_SPECS: Record<SpecialCardType, SpecialCardVisualSpec> = {
  black_card: {
    name: "BLACK CARD",
    kastaRank: 1,
    outerPath:
      "M 15 9 L 106 9 L 119 3 L 181 3 L 194 9 L 285 9 L 296 20 L 296 196 L 292 204 L 292 216 L 296 224 L 296 400 L 285 416 L 15 416 L 4 400 L 4 224 L 8 216 L 8 204 L 4 196 L 4 20 Z",
    innerPath:
      "M 16 14 L 107 14 L 120 8 L 180 8 L 193 14 L 284 14 L 290 20 L 290 195 L 286.5 203 L 286.5 217 L 290 225 L 290 399 L 283 411 L 17 411 L 10 399 L 10 225 L 13.5 217 L 13.5 203 L 10 195 L 10 20 Z",
    clipPolygon:
      "polygon(5% 2.1%, 35.3% 2.1%, 39.7% 0.7%, 60.3% 0.7%, 64.7% 2.1%, 95% 2.1%, 98.7% 4.8%, 98.7% 46.7%, 97.3% 48.6%, 97.3% 51.4%, 98.7% 53.3%, 98.7% 95.2%, 95% 99%, 5% 99%, 1.3% 95.2%, 1.3% 53.3%, 2.7% 51.4%, 2.7% 48.6%, 1.3% 46.7%, 1.3% 4.8%)",
    rimStops: ["#FFF1B8", "#3F3F46", "#E11D48", "#F4D37E"],
    innerHairline: "rgba(244, 211, 126, 0.75)",
    bodyStops: ["#0A0A0E", "#030305"],
    accentInk: "#F4D37E",
    labelInk: "#D4B878",
    badgeBorder: "rgba(244, 211, 126, 0.85)",
    badgeText: "#FEF08A",
    badgeBg: "linear-gradient(135deg, rgba(225,29,72,0.35), rgba(10,10,14,0.92))",
    dividerColor: "rgba(244, 211, 126, 0.34)",
    holoBeamGradient:
      "linear-gradient(115deg, transparent 15%, rgba(225,29,72,0.38) 32%, rgba(244,211,126,0.52) 48%, rgba(56,189,248,0.44) 62%, rgba(168,85,247,0.38) 76%, transparent 90%)",
    holoSpectrumGradient:
      "repeating-linear-gradient(128deg, rgba(244,211,126,0.18) 0px, rgba(225,29,72,0.16) 24px, rgba(56,189,248,0.16) 48px, rgba(168,85,247,0.16) 72px, rgba(244,211,126,0.18) 96px)",
    ribbonBg: "rgba(244, 211, 126, 0.16)",
    ribbonBorder: "rgba(244, 211, 126, 0.55)",
    ribbonText: "#FEF08A",
    dropShadow: "drop-shadow(0 18px 34px rgba(244, 211, 126, 0.24))",
    surfaceMode: "black_prism",
  },
  legends: {
    name: "LEGENDS",
    kastaRank: 2,
    outerPath:
      "M 12 3 L 36 10 L 118 10 L 150 3 L 182 10 L 264 10 L 288 3 L 296 17 L 296 404 L 284 416 L 16 416 L 4 404 L 4 17 Z",
    innerPath:
      "M 15 9 L 36 14 L 119 14 L 150 8 L 181 14 L 264 14 L 285 9 L 290 19 L 290 403 L 283 410 L 17 410 L 10 403 L 10 19 Z",
    clipPolygon:
      "polygon(4% 0.7%, 12% 2.4%, 39.3% 2.4%, 50% 0.7%, 60.7% 2.4%, 88% 2.4%, 96% 0.7%, 98.7% 4%, 98.7% 96.2%, 94.7% 99%, 5.3% 99%, 1.3% 96.2%, 1.3% 4%)",
    rimStops: ["#F5D06B", "#C084FC", "#7E22CE", "#FDE68A"],
    innerHairline: "rgba(192, 132, 252, 0.65)",
    bodyStops: ["#180D2C", "#080512"],
    accentInk: "#E9D5FF",
    labelInk: "#D8B4FE",
    badgeBorder: "rgba(192, 132, 252, 0.8)",
    badgeText: "#F5D0FE",
    badgeBg: "linear-gradient(135deg, rgba(168,85,247,0.36), rgba(245,208,107,0.22))",
    dividerColor: "rgba(192, 132, 252, 0.34)",
    holoBeamGradient:
      "linear-gradient(122deg, transparent 15%, rgba(192,132,252,0.48) 35%, rgba(253,230,138,0.52) 52%, rgba(244,114,182,0.42) 68%, transparent 88%)",
    holoSpectrumGradient:
      "repeating-linear-gradient(135deg, rgba(192,132,252,0.18) 0px, rgba(245,208,107,0.16) 28px, rgba(236,72,153,0.16) 56px, rgba(192,132,252,0.18) 84px)",
    ribbonBg: "rgba(168, 85, 247, 0.24)",
    ribbonBorder: "rgba(216, 180, 254, 0.58)",
    ribbonText: "#F5D0FE",
    dropShadow: "drop-shadow(0 18px 34px rgba(168, 85, 247, 0.32))",
    surfaceMode: "legends_aurora",
  },
  pro: {
    name: "PRO",
    kastaRank: 3,
    outerPath:
      "M 20 4 L 284 4 L 296 16 L 296 398 L 280 416 L 16 416 L 4 404 L 4 22 Z",
    innerPath:
      "M 20 10 L 282 10 L 290 18 L 290 399 L 280 410 L 18 410 L 10 402 L 10 21 Z",
    clipPolygon:
      "polygon(6.7% 1%, 94.7% 1%, 98.7% 3.8%, 98.7% 94.8%, 93.3% 99%, 5.3% 99%, 1.3% 96.2%, 1.3% 5.2%)",
    rimStops: ["#38BDF8", "#FF2A6D", "#0EA5E9", "#FF4D79"],
    innerHairline: "rgba(56, 189, 248, 0.65)",
    bodyStops: ["#0B172B", "#050914"],
    accentInk: "#38BDF8",
    labelInk: "#93C5FD",
    badgeBorder: "rgba(255, 42, 109, 0.8)",
    badgeText: "#BAE6FD",
    badgeBg: "linear-gradient(135deg, rgba(255,42,109,0.34), rgba(14,165,233,0.28))",
    dividerColor: "rgba(56, 189, 248, 0.3)",
    holoBeamGradient:
      "linear-gradient(112deg, transparent 16%, rgba(56,189,248,0.48) 38%, rgba(255,42,109,0.46) 54%, rgba(250,204,21,0.32) 68%, transparent 86%)",
    holoSpectrumGradient:
      "repeating-linear-gradient(118deg, rgba(56,189,248,0.18) 0px, rgba(255,42,109,0.15) 22px, rgba(99,102,241,0.14) 44px, rgba(56,189,248,0.18) 66px)",
    ribbonBg: "rgba(14, 165, 233, 0.2)",
    ribbonBorder: "rgba(56, 189, 248, 0.58)",
    ribbonText: "#BAE6FD",
    dropShadow: "drop-shadow(0 18px 34px rgba(14, 165, 233, 0.28))",
    surfaceMode: "pro_aero",
  },
  official: {
    name: "OFFICIAL",
    kastaRank: 4,
    outerPath:
      "M 16 8 L 90 8 L 100 3 L 200 3 L 210 8 L 284 8 L 296 20 L 296 404 L 284 416 L 16 416 L 4 404 L 4 20 Z",
    innerPath:
      "M 17 13 L 92 13 L 102 8 L 198 8 L 208 13 L 283 13 L 290 20 L 290 403 L 283 410 L 17 410 L 10 403 L 10 20 Z",
    clipPolygon:
      "polygon(5.3% 1.9%, 30% 1.9%, 33.3% 0.7%, 66.7% 0.7%, 70% 1.9%, 94.7% 1.9%, 98.7% 4.8%, 98.7% 96.2%, 94.7% 99%, 5.3% 99%, 1.3% 96.2%, 1.3% 4.8%)",
    rimStops: ["#6EE7B7", "#E5B94E", "#0F766E", "#A7F3D0"],
    innerHairline: "rgba(110, 231, 183, 0.58)",
    bodyStops: ["#0B1A1B", "#050D0E"],
    accentInk: "#6EE7B7",
    labelInk: "#99F6E4",
    badgeBorder: "rgba(110, 231, 183, 0.72)",
    badgeText: "#A7F3D0",
    badgeBg: "linear-gradient(135deg, rgba(16,185,129,0.3), rgba(216,169,58,0.22))",
    dividerColor: "rgba(110, 231, 183, 0.28)",
    holoBeamGradient:
      "linear-gradient(125deg, transparent 18%, rgba(52,211,153,0.42) 38%, rgba(229,185,78,0.42) 54%, rgba(45,212,191,0.36) 70%, transparent 88%)",
    holoSpectrumGradient:
      "repeating-linear-gradient(142deg, rgba(52,211,153,0.16) 0px, rgba(229,185,78,0.14) 26px, rgba(56,189,248,0.13) 52px, rgba(52,211,153,0.16) 78px)",
    ribbonBg: "rgba(16, 185, 129, 0.2)",
    ribbonBorder: "rgba(110, 231, 183, 0.55)",
    ribbonText: "#A7F3D0",
    dropShadow: "drop-shadow(0 18px 34px rgba(16, 185, 129, 0.24))",
    surfaceMode: "official_seal",
  },
  gold_esb: {
    name: "GOLD ESB",
    kastaRank: 5,
    outerPath:
      "M 17 4 L 283 4 L 283 11 L 296 11 L 296 409 L 283 409 L 283 416 L 17 416 L 17 409 L 4 409 L 4 11 L 17 11 Z",
    innerPath:
      "M 20 9 L 280 9 L 280 15 L 290 15 L 290 405 L 280 405 L 280 411 L 20 411 L 20 405 L 10 405 L 10 15 L 20 15 Z",
    clipPolygon:
      "polygon(5.7% 1%, 94.3% 1%, 94.3% 2.6%, 98.7% 2.6%, 98.7% 97.4%, 94.3% 97.4%, 94.3% 99%, 5.7% 99%, 5.7% 97.4%, 1.3% 97.4%, 1.3% 2.6%, 5.7% 2.6%)",
    rimStops: ["#FFF7C2", "#F5C542", "#9A6708", "#FDE68A"],
    innerHairline: "rgba(253, 230, 138, 0.72)",
    bodyStops: ["#241907", "#0F0A02"],
    accentInk: "#FDE68A",
    labelInk: "#E8C97A",
    badgeBorder: "rgba(253, 230, 138, 0.85)",
    badgeText: "#FEF3C7",
    badgeBg: "linear-gradient(135deg, rgba(245,197,66,0.35), rgba(154,103,8,0.35))",
    dividerColor: "rgba(253, 230, 138, 0.36)",
    holoBeamGradient:
      "linear-gradient(118deg, transparent 14%, rgba(255,247,194,0.48) 36%, rgba(245,197,66,0.52) 50%, rgba(251,146,60,0.36) 66%, transparent 86%)",
    holoSpectrumGradient:
      "repeating-linear-gradient(130deg, rgba(255,247,194,0.18) 0px, rgba(245,197,66,0.16) 24px, rgba(251,191,36,0.14) 48px, rgba(255,247,194,0.18) 72px)",
    ribbonBg: "rgba(245, 197, 66, 0.22)",
    ribbonBorder: "rgba(253, 230, 138, 0.65)",
    ribbonText: "#FEF3C7",
    dropShadow: "drop-shadow(0 18px 34px rgba(245, 197, 66, 0.28))",
    surfaceMode: "gold_bullion",
  },
};

export interface SpecialHoloCardPreviewProps {
  cardType: SpecialCardType;
  entityType?: string;
  displayName: string;
  ign?: string | null;
  ovr: number;
  roleName?: string | null;
  gameShort?: string;
  regionCode?: string;
  esportId?: string;
  avatarUrl?: string | null;
  isVerified?: boolean;
  verified?: boolean;
  customLabel?: string | null;
  size?: "mini" | "studio";
}

function GoldVerifiedSealIcon({
  uid,
  className = "w-3.5 h-3.5",
  title = "Terverifikasi Resmi ESPORT SUMBAR",
}: {
  uid: string;
  className?: string;
  title?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} role="img" aria-label={title}>
      <defs>
        <linearGradient id={`p-gv-seal-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF2B2" />
          <stop offset="40%" stopColor="#F6D776" />
          <stop offset="80%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#A67C1A" />
        </linearGradient>
      </defs>
      <path
        d="M8.59 3.78 Q12 -1 15.41 3.78 Q21.19 2.81 20.22 8.59 Q25 12 20.22 15.41 Q21.19 21.19 15.41 20.22 Q12 25 8.59 20.22 Q2.81 21.19 3.78 15.41 Q-1 12 3.78 8.59 Q2.81 2.81 8.59 3.78 Z"
        fill={`url(#p-gv-seal-${uid})`}
        stroke="#FFF7CC"
        strokeWidth="0.65"
      />
      <path
        d="M7.9 12.35 L10.75 15.2 L16.25 9.15"
        fill="none"
        stroke="#0B0C10"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function resolveEntityRoleTag(role: string | null | undefined, entityType: string): string {
  if (entityType === "team") return "SQUAD";
  if (entityType === "coach") return "COACH";
  if (entityType === "organizer") return "EO";
  if (entityType === "community") return "COMM";
  if (entityType === "venue") return "ARENA";
  if (entityType === "campus") return "KAMPUS";
  if (entityType === "school") return "EKSKUL";
  if (!role) return "FLEX";

  const up = role.trim().toUpperCase();
  if (up.includes("ROAM")) return "ROAM";
  if (up.includes("JUNGL")) return "JGL";
  if (up.includes("MID")) return "MID";
  if (up.includes("GOLD") || up.includes("MARKSMAN") || up.includes("ADC")) return "GOLD";
  if (up.includes("EXP") || up.includes("OFFLAN") || up.includes("TOP")) return "EXP";
  if (up.includes("IGL") || up.includes("CAPTAIN") || up.includes("KAPTEN")) return "IGL";
  if (up.includes("RUSHER") || up.includes("ENTRY") || up.includes("DUELIST") || up.includes("FRAG")) {
    return "FRAG";
  }
  if (up.includes("SNIPER") || up.includes("AWP")) return "SNIP";
  if (up.includes("SUPPORT") || up.includes("SENTINEL")) return "SUPP";
  if (up.includes("ANALYST") || up.includes("ANALIS")) return "ANLS";
  return up.replace(/[^A-Z0-9]/g, "").slice(0, 5) || "FLEX";
}

export function SpecialHoloCardPreview({
  cardType,
  entityType = "player",
  displayName,
  ign,
  ovr,
  roleName,
  gameShort = "MLBB",
  regionCode = "PDG",
  esportId = "ESB-PDG-PL-00001",
  avatarUrl,
  isVerified = false,
  verified = false,
  customLabel,
  size = "studio",
}: SpecialHoloCardPreviewProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  const showVerified = Boolean(isVerified || verified);

  const spec = PREVIEW_SPECS[cardType];
  const meta = getSpecialCardMeta(cardType);
  const heading = (ign || displayName || "PLAYER").toUpperCase();
  const ribbonText = (customLabel?.trim() || meta?.defaultSubLabel || spec.name).toUpperCase();
  const isMini = size === "mini";
  const isPortraitEntity = entityType === "player" || entityType === "coach";
  const roleTag = resolveEntityRoleTag(roleName, entityType);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 16,
      ry: (px - 0.5) * 16,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
      active: true,
    });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false })}
      className={`relative select-none aspect-[5/7] transition-transform duration-200 ease-out ${
        isMini ? "w-[172px]" : "w-[264px] sm:w-[280px]"
      }`}
      style={{
        perspective: 1000,
        filter: spec.dropShadow,
      }}
    >
      {/* Top Crown Ornament for #1 Black Card & #2 Legends */}
      {cardType === "black_card" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-[10px] left-1/2 -translate-x-1/2 z-30"
        >
          <svg viewBox="0 0 80 20" className={isMini ? "w-11 h-3" : "w-16 h-4"}>
            <path
              d="M8 18 L20 7 L31 13 L40 2 L49 13 L60 7 L72 18 Z"
              fill="#0A0A0E"
              stroke="#F4D37E"
              strokeWidth="1.6"
            />
            <polygon points="40,5 43.5,10 40,14 36.5,10" fill="#E11D48" />
          </svg>
        </div>
      )}
      {cardType === "legends" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-[8px] left-1/2 -translate-x-1/2 z-30"
        >
          <svg viewBox="0 0 74 18" className={isMini ? "w-10 h-3" : "w-14 h-4"}>
            <path
              d="M4 17 L16 4 L29 12 L37 2 L45 12 L58 4 L70 17 Z"
              fill="#C084FC"
              stroke="#FDE68A"
              strokeWidth="1.3"
            />
          </svg>
        </div>
      )}

      <div
        className="w-full h-full relative transition-transform duration-150 ease-out"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transformStyle: "preserve-3d",
        }}
      >
        <svg
          viewBox="0 0 300 420"
          className="absolute inset-0 w-full h-full pointer-events-none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`p-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={spec.rimStops[0]} />
              <stop offset="34%" stopColor={spec.rimStops[1]} />
              <stop offset="68%" stopColor={spec.rimStops[2]} />
              <stop offset="100%" stopColor={spec.rimStops[3]} />
            </linearGradient>
            <linearGradient id={`p-body-${uid}`} x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor={spec.bodyStops[0]} />
              <stop offset="100%" stopColor={spec.bodyStops[1]} />
            </linearGradient>
            <pattern
              id={`p-carbon-${uid}`}
              width="10"
              height="10"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="5" height="5" fill="#FFFFFF" fillOpacity="0.06" />
              <rect x="5" y="5" width="5" height="5" fill="#FFFFFF" fillOpacity="0.06" />
            </pattern>
            <pattern id={`p-songket-${uid}`} width="22" height="22" patternUnits="userSpaceOnUse">
              <path
                d="M11 2 L20 11 L11 20 L2 11 Z M11 6 L16 11 L11 16 L6 11 Z"
                fill="none"
                stroke="#F6D776"
                strokeWidth="0.75"
                strokeOpacity="0.3"
              />
            </pattern>
            <pattern
              id={`p-aero-${uid}`}
              width="28"
              height="28"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(-32)"
            >
              <line x1="0" y1="6" x2="28" y2="6" stroke="#38BDF8" strokeWidth="0.8" strokeOpacity="0.22" />
              <line x1="0" y1="18" x2="28" y2="18" stroke="#FF2A6D" strokeWidth="0.6" strokeOpacity="0.18" />
            </pattern>
            <pattern
              id={`p-guilloche-${uid}`}
              width="40"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M0 10 Q10 2 20 10 T40 10"
                fill="none"
                stroke="#6EE7B7"
                strokeWidth="0.75"
                strokeOpacity="0.22"
              />
              <path
                d="M0 15 Q10 7 20 15 T40 15"
                fill="none"
                stroke="#E5B94E"
                strokeWidth="0.55"
                strokeOpacity="0.16"
              />
            </pattern>
            <clipPath id={`p-clip-${uid}`}>
              <path d={spec.innerPath} />
            </clipPath>
          </defs>

          <path d={spec.outerPath} fill={`url(#p-rim-${uid})`} />
          <g clipPath={`url(#p-clip-${uid})`}>
            <rect x="0" y="0" width="300" height="420" fill={`url(#p-body-${uid})`} />
            {spec.surfaceMode === "black_prism" && (
              <>
                <rect x="0" y="0" width="300" height="420" fill={`url(#p-carbon-${uid})`} />
                <path
                  d="M150 10 L290 120 M150 10 L10 120 M150 410 L290 300 M150 410 L10 300"
                  stroke="#F4D37E"
                  strokeOpacity="0.16"
                  strokeWidth="1"
                />
              </>
            )}
            {spec.surfaceMode === "legends_aurora" && (
              <>
                <radialGradient id={`p-aurora-${uid}`} cx="50%" cy="22%" r="65%">
                  <stop offset="0%" stopColor="#C084FC" stopOpacity="0.28" />
                  <stop offset="50%" stopColor="#F5D06B" stopOpacity="0.10" />
                  <stop offset="100%" stopColor="#080512" stopOpacity="0" />
                </radialGradient>
                <rect x="0" y="0" width="300" height="420" fill={`url(#p-aurora-${uid})`} />
                <rect x="0" y="0" width="300" height="420" fill={`url(#p-songket-${uid})`} opacity="0.45" />
              </>
            )}
            {spec.surfaceMode === "gold_bullion" && (
              <>
                <rect x="0" y="0" width="300" height="420" fill={`url(#p-songket-${uid})`} opacity="0.72" />
                <radialGradient id={`p-bullion-${uid}`} cx="50%" cy="28%" r="60%">
                  <stop offset="0%" stopColor="#FFF7C2" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#0F0A02" stopOpacity="0" />
                </radialGradient>
                <rect x="0" y="0" width="300" height="420" fill={`url(#p-bullion-${uid})`} />
              </>
            )}
            {spec.surfaceMode === "pro_aero" && (
              <>
                <rect x="0" y="0" width="300" height="420" fill={`url(#p-aero-${uid})`} />
                <rect x="11" y="44" width="2.5" height="330" fill="#FF2A6D" opacity="0.85" />
                <rect x="286.5" y="44" width="2.5" height="330" fill="#38BDF8" opacity="0.85" />
              </>
            )}
            {spec.surfaceMode === "official_seal" ? (
              <>
                <rect x="0" y="0" width="300" height="420" fill={`url(#p-guilloche-${uid})`} />
                <rect x="11" y="22" width="2" height="376" fill="#0B0C10" />
                <rect x="13" y="22" width="2" height="376" fill="#D91147" />
                <rect x="15" y="22" width="2" height="376" fill="#E5B94E" />
              </>
            ) : (
              <>
                <rect x="15" y="60" width="2.2" height="298" fill="#0B0C10" />
                <rect x="17.2" y="60" width="2.4" height="298" fill="#D91147" />
                <rect x="19.6" y="60" width="2.2" height="298" fill="#D8A93A" />
              </>
            )}
          </g>
          <path d={spec.innerPath} fill="none" stroke={spec.innerHairline} strokeWidth="1.45" />
        </svg>

        {/* Inner Clipped Content + GPU Hologram Layers */}
        <div
          className="absolute inset-0 w-full h-full flex flex-col justify-between overflow-hidden"
          style={{ clipPath: spec.clipPolygon }}
        >
          {/* Holographic Spectral Micro-Texture (Below z-20 content to prevent verified seal washout) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none z-[15]"
            style={{
              backgroundImage: spec.holoSpectrumGradient,
              mixBlendMode: "color-dodge",
              opacity: tilt.active ? 0.72 : 0.45,
            }}
          />
          {/* GPU Ambient Hologram Beam */}
          <div
            aria-hidden="true"
            className="absolute -inset-1/2 pointer-events-none z-[15] esb-holo-beam"
            style={{
              backgroundImage: spec.holoBeamGradient,
              mixBlendMode: "screen",
              opacity: 0.82,
            }}
          />
          {/* Interactive Pointer Glare */}
          {tilt.active && (
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none z-[25]"
              style={{
                background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.28) 0%, transparent 65%)`,
                mixBlendMode: "overlay",
                opacity: 0.45,
              }}
            />
          )}

          {/* Safe-Frame Interior Content Stack (1-to-1 Parity with EsportCard.tsx) */}
          <div className="relative z-20 flex-1 flex flex-col justify-between min-h-0 h-full mx-[3.6%]">
          {/* Top Bar */}
          <div
            className={`relative z-20 flex items-center justify-between gap-1 shrink-0 px-[4.8%] pt-[8.2%] ${
              isMini ? "pb-1" : "pb-2"
            }`}
            style={{ borderBottom: `1px solid ${spec.dividerColor}` }}
          >
            <span
              className={`font-heading font-extrabold uppercase tracking-wider text-white truncate ${
                isMini ? "text-[7.5px]" : "text-[11px]"
              }`}
            >
              ESPORT SUMBAR
            </span>
            <span
              className={`inline-flex items-center gap-0.5 rounded-[4px] font-mono font-extrabold uppercase leading-none shrink-0 ${
                isMini ? "px-1 py-[2px] text-[6px]" : "px-1.5 py-[2.5px] text-[8.5px]"
              }`}
              style={{
                border: `1px solid ${spec.badgeBorder}`,
                color: spec.badgeText,
                background: spec.badgeBg,
              }}
            >
              <Sparkles className={isMini ? "w-2 h-2" : "w-2.5 h-2.5"} aria-hidden="true" />
              <span>{spec.name}</span>
            </span>
          </div>

          {/* Portrait + OVR Rail (Locked 41% Safe-Frame Stage Matching EsportCard 1-to-1) */}
          <div
            className="relative z-20 h-[41%] shrink-0 flex items-stretch min-h-0 overflow-hidden pl-[7%] pr-[4.5%]"
            style={{ borderBottom: `1px solid ${spec.dividerColor}` }}
          >
            <div className="flex-1 min-w-0 h-full py-1.5 pr-1.5 flex">
              <div className="relative flex-1 min-w-0 h-full overflow-hidden rounded-[6px] bg-black/25 flex items-center justify-center">
                {avatarUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={avatarUrl}
                    alt={heading}
                    className={`absolute inset-0 w-full h-full object-cover ${
                      isPortraitEntity ? "object-top" : "object-center"
                    }`}
                    style={{
                      WebkitMaskImage: "linear-gradient(to bottom, #000 74%, rgba(0,0,0,0.08) 100%)",
                      maskImage: "linear-gradient(to bottom, #000 74%, rgba(0,0,0,0.08) 100%)",
                    }}
                  />
                ) : (
                  <div
                    className={`rounded-full border flex items-center justify-center font-heading font-black text-white/80 ${
                      isMini ? "w-11 h-11 text-base" : "w-20 h-20 text-3xl"
                    }`}
                    style={{
                      borderColor: spec.badgeBorder,
                      background: spec.badgeBg,
                    }}
                  >
                    {heading.slice(0, 2)}
                  </div>
                )}

                {/* Official 24K Gold Verified Seal Pill (Portrait Stage Top-Right) */}
                {showVerified && (
                  <div
                    className={`absolute z-30 inline-flex items-center rounded-full bg-[#0B0C10]/92 backdrop-blur-sm border border-[#F6D776]/95 shadow-[0_2px_10px_rgba(0,0,0,0.65),0_0_8px_rgba(246,215,118,0.35)] ${
                      isMini ? "top-1 right-1 px-1 py-[1.5px] gap-0.5" : "top-1.5 right-1.5 px-1.5 py-[2.5px] gap-1"
                    }`}
                    title="Profil Terverifikasi Resmi ESPORT SUMBAR"
                  >
                    <GoldVerifiedSealIcon
                      uid={`${uid}-pill`}
                      className={isMini ? "w-2.5 h-2.5 shrink-0" : "w-3.5 h-3.5 shrink-0"}
                    />
                    <span
                      className={`font-mono font-extrabold uppercase tracking-wider text-[#F6D776] leading-none ${
                        isMini ? "text-[5.5px]" : "text-[8px]"
                      }`}
                    >
                      VERIFIED
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div
              className={`shrink-0 flex flex-col items-center justify-center text-center pl-1.5 ${
                isMini ? "w-10" : "w-16"
              }`}
              style={{ borderLeft: `1px solid ${spec.dividerColor}` }}
            >
              <span
                className={`font-heading font-extrabold tabular-nums leading-none text-white ${
                  isMini ? "text-xl" : "text-4xl"
                }`}
              >
                {ovr}
              </span>
              <span
                className={`font-heading font-bold uppercase mt-1 leading-none ${
                  isMini ? "text-[7px]" : "text-[11px]"
                }`}
                style={{ color: spec.accentInk }}
              >
                {roleTag}
              </span>
              <span
                className={`font-mono font-bold uppercase mt-0.5 text-white/90 ${
                  isMini ? "text-[6.5px]" : "text-[10px]"
                }`}
              >
                {gameShort}
              </span>
              <span
                className={`font-mono uppercase mt-0.5 ${isMini ? "text-[6px]" : "text-[8.5px]"}`}
                style={{ color: spec.labelInk }}
              >
                {regionCode}
              </span>
            </div>
          </div>

          {/* Nameplate + Prestige Label Ribbon */}
          <div
            className={`relative z-20 flex-1 min-h-0 flex flex-col items-center justify-center text-center overflow-hidden pl-[7%] pr-[5%] ${
              isMini ? "py-1" : "py-2"
            }`}
            style={{ borderBottom: `1px solid ${spec.dividerColor}` }}
          >
            <div className="inline-flex items-center justify-center gap-1 max-w-full min-w-0">
              <div
                className={`font-heading font-extrabold uppercase tracking-wider text-white truncate leading-none min-w-0 ${
                  isMini ? "text-xs" : "text-xl"
                }`}
              >
                {heading}
              </div>
              {showVerified && (
                <GoldVerifiedSealIcon
                  uid={`${uid}-name`}
                  className={isMini ? "w-[11px] h-[11px] shrink-0" : "w-[15px] h-[15px] shrink-0"}
                />
              )}
            </div>
            <div className="mt-1 flex items-center justify-center max-w-full">
              <span
                className={`inline-block rounded-full font-mono font-extrabold uppercase tracking-wider max-w-full truncate ${
                  isMini ? "px-1.5 py-[1px] text-[6px]" : "px-2 py-[2px] text-[8px]"
                }`}
                style={{
                  backgroundColor: spec.ribbonBg,
                  border: `1px solid ${spec.ribbonBorder}`,
                  color: spec.ribbonText,
                }}
              >
                {ribbonText}
              </span>
            </div>
          </div>

          {/* Footer Serial */}
          <div
            className={`relative z-10 flex items-center justify-between gap-1 shrink-0 pl-[7%] pr-[4.8%] pb-[8.2%] ${
              isMini ? "pt-1" : "pt-2"
            }`}
          >
            <span
              className={`font-mono font-semibold uppercase truncate ${
                isMini ? "text-[6px]" : "text-[8.5px]"
              }`}
              style={{ color: spec.labelInk }}
            >
              {esportId}
            </span>
            <span
              className={`font-mono font-extrabold uppercase shrink-0 ${
                isMini ? "text-[6px]" : "text-[8.5px]"
              }`}
              style={{ color: spec.accentInk }}
            >
              KASTA #{spec.kastaRank}
            </span>
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}
