export type RarityTier = "rookie" | "contender" | "elite" | "legend";

export type TournamentTier =
  | "unrated"
  | "tier_4_community"
  | "tier_3_regional"
  | "tier_2_provincial"
  | "tier_1_national";

export type TournamentEntryType = "solo" | "duo" | "team";

export type TournamentFormat =
  | "single_elimination"
  | "double_elimination"
  | "group_playoff"
  | "round_robin"
  | "swiss"
  | "battle_royale_points";

export type SeriesFormat = "bo1" | "bo3" | "bo5" | "bo7" | "multi_lobby";

export type TournamentMode = "online" | "offline" | "hybrid";

export interface TournamentTierSpec {
  id: TournamentTier;
  label: string;
  shortLabel: string;
  kFactor: number;
  tierWeight: number;
  maxMatchDelta: number;
  performanceCeiling: number;
  maxPillarStep: number;
  requiresVerifiedEo: boolean;
  requiresAdminApproval: boolean;
  podiumBonus: {
    first: number;
    second: number;
    thirdFourth: number;
    mvp: number;
  };
  description: string;
}

export interface CardStatItem {
  code: string;
  label: string;
  value: number;
  weightLabel?: string;
}

/**
 * 4-Pillar Balanced Player Rating Attributes (ESBR V2)
 * OVR = (MEC * 0.40) + (PRF * 0.30) + (MAC * 0.20) + (MNT * 0.10)
 */
export interface PlayerSubAttributes {
  MEC: number; // Mechanic (Bobot 40%)
  PRF: number; // Performance (Bobot 30%)
  MAC: number; // Macro (Bobot 20%)
  MNT: number; // Mentality (Bobot 10%)
}

export interface TeamSubAttributes {
  POW: number; // Active Roster Power (linked to Players)
  SYN: number; // Roster Synergy
  WIN: number; // Competitive Win Rate
  DIS: number; // Tournament Discipline
  EXP: number; // Tournament Volume
  COA: number; // Coaching Support (linked to Coach)
}

export interface CoachSubAttributes {
  TAC: number; // Tactical Draft / Prep
  DEV: number; // Roster Player Rating Growth (ΔOVR)
  WIN: number; // Coached Team Win Rate
  DIS: number; // Discipline & Stability
  EXP: number; // Matches Coached
  LDR: number; // Championship Leadership
}

export interface OrganizerSubAttributes {
  EVT: number; // Events Hosted Score
  RAT: number; // Rated Quality Score
  PRT: number; // Participant Reach Score
  REP: number; // Overall Reputation
}

export interface PlayerRatingState {
  profileId: string;
  esbrPoints: number;
  ovr: number;
  peakOvr: number;
  matchesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  mvpCount: number;
  podiumCount: number;
  isProvisional: boolean;
  subStats: PlayerSubAttributes;
  verificationStatus?: string;
}

export interface OptionalPlayerMatchStats {
  kills?: number;
  deaths?: number;
  assists?: number;
  objectiveScore?: number; // 0 - 100 normalized
  performanceScore?: number; // 1.0 - 10.0 EO analyst score
  isMvp?: boolean;
}

export interface HeadToHeadMatchInput {
  tier: TournamentTier;
  playerState: PlayerRatingState;
  opponentAveragePoints: number;
  outcome: "win" | "loss" | "draw";
  scoreWinner?: number;
  scoreLoser?: number;
  individualStats?: OptionalPlayerMatchStats;
}

export interface PlayerMatchRatingResult {
  previousPoints: number;
  newPoints: number;
  delta: number;
  expectedWinProb: number;
  previousOvr: number;
  newOvr: number;
  newPeakOvr: number;
  newRarityTier: RarityTier;
  isProvisional: boolean;
  subStats: PlayerSubAttributes;
  breakdown: {
    baseMatchDelta: number;
    movMultiplier: number;
    ipiDelta: number;
    tierWeight: number;
    kFactor: number;
  };
}

export interface BattleRoyaleLobbyInput {
  tier: TournamentTier;
  playerState: PlayerRatingState;
  lobbyAveragePoints: number;
  placement: number; // 1 = Winner / WWCD / Booyah
  totalTeamsInLobby: number;
  teamKills?: number;
  individualStats?: OptionalPlayerMatchStats;
}

export interface ConnectedTeamRatingInput {
  teamProfileId: string;
  verificationStatus?: string;
  activeRosterPlayers: Array<{
    profileId: string;
    ovr: number;
    esbrPoints: number;
    matchesPlayed: number;
  }>;
  teamEsbrPoints: number;
  teamMatchesPlayed: number;
  teamWins: number;
  teamPodiums: number;
  sharedRosterMatches: number;
  activeCoachOvr?: number | null;
}

export interface ConnectedTeamRatingResult {
  ovr: number;
  esbrPoints: number;
  rarityTier: RarityTier;
  isProvisional: boolean;
  subStats: TeamSubAttributes;
  rosterAverageOvr: number;
  activeCoreCount: number;
}

export interface ConnectedCoachRatingInput {
  coachProfileId: string;
  verificationStatus?: string;
  coachedTeams: Array<{
    teamProfileId: string;
    teamOvr: number;
    matchesUnderCoach: number;
    winsUnderCoach: number;
    podiumsUnderCoach: number;
    avgRosterOvrGrowth: number; // Average ΔOVR gained by players during tenure
  }>;
  isCertified?: boolean;
}

export interface ConnectedCoachRatingResult {
  ovr: number;
  esbrPoints: number;
  rarityTier: RarityTier;
  isProvisional: boolean;
  subStats: CoachSubAttributes;
  totalMatchesCoached: number;
}

export interface OrganizerReputationInput {
  totalEventsHosted: number;
  completedEvents: number;
  ratedEventsHosted: number;
  totalParticipantsServed: number;
  isVerified: boolean;
}

export interface OrganizerReputationResult {
  ovr: number;
  rarityTier: RarityTier;
  subStats: OrganizerSubAttributes;
}
