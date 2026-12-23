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
import { RotateCw, Sparkles } from "lucide-react";
import {
  ESBR_CONSTANTS,
  formatStatsForCard,
  getSpecialCardMeta,
  type SpecialCardType,
} from "@esport-sumbar/domain";
import { EsportCardProps, CardRarity, CardSize } from "@/types/card";
import { cn } from "@/lib/utils";

/**
 * ESPORT SUMBAR V13: "MARAWA MONOLITH" + 5 EXCLUSIVE ADMIN-GRANTED HOLOGRAPHIC PRESTIGE CARDS
 * Standard Tiers (4): Rookie Bronze, Contender Silver, Elite 24K Gold, Legend Forged Carbon
 * Exclusive Hologram Editions (5, Strict Descending Kasta):
 *   #1 BLACK CARD : Sovereign Crown Obsidian + Dark Iridescent Oil-Slick Prism
 *   #2 LEGENDS    : Twin-Peak Bagonjong Apex + Royal Aurora Starburst Prism
 *   #3 PRO        : Kinetic Aero-Blade Chassis + Crimson-Cyan Laser Hologram
 *   #4 OFFICIAL   : Ceremonial Marawa Credential + Security Passport Prism Wave
 *   #5 GOLD ESB   : 24K Songket Bullion Crest + Champagne Gold Holographic Foil
 * All 5 special silhouettes enforce bounded outer corner notches (viewBox 300x420)
 * and guaranteed safe interior margins (>= 6px clearance on Front & Back across all sizes).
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
  badgeBg?: string;
  dividerColor: string;
  labelInk: string;
  valueInk: string;
  serialInk: string;
  bagonjongFill: [string, string];
  dropShadow: string;
  flipBtnClass: string;
}

interface SpecialCardChassisSpec extends MonolithTierTheme {
  kastaRank: 1 | 2 | 3 | 4 | 5;
  outerPath: string;
  innerPath: string;
  clipPolygon: string;
  holoBeamGradient: string;
  holoSpectrumGradient: string;
  holoHighlightStops: string;
  ribbonBg: string;
  ribbonBorder: string;
  ribbonText: string;
  surfaceMode: "black_prism" | "legends_aurora" | "pro_aero" | "official_seal" | "gold_bullion";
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

const SPECIAL_CHASSIS: Record<SpecialCardType, SpecialCardChassisSpec> = {
  // KASTA #1 (HIGHEST): BLACK CARD - Sovereign Crown Obsidian + Oil-Slick Prism Hologram
  black_card: {
    kastaRank: 1,
    name: "BLACK CARD",
    material: "Sovereign Obsidian Carbon Hologram",
    outerPath:
      "M 15 9 L 106 9 L 119 3 L 181 3 L 194 9 L 285 9 L 296 20 L 296 196 L 292 204 L 292 216 L 296 224 L 296 400 L 285 416 L 15 416 L 4 400 L 4 224 L 8 216 L 8 204 L 4 196 L 4 20 Z",
    innerPath:
      "M 16 14 L 107 14 L 120 8 L 180 8 L 193 14 L 284 14 L 290 20 L 290 195 L 286.5 203 L 286.5 217 L 290 225 L 290 399 L 283 411 L 17 411 L 10 399 L 10 225 L 13.5 217 L 13.5 203 L 10 195 L 10 20 Z",
    clipPolygon:
      "polygon(5% 2.1%, 35.3% 2.1%, 39.7% 0.7%, 60.3% 0.7%, 64.7% 2.1%, 95% 2.1%, 98.7% 4.8%, 98.7% 46.7%, 97.3% 48.6%, 97.3% 51.4%, 98.7% 53.3%, 98.7% 95.2%, 95% 99%, 5% 99%, 1.3% 95.2%, 1.3% 53.3%, 2.7% 51.4%, 2.7% 48.6%, 1.3% 46.7%, 1.3% 4.8%)",
    rimStops: ["#FFF1B8", "#3F3F46", "#E11D48", "#F4D37E"],
    innerHairline: "rgba(244, 211, 126, 0.72)",
    bodyStops: ["#0A0A0E", "#030305"],
    accentInk: "#F4D37E",
    ovrInk: "#FFFFFF",
    badgeBorder: "rgba(244, 211, 126, 0.85)",
    badgeText: "#FEF08A",
    badgeBg: "linear-gradient(135deg, rgba(225,29,72,0.35), rgba(10,10,14,0.92))",
    dividerColor: "rgba(244, 211, 126, 0.34)",
    labelInk: "#D4B878",
    valueInk: "#FFFFFF",
    serialInk: "#BFA262",
    bagonjongFill: ["#FFF4C2", "#D91147"],
    dropShadow: "drop-shadow(0 24px 48px rgba(244, 211, 126, 0.26))",
    flipBtnClass:
      "border-[#F4D37E]/65 text-[#FEF08A] hover:bg-[#F4D37E]/20 hover:border-[#FFF4C2]",
    holoBeamGradient:
      "linear-gradient(115deg, transparent 15%, rgba(225,29,72,0.38) 32%, rgba(244,211,126,0.52) 48%, rgba(56,189,248,0.44) 62%, rgba(168,85,247,0.38) 76%, transparent 90%)",
    holoSpectrumGradient:
      "repeating-linear-gradient(128deg, rgba(244,211,126,0.16) 0px, rgba(225,29,72,0.16) 24px, rgba(56,189,248,0.16) 48px, rgba(168,85,247,0.16) 72px, rgba(244,211,126,0.16) 96px)",
    holoHighlightStops:
      "rgba(255,244,194,0.42) 0%, rgba(225,29,72,0.24) 26%, rgba(56,189,248,0.22) 50%, transparent 74%",
    ribbonBg: "rgba(244, 211, 126, 0.16)",
    ribbonBorder: "rgba(244, 211, 126, 0.55)",
    ribbonText: "#FEF08A",
    surfaceMode: "black_prism",
  },

  // KASTA #2: LEGENDS - Twin-Peak Bagonjong Apex + Royal Aurora Starburst Prism
  legends: {
    kastaRank: 2,
    name: "LEGENDS",
    material: "Mythic Bagonjong Aurora Hologram",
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
    ovrInk: "#FFF9E6",
    badgeBorder: "rgba(192, 132, 252, 0.78)",
    badgeText: "#F5D0FE",
    badgeBg: "linear-gradient(135deg, rgba(168,85,247,0.34), rgba(245,208,107,0.22))",
    dividerColor: "rgba(192, 132, 252, 0.34)",
    labelInk: "#D8B4FE",
    valueInk: "#FFFFFF",
    serialInk: "#C4B5FD",
    bagonjongFill: ["#FDE68A", "#C084FC"],
    dropShadow: "drop-shadow(0 22px 44px rgba(168, 85, 247, 0.34))",
    flipBtnClass:
      "border-[#C084FC]/60 text-[#F5D0FE] hover:bg-[#A855F7]/25 hover:border-[#FDE68A]",
    holoBeamGradient:
      "linear-gradient(122deg, transparent 15%, rgba(192,132,252,0.46) 35%, rgba(253,230,138,0.52) 52%, rgba(244,114,182,0.42) 68%, transparent 88%)",
    holoSpectrumGradient:
      "repeating-linear-gradient(135deg, rgba(192,132,252,0.16) 0px, rgba(245,208,107,0.16) 28px, rgba(236,72,153,0.16) 56px, rgba(192,132,252,0.16) 84px)",
    holoHighlightStops:
      "rgba(245,208,254,0.42) 0%, rgba(245,208,107,0.28) 32%, rgba(168,85,247,0.22) 56%, transparent 76%",
    ribbonBg: "rgba(168, 85, 247, 0.24)",
    ribbonBorder: "rgba(216, 180, 254, 0.58)",
    ribbonText: "#F5D0FE",
    surfaceMode: "legends_aurora",
  },

  // KASTA #3: PRO - Kinetic Aero-Blade Chassis + Crimson-Cyan Laser Hologram
  pro: {
    kastaRank: 3,
    name: "PRO",
    material: "Kinetic Aero-Blade Laser Hologram",
    outerPath:
      "M 20 4 L 284 4 L 296 16 L 296 398 L 280 416 L 16 416 L 4 404 L 4 22 Z",
    innerPath:
      "M 20 10 L 282 10 L 290 18 L 290 399 L 280 410 L 18 410 L 10 402 L 10 21 Z",
    clipPolygon:
      "polygon(6.7% 1%, 94.7% 1%, 98.7% 3.8%, 98.7% 94.8%, 93.3% 99%, 5.3% 99%, 1.3% 96.2%, 1.3% 5.2%)",
    rimStops: ["#38BDF8", "#FF2A6D", "#0EA5E9", "#FF4D79"],
    innerHairline: "rgba(56, 189, 248, 0.62)",
    bodyStops: ["#0B172B", "#050914"],
    accentInk: "#38BDF8",
    ovrInk: "#FFFFFF",
    badgeBorder: "rgba(255, 42, 109, 0.8)",
    badgeText: "#BAE6FD",
    badgeBg: "linear-gradient(135deg, rgba(255,42,109,0.34), rgba(14,165,233,0.28))",
    dividerColor: "rgba(56, 189, 248, 0.3)",
    labelInk: "#93C5FD",
    valueInk: "#FFFFFF",
    serialInk: "#7DD3FC",
    bagonjongFill: ["#38BDF8", "#FF2A6D"],
    dropShadow: "drop-shadow(0 22px 42px rgba(14, 165, 233, 0.30))",
    flipBtnClass:
      "border-[#38BDF8]/55 text-[#BAE6FD] hover:bg-[#0EA5E9]/20 hover:border-[#FF4D79]",
    holoBeamGradient:
      "linear-gradient(112deg, transparent 16%, rgba(56,189,248,0.48) 38%, rgba(255,42,109,0.46) 54%, rgba(250,204,21,0.32) 68%, transparent 86%)",
    holoSpectrumGradient:
      "repeating-linear-gradient(118deg, rgba(56,189,248,0.16) 0px, rgba(255,42,109,0.15) 22px, rgba(99,102,241,0.14) 44px, rgba(56,189,248,0.16) 66px)",
    holoHighlightStops:
      "rgba(186,230,253,0.42) 0%, rgba(255,42,109,0.26) 34%, rgba(56,189,248,0.20) 56%, transparent 74%",
    ribbonBg: "rgba(14, 165, 233, 0.2)",
    ribbonBorder: "rgba(56, 189, 248, 0.58)",
    ribbonText: "#BAE6FD",
    surfaceMode: "pro_aero",
  },

  // KASTA #4: OFFICIAL - Ceremonial Marawa Credential + Passport Authenticity Prism
  official: {
    kastaRank: 4,
    name: "OFFICIAL",
    material: "Ceremonial Marawa Seal Hologram",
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
    ovrInk: "#F7F6F2",
    badgeBorder: "rgba(110, 231, 183, 0.72)",
    badgeText: "#A7F3D0",
    badgeBg: "linear-gradient(135deg, rgba(16,185,129,0.3), rgba(216,169,58,0.22))",
    dividerColor: "rgba(110, 231, 183, 0.28)",
    labelInk: "#99F6E4",
    valueInk: "#F8FAFC",
    serialInk: "#6EE7B7",
    bagonjongFill: ["#A7F3D0", "#D8A93A"],
    dropShadow: "drop-shadow(0 20px 40px rgba(16, 185, 129, 0.26))",
    flipBtnClass:
      "border-[#6EE7B7]/55 text-[#A7F3D0] hover:bg-[#10B981]/20 hover:border-[#FDE68A]",
    holoBeamGradient:
      "linear-gradient(125deg, transparent 18%, rgba(52,211,153,0.42) 38%, rgba(229,185,78,0.42) 54%, rgba(45,212,191,0.36) 70%, transparent 88%)",
    holoSpectrumGradient:
      "repeating-linear-gradient(142deg, rgba(52,211,153,0.14) 0px, rgba(229,185,78,0.14) 26px, rgba(56,189,248,0.13) 52px, rgba(52,211,153,0.14) 78px)",
    holoHighlightStops:
      "rgba(167,243,208,0.38) 0%, rgba(229,185,78,0.26) 36%, rgba(45,212,191,0.18) 58%, transparent 76%",
    ribbonBg: "rgba(16, 185, 129, 0.2)",
    ribbonBorder: "rgba(110, 231, 183, 0.55)",
    ribbonText: "#A7F3D0",
    surfaceMode: "official_seal",
  },

  // KASTA #5: GOLD ESPORT SUMBAR - 24K Songket Bullion Crest + Champagne Gold Prism
  gold_esb: {
    kastaRank: 5,
    name: "GOLD ESB",
    material: "24K Songket Bullion Hologram",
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
    ovrInk: "#FFFBEB",
    badgeBorder: "rgba(253, 230, 138, 0.85)",
    badgeText: "#FEF3C7",
    badgeBg: "linear-gradient(135deg, rgba(245,197,66,0.35), rgba(154,103,8,0.35))",
    dividerColor: "rgba(253, 230, 138, 0.36)",
    labelInk: "#E8C97A",
    valueInk: "#FFFDF5",
    serialInk: "#D9B661",
    bagonjongFill: ["#FFF7C2", "#CA8A04"],
    dropShadow: "drop-shadow(0 22px 44px rgba(245, 197, 66, 0.30))",
    flipBtnClass:
      "border-[#FDE68A]/65 text-[#FEF3C7] hover:bg-[#F5C542]/20 hover:border-[#FFF7C2]",
    holoBeamGradient:
      "linear-gradient(118deg, transparent 14%, rgba(255,247,194,0.48) 36%, rgba(245,197,66,0.52) 50%, rgba(251,146,60,0.36) 66%, transparent 86%)",
    holoSpectrumGradient:
      "repeating-linear-gradient(130deg, rgba(255,247,194,0.16) 0px, rgba(245,197,66,0.16) 24px, rgba(251,191,36,0.14) 48px, rgba(255,247,194,0.16) 72px)",
    holoHighlightStops:
      "rgba(255,251,235,0.45) 0%, rgba(245,197,66,0.3) 34%, rgba(251,146,60,0.2) 56%, transparent 76%",
    ribbonBg: "rgba(245, 197, 66, 0.22)",
    ribbonBorder: "rgba(253, 230, 138, 0.65)",
    ribbonText: "#FEF3C7",
    surfaceMode: "gold_bullion",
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
 * UNIFIED MARAWA MONOLITH GEOMETRY (viewBox 300x420) for Standard Cards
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
  if (g.includes("wild rift") || g === "wr") return "WR";
  if (g.includes("counter-strike") || g.includes("counter strike") || g === "cs2") return "CS2";
  if (g.includes("efootball")) return "EFB";
  if (g.includes("fc ") || g.includes("fifa")) return "FC25";
  if (g.includes("dota")) return "DOTA2";
  if (g.includes("pokemon") || g.includes("pokémon")) return "UNITE";
  if (g.includes("tekken")) return "TKN8";
  if (g.includes("call of duty") || g.includes("cod")) return "CODM";
  if (g.includes("point blank")) return "PB";
  return game.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 5) || "ESP";
}

function resolveCardGameCode(gameShort?: string | null, game?: string): string {
  const trimmed = gameShort?.trim();
  if (trimmed) {
    const upper = trimmed.toUpperCase();
    if (upper.length <= 6 && !/\s/.test(upper)) {
      return upper;
    }
    return shortenGameCode(trimmed);
  }
  return shortenGameCode(game);
}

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
      <path
        d="M3 4 L14 26 L22 18 L30 26 L41 4 L30 14 L22 9 L14 14 Z"
        fill={`url(#bgj-${uid})`}
      />
      <path d="M16 25 L22 20 L28 25 L22 28 Z" fill={fillTop} opacity="0.9" />
    </svg>
  );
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
        <linearGradient id={`gv-seal-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF2B2" />
          <stop offset="40%" stopColor="#F6D776" />
          <stop offset="80%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#A67C1A" />
        </linearGradient>
      </defs>
      <path
        d="M8.59 3.78 Q12 -1 15.41 3.78 Q21.19 2.81 20.22 8.59 Q25 12 20.22 15.41 Q21.19 21.19 15.41 20.22 Q12 25 8.59 20.22 Q2.81 21.19 3.78 15.41 Q-1 12 3.78 8.59 Q2.81 2.81 8.59 3.78 Z"
        fill={`url(#gv-seal-${uid})`}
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
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const [isHovered, setIsHovered] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const rectRef = useRef<DOMRect | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia) {
      const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mediaQuery.addEventListener("change", listener);
      return () => mediaQuery.removeEventListener("change", listener);
    }
  }, []);

  const specialSpec = data.specialCard?.type
    ? SPECIAL_CHASSIS[data.specialCard.type] ?? null
    : null;
  const specialDomainMeta = data.specialCard?.type
    ? getSpecialCardMeta(data.specialCard.type)
    : null;
  const isSpecialHolo = Boolean(specialSpec);

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const rotateX = useSpring(
    useTransform(mouseY, [0, 1], reducedMotion ? [0, 0] : isSpecialHolo ? [10, -10] : [7, -7]),
    { stiffness: 260, damping: 24 }
  );
  const rotateY = useSpring(
    useTransform(mouseX, [0, 1], reducedMotion ? [0, 0] : isSpecialHolo ? [-10, 10] : [-7, 7]),
    { stiffness: 260, damping: 24 }
  );

  const glareX = useTransform(mouseX, [0, 1], ["0%", "100%"]);
  const glareY = useTransform(mouseY, [0, 1], ["0%", "100%"]);
  const holoAngle = useTransform(mouseX, [0, 1], [105, 165]);

  const glareBackground = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, ${
    specialSpec
      ? specialSpec.holoHighlightStops
      : "rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 34%, transparent 68%"
  })`;

  const holoPrismReactive = useMotionTemplate`linear-gradient(${holoAngle}deg, transparent 10%, rgba(255,255,255,0.22) 32%, rgba(255,255,255,0.05) 48%, rgba(255,255,255,0.18) 64%, transparent 86%)`;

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

  const theme: MonolithTierTheme = specialSpec ?? MONOLITH_THEMES[rarity] ?? MONOLITH_THEMES.rookie;
  const activeOuterPath = specialSpec ? specialSpec.outerPath : MONOLITH_OUTER_PATH;
  const activeInnerPath = specialSpec ? specialSpec.innerPath : MONOLITH_INNER_PATH;
  const activeClipPolygon = specialSpec ? specialSpec.clipPolygon : MONOLITH_CLIP_POLYGON;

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

  // Pure match-based OVR (Aturan Kemurnian Rating V10: NEVER inferred from rarity or special card)
  const ovrValue = data.rating?.ovr ?? ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR;
  const roleCode = shortenRoleCode(data.role, type);
  const gameCode = resolveCardGameCode(data.gameShort, data.game);
  const regionCode = (data.region?.code || "SB").toUpperCase().slice(0, 6);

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

  const isPortraitEntity = type === "player" || type === "coach";
  const isEmblemEntity = type === "team" || type === "organizer";
  const photoSrc =
    data.avatarUrl ||
    data.logoUrl ||
    (isEmblemEntity ? DESIGNED_TEAM_PLACEHOLDER : DESIGNED_AVATAR_PLACEHOLDER);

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

  const specialRibbonText =
    specialSpec && (data.specialCard?.label || specialDomainMeta?.defaultSubLabel)
      ? (data.specialCard?.label || specialDomainMeta?.defaultSubLabel || "").toUpperCase()
      : null;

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
          <stop offset="34%" stopColor={theme.rimStops[1]} />
          <stop offset="68%" stopColor={theme.rimStops[2]} />
          <stop offset="100%" stopColor={theme.rimStops[3]} />
        </linearGradient>

        <linearGradient id={`body-${uid}-${faceId}`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={theme.bodyStops[0]} />
          <stop offset="100%" stopColor={theme.bodyStops[1]} />
        </linearGradient>

        <linearGradient id={`sheen-${uid}-${faceId}`} x1="0%" y1="0%" x2="100%" y2="75%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.13" />
          <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.0" />
          <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.07" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
        </linearGradient>

        {/* Songket Minang Geometric Filigree */}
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
            strokeOpacity="0.28"
          />
        </pattern>

        {/* Forged Carbon Micro-Weave */}
        <pattern
          id={`carbon-${uid}-${faceId}`}
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="5" height="5" fill="#FFFFFF" fillOpacity="0.055" />
          <rect x="5" y="5" width="5" height="5" fill="#FFFFFF" fillOpacity="0.055" />
        </pattern>

        {/* Kinetic Aero Speed Lines (PRO) */}
        <pattern
          id={`aero-${uid}-${faceId}`}
          width="28"
          height="28"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-32)"
        >
          <line x1="0" y1="6" x2="28" y2="6" stroke="#38BDF8" strokeWidth="0.8" strokeOpacity="0.22" />
          <line x1="0" y1="18" x2="28" y2="18" stroke="#FF2A6D" strokeWidth="0.6" strokeOpacity="0.18" />
        </pattern>

        {/* Security Authenticity Wave Guilloche (OFFICIAL) */}
        <pattern
          id={`guilloche-${uid}-${faceId}`}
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

        <clipPath id={`clip-${uid}-${faceId}`}>
          <path d={activeInnerPath} />
        </clipPath>
      </defs>

      {/* Outer Metallic Bevel Frame */}
      <path d={activeOuterPath} fill={`url(#rim-${uid}-${faceId})`} />

      {/* Interior Anodized Chassis */}
      <g clipPath={`url(#clip-${uid}-${faceId})`}>
        <rect x="0" y="0" width="300" height="420" fill={`url(#body-${uid}-${faceId})`} />

        {/* Brushed Satin Diagonal Reflection */}
        <polygon points="0,30 190,0 265,0 0,210" fill={`url(#sheen-${uid}-${faceId})`} />

        {/* Signature Surface Craft per Standard Tier or 5 Exclusive Hologram Kasta */}
        {specialSpec?.surfaceMode === "black_prism" && (
          <>
            <rect x="0" y="0" width="300" height="420" fill={`url(#carbon-${uid}-${faceId})`} />
            {/* Sovereign Obsidian Geometric Crown Rays */}
            <path
              d="M150 10 L290 120 M150 10 L10 120 M150 410 L290 300 M150 410 L10 300"
              stroke="#F4D37E"
              strokeOpacity="0.16"
              strokeWidth="1"
            />
          </>
        )}

        {specialSpec?.surfaceMode === "legends_aurora" && (
          <>
            <radialGradient id={`aurora-${uid}-${faceId}`} cx="50%" cy="22%" r="65%">
              <stop offset="0%" stopColor="#C084FC" stopOpacity="0.28" />
              <stop offset="50%" stopColor="#F5D06B" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#080512" stopOpacity="0" />
            </radialGradient>
            <rect x="0" y="0" width="300" height="420" fill={`url(#aurora-${uid}-${faceId})`} />
            <rect x="0" y="0" width="300" height="420" fill={`url(#songket-${uid}-${faceId})`} opacity="0.45" />
          </>
        )}

        {specialSpec?.surfaceMode === "pro_aero" && (
          <>
            <rect x="0" y="0" width="300" height="420" fill={`url(#aero-${uid}-${faceId})`} />
            {/* Twin Crimson-Cyan Kinetic Side Rails */}
            <rect x="11" y="44" width="2.5" height="330" fill="#FF2A6D" opacity="0.85" />
            <rect x="286.5" y="44" width="2.5" height="330" fill="#38BDF8" opacity="0.85" />
          </>
        )}

        {specialSpec?.surfaceMode === "official_seal" && (
          <>
            <rect x="0" y="0" width="300" height="420" fill={`url(#guilloche-${uid}-${faceId})`} />
            {/* Ceremonial 3-Color Marawa Heritage Ribbon strictly bounded inside inner frame */}
            <rect x="11" y="22" width="2" height="376" fill="#0B0C10" />
            <rect x="13" y="22" width="2" height="376" fill="#D91147" />
            <rect x="15" y="22" width="2" height="376" fill="#E5B94E" />
          </>
        )}

        {specialSpec?.surfaceMode === "gold_bullion" && (
          <>
            <rect x="0" y="0" width="300" height="420" fill={`url(#songket-${uid}-${faceId})`} opacity="0.72" />
            <radialGradient id={`bullion-${uid}-${faceId}`} cx="50%" cy="28%" r="60%">
              <stop offset="0%" stopColor="#FFF7C2" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0F0A02" stopOpacity="0" />
            </radialGradient>
            <rect x="0" y="0" width="300" height="420" fill={`url(#bullion-${uid}-${faceId})`} />
          </>
        )}

        {!specialSpec && rarity === "elite" && !isBackFace && (
          <rect x="192" y="10" width="98" height="224" fill={`url(#songket-${uid}-${faceId})`} />
        )}
        {!specialSpec && rarity === "legend" && (
          <rect x="0" y="0" width="300" height="420" fill={`url(#carbon-${uid}-${faceId})`} />
        )}

        {/* Original Signature Vertical 3-Color Marawa Heritage Spine */}
        {specialSpec?.surfaceMode !== "official_seal" && (
          <>
            <rect x="15" y="60" width="2.2" height="298" fill="#0B0C10" />
            <rect x="17.2" y="60" width="2.4" height="298" fill="#D91147" />
            <rect x="19.6" y="60" width="2.2" height="298" fill="#D8A93A" />
          </>
        )}
      </g>

      {/* Crisp Inner Metallic Hairline Trim */}
      <path
        d={activeInnerPath}
        fill="none"
        stroke={theme.innerHairline}
        strokeWidth={isSpecialHolo ? "1.45" : "1.2"}
      />
    </svg>
  );

  const renderHolographicOverlays = () => {
    if (!specialSpec) return null;
    return (
      <>
        {/* Layer 1: Micro-Prism Spectral Foil Texture (Sits cleanly below z-20 content stack) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none z-[15]"
          style={{
            backgroundImage: specialSpec.holoSpectrumGradient,
            mixBlendMode: "color-dodge",
            opacity: isHovered ? 0.72 : 0.45,
            transition: "opacity 240ms ease-out",
          }}
        />
        {/* Layer 2: Ambient GPU Hologram Sweep Beam (Reduced-Motion Safe) */}
        {!reducedMotion && (
          <div
            aria-hidden="true"
            className="absolute -inset-1/2 pointer-events-none z-[15] esb-holo-beam"
            style={{
              backgroundImage: specialSpec.holoBeamGradient,
              mixBlendMode: "screen",
              opacity: 0.82,
            }}
          />
        )}
        {/* Layer 3: Pointer-Reactive Spectral Glare (Behind content to preserve text & verified seal sharpness) */}
        {!reducedMotion && interactive && !isFlipped && isHovered && (
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none z-[15]"
            style={{
              background: holoPrismReactive,
              mixBlendMode: "overlay",
              opacity: 0.75,
            }}
          />
        )}
      </>
    );
  };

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
      {/* Top Bezel Architectural Crown Ornaments (Zero Content Overlap) */}
      {!isFlipped && data.specialCard?.type === "black_card" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-[12px] left-1/2 -translate-x-1/2 z-30"
        >
          <svg viewBox="0 0 80 20" className="w-[70px] h-[18px]">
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

      {!isFlipped && data.specialCard?.type === "legends" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-[10px] left-1/2 -translate-x-1/2 z-30"
        >
          <svg viewBox="0 0 74 18" className="w-16 h-4">
            <path
              d="M4 17 L16 4 L29 12 L37 2 L45 12 L58 4 L70 17 Z"
              fill="#C084FC"
              stroke="#FDE68A"
              strokeWidth="1.3"
            />
          </svg>
        </div>
      )}

      {!isFlipped && !specialSpec && rarity === "legend" && (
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

      {/* Outer 3D Pointer Tilt Layer */}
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
            {renderChassisSvg("front", false)}

            {/* Guaranteed 100% Unclipped Interior Layout */}
            <div
              className="absolute inset-0 w-full h-full flex flex-col justify-between overflow-hidden"
              style={{ clipPath: activeClipPolygon }}
            >
              {renderHolographicOverlays()}

              {/* Dynamic Pointer Sheen (Subtle hover gloss preserving text & verified seal clarity) */}
              {!reducedMotion && interactive && !isFlipped && isHovered && (
                <motion.div
                  className="absolute inset-0 pointer-events-none z-[25]"
                  style={{
                    background: glareBackground,
                    opacity: isSpecialHolo ? 0.32 : 0.62,
                  }}
                />
              )}

              {/* Safe-Frame Content Stack (0px corner/frame collision across all 5 special silhouettes) */}
              <div
                className={cn(
                  "relative z-20 flex-1 flex flex-col justify-between min-h-0 h-full",
                  isSpecialHolo && "mx-[3.6%]"
                )}
              >
              {/* ZONE 1: TOP CREDENTIAL RAIL */}
              <div
                className={cn(
                  "relative z-20 flex items-center justify-between gap-1 shrink-0",
                  isSpecialHolo
                    ? isCompact
                      ? "px-[4.8%] pt-[8.2%] pb-1.5"
                      : "px-[4.8%] pt-[8.2%] pb-2"
                    : isCompact
                    ? "px-4 pt-3.5 pb-2"
                    : "px-5 pt-4 pb-2.5"
                )}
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
                  className={
                    isCompact && isSpecialHolo
                      ? "w-5 h-3.5 shrink-0"
                      : isCompact
                      ? "w-6 h-4 shrink-0"
                      : "w-7 h-5 shrink-0"
                  }
                />

                <div className="flex items-center gap-1 shrink-0">
                  <span
                    className="px-1.5 py-[2.5px] rounded-[4px] font-mono text-[8px] sm:text-[8.5px] font-extrabold uppercase tracking-wider leading-none flex items-center gap-1"
                    style={{
                      border: `1px solid ${theme.badgeBorder}`,
                      color: theme.badgeText,
                      background: theme.badgeBg || "rgba(0, 0, 0, 0.35)",
                    }}
                  >
                    {isSpecialHolo && (
                      <Sparkles className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{theme.name}</span>
                  </span>
                </div>
              </div>

              {/* ZONE 2: LOCKED-HEIGHT UNIFIED PORTRAIT/MEDIA STAGE + RIGHT TELEMETRY RAIL */}
              <div
                className={cn(
                  "relative z-20 shrink-0 flex items-stretch min-h-0 overflow-hidden",
                  isSpecialHolo
                    ? "h-[41%] pl-[7%] pr-[4.5%]"
                    : isCompact
                    ? "h-[44%] pl-[26px] pr-3.5"
                    : "h-[44%] pl-[30px] pr-4"
                )}
                style={{ borderBottom: `1px solid ${theme.dividerColor}` }}
              >
                {/* Left-Center Unified Full-Fill Portrait / Media Stage (All 8 Entities Identical) */}
                <div className="flex-1 min-w-0 h-full py-1.5 pr-2 flex">
                  <div className="relative flex-1 min-w-0 h-full overflow-hidden rounded-[6px] bg-black/25">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoSrc}
                      alt={primaryHeading}
                      className={cn(
                        "absolute inset-0 w-full h-full object-cover",
                        isPortraitEntity ? "object-top" : "object-center"
                      )}
                      style={{
                        WebkitMaskImage:
                          "linear-gradient(to bottom, rgba(0,0,0,1) 74%, rgba(0,0,0,0.08) 100%)",
                        maskImage:
                          "linear-gradient(to bottom, rgba(0,0,0,1) 74%, rgba(0,0,0,0.08) 100%)",
                      }}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = isEmblemEntity
                          ? DESIGNED_TEAM_PLACEHOLDER
                          : DESIGNED_AVATAR_PLACEHOLDER;
                      }}
                    />

                    {/* Official 24K Gold Verified Seal Pill (Inboard Portrait Stage Top-Right, 0px Clipping) */}
                    {isVerified && (
                      <div
                        className={cn(
                          "absolute top-1.5 right-1.5 z-30 inline-flex items-center gap-1 rounded-full bg-[#0B0C10]/92 backdrop-blur-sm border border-[#F6D776]/95 shadow-[0_2px_10px_rgba(0,0,0,0.65),0_0_8px_rgba(246,215,118,0.35)]",
                          isCompact ? "px-1.5 py-[2px]" : "px-1.5 py-[2.5px]"
                        )}
                        title="Profil Terverifikasi Resmi ESPORT SUMBAR"
                      >
                        <GoldVerifiedSealIcon
                          uid={`${uid}-f-pill`}
                          className={cn("shrink-0", isCompact ? "w-3 h-3" : "w-3.5 h-3.5")}
                        />
                        <span
                          className={cn(
                            "font-mono font-extrabold uppercase tracking-wider text-[#F6D776] leading-none",
                            isCompact ? "text-[7.5px]" : "text-[8px]"
                          )}
                        >
                          VERIFIED
                        </span>
                      </div>
                    )}

                    {/* Connected Team & Community Logo Emblems */}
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
                      PROV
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
                    className={`font-mono font-bold uppercase tracking-wide mt-1 leading-none max-w-full truncate ${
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

              {/* ZONE 3: IDENTITY NAMEPLATE BAND (+ Optional Exclusive Admin Prestige Ribbon, Zero Zone-2 Compression) */}
              <div
                className={cn(
                  "relative z-20 flex-1 min-h-0 flex flex-col items-center justify-center text-center overflow-hidden",
                  isSpecialHolo
                    ? isCompact
                      ? "pl-[7%] pr-[5%] py-1"
                      : "pl-[7%] pr-[5%] py-1.5"
                    : isCompact
                    ? "pl-[26px] pr-4 py-1"
                    : "pl-[30px] pr-5 py-1.5"
                )}
                style={{ borderBottom: `1px solid ${theme.dividerColor}` }}
              >
                <div className="inline-flex items-center justify-center gap-1 max-w-full min-w-0">
                  <h3
                    className={`font-heading font-extrabold uppercase tracking-wider leading-none truncate min-w-0 ${
                      isCompact ? "text-[17px]" : "text-[21px]"
                    }`}
                    style={{ color: theme.valueInk }}
                  >
                    {primaryHeading}
                  </h3>
                  {isVerified && (
                    <GoldVerifiedSealIcon
                      uid={`${uid}-f-name`}
                      className={cn(
                        "shrink-0",
                        isCompact ? "w-[13px] h-[13px]" : "w-[15px] h-[15px]"
                      )}
                    />
                  )}
                </div>
                <p
                  className="text-[9.5px] sm:text-[10px] font-medium truncate max-w-full mt-0.5 leading-tight"
                  style={{ color: theme.labelInk }}
                >
                  {secondarySubtitle}
                </p>

                {specialSpec && specialRibbonText && (
                  <div className="mt-1 flex items-center justify-center max-w-full">
                    <span
                      className="inline-flex items-center gap-1 px-2 py-[1.5px] rounded-full font-mono text-[7.5px] sm:text-[8px] font-extrabold uppercase tracking-widest max-w-full truncate leading-tight"
                      style={{
                        backgroundColor: specialSpec.ribbonBg,
                        border: `1px solid ${specialSpec.ribbonBorder}`,
                        color: specialSpec.ribbonText,
                      }}
                    >
                      <span className="truncate">{specialRibbonText}</span>
                    </span>
                  </div>
                )}
              </div>

              {/* ZONE 4: BORDERLESS TABULAR TELEMETRY STRIP (3x2 or 2x2) */}
              <div
                className={cn(
                  "relative z-20 shrink-0",
                  isSpecialHolo
                    ? isCompact
                      ? "pl-[7%] pr-[4.5%] py-1.5"
                      : "pl-[7%] pr-[4.5%] py-2"
                    : isCompact
                    ? "pl-[26px] pr-3.5 py-2"
                    : "pl-[30px] pr-4 py-2.5"
                )}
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
                            {"weightLabel" in st &&
                              typeof st.weightLabel === "string" &&
                              st.weightLabel && (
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

              {/* ZONE 5: SERIAL BAR & FLIP FOOTER */}
              <div
                className={cn(
                  "relative z-20 shrink-0 flex items-center justify-between gap-2",
                  isSpecialHolo
                    ? isCompact
                      ? "pl-[7%] pr-[4.8%] pt-1.5 pb-[8.2%]"
                      : "pl-[7%] pr-[4.8%] pt-2 pb-[8.2%]"
                    : isCompact
                    ? "pl-7 pr-4 py-2"
                    : "pl-8 pr-5 py-2.5"
                )}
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
          </div>

          {/* ==================== BACK FACE (EXACT MATCHING SILHOUETTE) ==================== */}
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
              style={{ clipPath: activeClipPolygon }}
            >
              {renderHolographicOverlays()}

              <div
                className={cn(
                  "relative z-20 flex-1 flex flex-col justify-between min-h-0 h-full",
                  isSpecialHolo && "mx-[3.6%]"
                )}
              >
              {/* BACK ZONE 1: HEADER */}
              <div
                className={cn(
                  "relative z-20 flex items-center justify-between gap-2 shrink-0",
                  isSpecialHolo
                    ? isCompact
                      ? "px-[4.8%] pt-[8.2%] pb-1.5"
                      : "px-[4.8%] pt-[8.2%] pb-2"
                    : isCompact
                    ? "px-4 pt-3.5 pb-2"
                    : "px-5 pt-4 pb-2.5"
                )}
                style={{ borderBottom: `1px solid ${theme.dividerColor}` }}
              >
                <div className="flex flex-col leading-none min-w-0">
                  <span className="font-heading text-[11px] sm:text-[12px] font-extrabold tracking-wider uppercase text-[#F7F6F2] truncate">
                    ESPORT SUMBAR
                  </span>
                  <span
                    className="font-mono text-[8.5px] font-bold uppercase tracking-widest mt-0.5 truncate"
                    style={{ color: isSpecialHolo ? theme.accentInk : theme.labelInk }}
                  >
                    {specialSpec
                      ? `+ KASTA #${specialSpec.kastaRank} · ${specialSpec.name}`
                      : `+ KARTU ${entityTag}`}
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

              {/* DEDICATED 24K GOLD VERIFIED SEAL BAR (All Standard + All 5 Special Cards) */}
              {isVerified && (
                <div
                  className={cn(
                    "relative z-20 shrink-0 flex items-center justify-center",
                    isSpecialHolo
                      ? isCompact
                        ? "pl-[7%] pr-[4.8%] pt-1"
                        : "pl-[7%] pr-[4.8%] pt-1.5"
                      : isCompact
                      ? "pl-[26px] pr-4 pt-1.5"
                      : "pl-[30px] pr-5 pt-2"
                  )}
                >
                  <div className="inline-flex items-center justify-center gap-1.5 max-w-full px-2.5 py-[3px] rounded-full bg-[#0B0C10]/92 border border-[#F6D776]/95 shadow-[0_2px_8px_rgba(0,0,0,0.55),0_0_8px_rgba(246,215,118,0.28)]">
                    <GoldVerifiedSealIcon
                      uid={`${uid}-b-pill`}
                      className={cn("shrink-0", isCompact ? "w-3 h-3" : "w-3.5 h-3.5")}
                    />
                    <span
                      className={cn(
                        "font-mono font-extrabold uppercase tracking-wider text-[#F6D776] leading-none shrink-0",
                        isCompact ? "text-[7.5px]" : "text-[8.5px]"
                      )}
                    >
                      TERVERIFIKASI EMAS
                    </span>
                    {data.badgeNumber && (
                      <span
                        className={cn(
                          "font-mono font-semibold uppercase tracking-wider text-[#FFF2B2]/85 leading-none truncate",
                          isCompact ? "text-[7px]" : "text-[8px]"
                        )}
                      >
                        · {data.badgeNumber}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* BACK ZONE 2: STRUCTURED TELEMETRY ROWS */}
              <div
                className={cn(
                  "relative z-20 flex flex-col shrink-0",
                  isSpecialHolo
                    ? isCompact
                      ? "pl-[7%] pr-[4.8%] pt-1"
                      : "pl-[7%] pr-[4.8%] pt-2"
                    : isCompact
                    ? "pl-[26px] pr-4 pt-1.5"
                    : "pl-[30px] pr-5 pt-2.5"
                )}
              >
                {[
                  { label: "WILAYAH", val: data.region?.name || "Sumatera Barat" },
                  { label: "GAME", val: data.game || "Multi-Game" },
                  { label: "AFILIASI", val: backAffiliation },
                  { label: "REKOR", val: backRecordText },
                ].map((row) => (
                  <div
                    key={row.label}
                    className={cn(
                      "flex items-baseline justify-between gap-2",
                      isCompact && isSpecialHolo
                        ? isVerified
                          ? "py-[3px]"
                          : "py-1"
                        : isCompact && isVerified
                        ? "py-1"
                        : "py-1.5"
                    )}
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
                className={cn(
                  "relative z-20 flex-1 flex flex-col items-center justify-center gap-1",
                  isSpecialHolo
                    ? isCompact
                      ? "pl-[7%] pr-[4.8%] py-1"
                      : "pl-[7%] pr-[4.8%] py-2"
                    : isCompact
                    ? "pl-[26px] pr-4 py-1.5"
                    : "pl-[30px] pr-5 py-2.5"
                )}
              >
                <div className={cn("rounded-lg bg-white shadow-md", isCompact && isVerified ? "p-1.5" : "p-2")}>
                  <QRCodeSVG
                    value={publicUrl}
                    size={isCompact ? (isSpecialHolo && isVerified ? 66 : 74) : isVerified ? 88 : 92}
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
                className={cn(
                  "relative z-20 shrink-0 flex items-center justify-between gap-2",
                  isSpecialHolo
                    ? isCompact
                      ? "pl-[7%] pr-[4.8%] pt-1.5 pb-[8.2%]"
                      : "pl-[7%] pr-[4.8%] pt-2 pb-[8.2%]"
                    : isCompact
                    ? "pl-7 pr-4 py-2"
                    : "pl-8 pr-5 py-2.5"
                )}
                style={{ borderTop: `1px solid ${theme.dividerColor}` }}
              >
                <span
                  className="font-mono text-[8.5px] font-bold uppercase tracking-wider truncate"
                  style={{ color: theme.serialInk }}
                >
                  {specialSpec ? `ADMIN GRANTED · ${specialSpec.name}` : "ESPORT SUMBAR REGISTRY"}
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
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
