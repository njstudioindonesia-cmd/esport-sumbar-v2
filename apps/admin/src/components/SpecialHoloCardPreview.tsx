"use client";

import React, { useId, useState } from "react";
import { ShieldCheck, Sparkles } from "lucide-react";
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
      "M 20 10 L 106 10 L 120 3 L 180 3 L 194 10 L 280 10 L 296 26 L 296 194 L 291 203 L 291 217 L 296 226 L 296 394 L 280 416 L 20 416 L 4 394 L 4 226 L 9 217 L 9 203 L 4 194 L 4 26 Z",
    innerPath:
      "M 23 15 L 108 15 L 122 8 L 178 8 L 192 15 L 277 15 L 290 28 L 290 192 L 285 201 L 285 219 L 290 228 L 290 392 L 277 410 L 23 410 L 10 392 L 10 228 L 15 219 L 15 201 L 10 192 L 10 28 Z",
    clipPolygon:
      "polygon(6.7% 2.4%, 35.3% 2.4%, 40% 0.7%, 60% 0.7%, 64.7% 2.4%, 93.3% 2.4%, 98.7% 6.2%, 98.7% 93.8%, 93.3% 99%, 6.7% 99%, 1.3% 93.8%, 1.3% 6.2%)",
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
      "M 12 3 L 38 12 L 114 12 L 150 4 L 186 12 L 262 12 L 288 3 L 296 24 L 296 394 L 278 416 L 22 416 L 4 394 L 4 24 Z",
    innerPath:
      "M 16 10 L 38 17 L 115 17 L 150 10 L 185 17 L 262 17 L 284 10 L 290 26 L 290 391 L 275 410 L 25 410 L 10 391 L 10 26 Z",
    clipPolygon:
      "polygon(4% 0.7%, 12.7% 2.9%, 38% 2.9%, 50% 1%, 62% 2.9%, 87.3% 2.9%, 96% 0.7%, 98.7% 5.7%, 98.7% 93.8%, 92.7% 99%, 7.3% 99%, 1.3% 93.8%, 1.3% 5.7%)",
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
      "M 26 4 L 284 4 L 296 18 L 296 382 L 272 416 L 16 416 L 4 402 L 4 32 Z",
    innerPath:
      "M 28 10 L 281 10 L 290 20 L 290 379 L 269 410 L 19 410 L 10 399 L 10 34 Z",
    clipPolygon:
      "polygon(8.7% 1%, 94.7% 1%, 98.7% 4.3%, 98.7% 91%, 90.7% 99%, 5.3% 99%, 1.3% 95.7%, 1.3% 7.6%)",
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
      "M 18 8 L 88 8 L 98 3 L 202 3 L 212 8 L 282 8 L 296 20 L 296 400 L 282 416 L 18 416 L 4 400 L 4 20 Z",
    innerPath:
      "M 20 13 L 90 13 L 100 8 L 200 8 L 210 13 L 280 13 L 290 22 L 290 398 L 280 410 L 20 410 L 10 398 L 10 22 Z",
    clipPolygon:
      "polygon(6% 1.9%, 29.3% 1.9%, 32.7% 0.7%, 67.3% 0.7%, 70.7% 1.9%, 94% 1.9%, 98.7% 4.8%, 98.7% 95.2%, 94% 99%, 6% 99%, 1.3% 95.2%, 1.3% 4.8%)",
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
      "M 22 4 L 278 4 L 278 13 L 296 13 L 296 407 L 278 407 L 278 416 L 22 416 L 22 407 L 4 407 L 4 13 L 22 13 Z",
    innerPath:
      "M 26 10 L 274 10 L 274 18 L 290 18 L 290 402 L 274 402 L 274 410 L 26 410 L 26 402 L 10 402 L 10 18 L 26 18 Z",
    clipPolygon:
      "polygon(7.3% 1%, 92.7% 1%, 92.7% 3.1%, 98.7% 3.1%, 98.7% 96.9%, 92.7% 96.9%, 92.7% 99%, 7.3% 99%, 7.3% 96.9%, 1.3% 96.9%, 1.3% 3.1%, 7.3% 3.1%)",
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
  customLabel?: string | null;
  size?: "mini" | "studio";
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
  customLabel,
  size = "studio",
}: SpecialHoloCardPreviewProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const spec = PREVIEW_SPECS[cardType];
  const meta = getSpecialCardMeta(cardType);
  const heading = (ign || displayName || "PLAYER").toUpperCase();
  const ribbonText = (customLabel?.trim() || meta?.defaultSubLabel || spec.name).toUpperCase();
  const isMini = size === "mini";
  const isPortraitEntity = entityType === "player" || entityType === "coach";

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
            <clipPath id={`p-clip-${uid}`}>
              <path d={spec.innerPath} />
            </clipPath>
          </defs>

          <path d={spec.outerPath} fill={`url(#p-rim-${uid})`} />
          <g clipPath={`url(#p-clip-${uid})`}>
            <rect x="0" y="0" width="300" height="420" fill={`url(#p-body-${uid})`} />
            {spec.surfaceMode === "black_prism" && (
              <rect x="0" y="0" width="300" height="420" fill={`url(#p-carbon-${uid})`} />
            )}
            {(spec.surfaceMode === "gold_bullion" || spec.surfaceMode === "legends_aurora") && (
              <rect x="0" y="0" width="300" height="420" fill={`url(#p-songket-${uid})`} opacity="0.6" />
            )}
            {spec.surfaceMode === "pro_aero" && (
              <>
                <rect x="11" y="44" width="3" height="330" fill="#FF2A6D" opacity="0.85" />
                <rect x="286" y="44" width="3" height="330" fill="#38BDF8" opacity="0.85" />
              </>
            )}
            {spec.surfaceMode === "official_seal" ? (
              <>
                <rect x="12" y="14" width="3" height="392" fill="#0B0C10" />
                <rect x="15" y="14" width="3" height="392" fill="#D91147" />
                <rect x="18" y="14" width="3" height="392" fill="#E5B94E" />
              </>
            ) : (
              <>
                <rect x="15" y="58" width="2.2" height="302" fill="#0B0C10" />
                <rect x="17.2" y="58" width="2.4" height="302" fill="#D91147" />
                <rect x="19.6" y="58" width="2.2" height="302" fill="#D8A93A" />
              </>
            )}
          </g>
          <path d={spec.innerPath} fill="none" stroke={spec.innerHairline} strokeWidth="1.5" />
        </svg>

        {/* Inner Clipped Content + GPU Hologram Layers */}
        <div
          className="absolute inset-0 w-full h-full flex flex-col justify-between overflow-hidden"
          style={{ clipPath: spec.clipPolygon }}
        >
          {/* Holographic Spectral Micro-Texture */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none z-20"
            style={{
              backgroundImage: spec.holoSpectrumGradient,
              mixBlendMode: "color-dodge",
              opacity: tilt.active ? 0.85 : 0.55,
            }}
          />
          {/* GPU Ambient Hologram Beam */}
          <div
            aria-hidden="true"
            className="absolute -inset-1/2 pointer-events-none z-20 esb-holo-beam"
            style={{
              backgroundImage: spec.holoBeamGradient,
              mixBlendMode: "screen",
            }}
          />
          {/* Interactive Pointer Glare */}
          {tilt.active && (
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none z-30"
              style={{
                background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.34) 0%, transparent 65%)`,
                mixBlendMode: "overlay",
              }}
            />
          )}

          {/* Top Bar */}
          <div
            className={`relative z-10 flex items-center justify-between gap-1 shrink-0 ${
              isMini ? "px-3 pt-2.5 pb-1.5" : "px-4 pt-4 pb-2"
            }`}
            style={{ borderBottom: `1px solid ${spec.dividerColor}` }}
          >
            <span
              className={`font-heading font-extrabold uppercase tracking-wider text-white truncate ${
                isMini ? "text-[8px]" : "text-[11px]"
              }`}
            >
              ESPORT SUMBAR
            </span>
            <span
              className={`inline-flex items-center gap-0.5 rounded-[4px] font-mono font-extrabold uppercase leading-none ${
                isMini ? "px-1 py-[2px] text-[6.5px]" : "px-1.5 py-[2.5px] text-[8.5px]"
              }`}
              style={{
                border: `1px solid ${spec.badgeBorder}`,
                color: spec.badgeText,
                background: spec.badgeBg,
              }}
            >
              <Sparkles className={isMini ? "w-2 h-2" : "w-2.5 h-2.5"} />
              <span>{spec.name}</span>
              {isVerified && !isMini && <ShieldCheck className="w-2.5 h-2.5 text-[#F6D776]" />}
            </span>
          </div>

          {/* Portrait + OVR Rail (Locked 44% Stage Matching EsportCard 1-to-1) */}
          <div
            className={`relative z-10 h-[44%] shrink-0 flex items-stretch min-h-0 overflow-hidden ${
              isMini ? "pl-4 pr-2" : "pl-7 pr-3.5"
            }`}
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
                      isMini ? "w-12 h-12 text-lg" : "w-20 h-20 text-3xl"
                    }`}
                    style={{
                      borderColor: spec.badgeBorder,
                      background: spec.badgeBg,
                    }}
                  >
                    {heading.slice(0, 2)}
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
                {(roleName || "FLEX").slice(0, 5).toUpperCase()}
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
            className={`relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center text-center overflow-hidden ${
              isMini ? "px-3 py-1" : "pl-7 pr-4 py-2"
            }`}
            style={{ borderBottom: `1px solid ${spec.dividerColor}` }}
          >
            <div
              className={`font-heading font-extrabold uppercase tracking-wider text-white truncate leading-none ${
                isMini ? "text-xs" : "text-xl"
              }`}
            >
              {heading}
            </div>
            <div className="mt-1 flex items-center justify-center">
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
            className={`relative z-10 flex items-center justify-between shrink-0 ${
              isMini ? "px-3.5 py-1.5" : "pl-7 pr-4 py-2"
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
              className={`font-mono font-extrabold uppercase ${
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
  );
}
