export const SPECIAL_CARD_TYPES = [
  "black_card",
  "legends",
  "pro",
  "official",
  "gold_esb",
] as const;

export type SpecialCardType = (typeof SPECIAL_CARD_TYPES)[number];

export interface SpecialCardSpec {
  type: SpecialCardType;
  /** Strict descending Kasta hierarchy: 1 = Highest Prestige, 5 = 5th Prestige Tier */
  kastaRank: 1 | 2 | 3 | 4 | 5;
  name: string;
  shortLabel: string;
  kastaLabel: string;
  silhouetteName: string;
  description: string;
  defaultSubLabel: string;
  primaryAccent: string;
  secondaryAccent: string;
  surfaceTint: string;
}

export const SPECIAL_CARD_REGISTRY: Record<SpecialCardType, SpecialCardSpec> = {
  black_card: {
    type: "black_card",
    kastaRank: 1,
    name: "Black Card",
    shortLabel: "BLACK CARD",
    kastaLabel: "Kasta #1 Tertinggi",
    silhouetteName: "Sovereign Crown Obsidian",
    description:
      "Kasta tertinggi eksklusif ESPORT SUMBAR. Siluet mahkota oktagonal obsidian karbon dengan hologram spektrum prismatik hitam-emas-crimson.",
    defaultSubLabel: "SOVEREIGN EDITION",
    primaryAccent: "#F4D37E",
    secondaryAccent: "#E11D48",
    surfaceTint: "#050608",
  },
  legends: {
    type: "legends",
    kastaRank: 2,
    name: "Legends",
    shortLabel: "LEGENDS",
    kastaLabel: "Kasta #2",
    silhouetteName: "Twin-Peak Bagonjong Apex",
    description:
      "Kehormatan bagi ikon dan tokoh legendaris esport Ranah Minang. Siluet puncak kembar Bagonjong bersayap dengan hologram aurora ungu-emas.",
    defaultSubLabel: "HALL OF LEGENDS",
    primaryAccent: "#C084FC",
    secondaryAccent: "#F5D06B",
    surfaceTint: "#0E081C",
  },
  pro: {
    type: "pro",
    kastaRank: 3,
    name: "Pro",
    shortLabel: "PRO",
    kastaLabel: "Kasta #3",
    silhouetteName: "Kinetic Aero-Blade Chassis",
    description:
      "Identitas atlet kompetitif pro-tier Sumatera Barat. Siluet aerodinamis bevel 45 derajat dengan rel laser crimson-cyan dan hologram kinetik diagonal.",
    defaultSubLabel: "PRO COMPETITOR",
    primaryAccent: "#FF3B6B",
    secondaryAccent: "#38BDF8",
    surfaceTint: "#08101C",
  },
  official: {
    type: "official",
    kastaRank: 4,
    name: "Official",
    shortLabel: "OFFICIAL",
    kastaLabel: "Kasta #4",
    silhouetteName: "Ceremonial Marawa Credential",
    description:
      "Kartu kredensial resmi pengurus, delegasi, wasit, dan perwakilan terpilih ESPORT SUMBAR. Siluet lencana Marawa dengan gelombang hologram autentik.",
    defaultSubLabel: "OFFICIAL SEAL",
    primaryAccent: "#34D399",
    secondaryAccent: "#E5B94E",
    surfaceTint: "#091414",
  },
  gold_esb: {
    type: "gold_esb",
    kastaRank: 5,
    name: "Gold Esport Sumbar",
    shortLabel: "GOLD ESB",
    kastaLabel: "Kasta #5",
    silhouetteName: "24K Songket Bullion Crest",
    description:
      "Kartu emas kehormatan bermotif Songket Minangkabau 24K. Siluet bingkai juara bertingkat dengan kilau hologram emas sampanye hangat.",
    defaultSubLabel: "GOLD EDITION",
    primaryAccent: "#F6CE63",
    secondaryAccent: "#B45309",
    surfaceTint: "#1C1407",
  },
};

export const ORDERED_SPECIAL_CARDS: readonly SpecialCardSpec[] = SPECIAL_CARD_TYPES.map(
  (t) => SPECIAL_CARD_REGISTRY[t]
);

export function isValidSpecialCardType(value: unknown): value is SpecialCardType {
  return (
    typeof value === "string" &&
    (SPECIAL_CARD_TYPES as readonly string[]).includes(value)
  );
}

export function getSpecialCardMeta(value: unknown): SpecialCardSpec | null {
  if (!isValidSpecialCardType(value)) return null;
  return SPECIAL_CARD_REGISTRY[value];
}

export function sanitizeSpecialCardLabel(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F<>]/g, "").trim();
  if (!cleaned) return null;
  return cleaned.slice(0, 48);
}
