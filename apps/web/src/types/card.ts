import type { SpecialCardType } from "@esport-sumbar/domain";

export type { SpecialCardType };

export type CardEntityType =
  | "player"
  | "coach"
  | "team"
  | "community"
  | "venue"
  | "campus"
  | "school"
  | "organizer";

export type CardRarity = "rookie" | "contender" | "elite" | "legend";

export type CardVerification =
  | "unverified"
  | "regional"
  | "verified"
  | "suspended"
  | "reverify";

export function mapVerificationToCard(status?: string | null): CardVerification {
  if (status === "verified" || status === "prov_verified") return "verified";
  if (status === "suspended") return "suspended";
  if (status === "reverify" || status === "under_review" || status === "submitted" || status === "revision_requested") return "reverify";
  return "unverified";
}

export type CardSize = "sm" | "md" | "lg" | "mobile" | "fluid";

export interface CardAchievement {
  title: string;
  level: "kota" | "provinsi" | "nasional" | "internasional" | "lainnya";
  placement: string;
  year: string;
  isValidated?: boolean;
}

export interface CardTeamHistory {
  teamName: string;
  period: string;
  role: string;
}

export interface TeamRosterMember {
  ign: string;
  role: string;
  avatarUrl?: string;
}

export interface UnifiedCardData {
  // Identifiers
  slug?: string;
  esportId: string; // e.g. ESB-SB-PL-100001 (Format resmi ESPORT SUMBAR V3)
  badgeNumber?: string;
  region: {
    name: string;
    code: string;
  };
  game: string; // Main game / Division game / Specialization game
  gameShort?: string | null; // Live short_name from public.games (e.g. TF, MLBB, CS2)

  // Player / Coach specific
  ign?: string;
  displayName: string;
  avatarUrl?: string;
  role?: string; // Player role (e.g. Roamer) or Coach role (e.g. Head Coach / Tactical Analyst)

  // Connected Ecosystem Affiliations (Team & Community badges shown on Player / Coach cards)
  team?: {
    name: string;
    logoUrl?: string;
    slug?: string;
  };
  communityAffiliation?: {
    name: string;
    logoUrl?: string;
    slug?: string;
  };

  // Coach specific
  certification?: {
    isCertified: boolean;
    name: string;
    issuer: string;
    year?: string;
  };

  // Team specific
  teamName?: string;
  teamTag?: string;
  logoUrl?: string;
  homebase?: string;
  captainOrManager?: {
    name: string;
    role: "Kapten" | "Manajer";
  };
  rosterCount?: {
    current: number;
    max: number;
  };
  rosterMembers?: TeamRosterMember[];
  coachName?: string;

  // Track record & Backside
  achievements?: CardAchievement[];
  history?: CardTeamHistory[]; // Teams played in OR teams coached
  certificationsList?: string[]; // Coach certifications
  joinedAt?: string;
  foundedAt?: string;

  // Community specific
  community?: {
    memberCount?: number;
    activityFrequency?: string;
    focusGames?: string[];
  };

  // Venue specific
  venue?: {
    venueType?: string;
    capacityUnits?: number;
    address?: string;
    isTournamentReady?: boolean;
    facilities?: string[];
  };

  // Campus specific
  campus?: {
    campusName?: string;
    clubName?: string;
    memberCount?: number;
    coachedGames?: string[];
  };

  // School specific
  school?: {
    schoolName?: string;
    educationLevel?: string;
    studentCount?: number;
    coachedGames?: string[];
  };

  // Event Organizer (Entity #8) specific
  organizer?: {
    organizationType?: string;
    totalEvents?: number;
    ratedEvents?: number;
    totalParticipants?: number;
  };

  // Connected ESBR Rating System (Player / Team / Coach / EO)
  rating?: {
    ovr: number;
    esbrPoints: number;
    peakOvr?: number;
    matchesPlayed?: number;
    wins?: number;
    losses?: number;
    draws?: number;
    mvpCount?: number;
    podiumCount?: number;
    isProvisional?: boolean;
    subStats?: Record<string, number>;
  };

  // Exclusive Admin-Granted Holographic Prestige Edition (V10)
  // Visual prestige skin + optional admin label; NEVER modifies numeric match OVR.
  specialCard?: {
    type: SpecialCardType;
    label?: string | null;
    grantedAt?: string | null;
  };
}

export interface CardVariantItem {
  id: string;
  slug?: string;
  type: CardEntityType;
  rarity: CardRarity;
  verification: CardVerification;
  specialCardType?: SpecialCardType | null;
  tagline?: string;
  data: UnifiedCardData;
}

export interface EsportCardProps {
  type?: CardEntityType;
  rarity: CardRarity;
  verification: CardVerification;
  data: UnifiedCardData;
  size?: CardSize;
  interactive?: boolean;
  enableGyroscope?: boolean;
  className?: string;
  initialFlipped?: boolean;
  onClick?: (e: React.MouseEvent) => void;
}
