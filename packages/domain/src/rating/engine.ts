import type {
  BattleRoyaleLobbyInput,
  CardStatItem,
  CoachSubAttributes,
  ConnectedCoachRatingInput,
  ConnectedCoachRatingResult,
  ConnectedTeamRatingInput,
  ConnectedTeamRatingResult,
  HeadToHeadMatchInput,
  OptionalPlayerMatchStats,
  OrganizerReputationInput,
  OrganizerReputationResult,
  PlayerMatchRatingResult,
  PlayerRatingState,
  PlayerSubAttributes,
  RarityTier,
  TeamSubAttributes,
  TournamentTier,
  TournamentTierSpec,
} from "./types";

/**
 * Baseline constants for ESBR (ESPORT SUMBAR Rating) V1 Engine
 */
export const ESBR_CONSTANTS = {
  INITIAL_POINTS: 1200,
  PROVISIONAL_BASELINE_OVR: 58,
  PROVISIONAL_MIN_MATCHES: 3,
  LEGEND_MIN_MATCHES: 15,
  MIN_OVR: 40,
  MAX_OVR: 99,
  MIN_POINTS: 650,
  MAX_POINTS: 2500,
  CONFIDENCE_TAU: 6,
  INACTIVITY_GRACE_DAYS: 90,
  INACTIVITY_DECAY_PER_30D: 15,
  INACTIVITY_FLOOR_POINTS: 1050,
} as const;

export const TOURNAMENT_TIER_CONFIG: Record<TournamentTier, TournamentTierSpec> = {
  unrated: {
    id: "unrated",
    label: "Komunitas Terbuka (Non-Rated)",
    shortLabel: "Open / Unrated",
    kFactor: 0,
    tierWeight: 0,
    maxMatchDelta: 0,
    requiresVerifiedEo: false,
    requiresAdminApproval: false,
    podiumBonus: { first: 0, second: 0, thirdFourth: 0, mvp: 0 },
    description:
      "Turnamen terbuka tanpa bobot rating resmi (EO belum terverifikasi atau mode latihan/fun match).",
  },
  tier_4_community: {
    id: "tier_4_community",
    label: "Tier 4 - Komunitas / Grassroots",
    shortLabel: "Tier 4 Komunitas",
    kFactor: 20,
    tierWeight: 1.0,
    maxMatchDelta: 24,
    requiresVerifiedEo: true,
    requiresAdminApproval: false,
    podiumBonus: { first: 18, second: 10, thirdFourth: 5, mvp: 12 },
    description:
      "Turnamen komunitas, kampus, sekolah, atau warnet yang diselenggarakan oleh EO terverifikasi.",
  },
  tier_3_regional: {
    id: "tier_3_regional",
    label: "Tier 3 - Regional Kab/Kota",
    shortLabel: "Tier 3 Regional",
    kFactor: 27,
    tierWeight: 1.35,
    maxMatchDelta: 34,
    requiresVerifiedEo: true,
    requiresAdminApproval: false,
    podiumBonus: { first: 24, second: 14, thirdFourth: 7, mvp: 16 },
    description:
      "Kejuaraan tingkat Kota/Kabupaten se-Sumatera Barat oleh EO terverifikasi.",
  },
  tier_2_provincial: {
    id: "tier_2_provincial",
    label: "Tier 2 - Provinsi / Sumbar Major",
    shortLabel: "Tier 2 Provinsi",
    kFactor: 35,
    tierWeight: 1.75,
    maxMatchDelta: 45,
    requiresVerifiedEo: true,
    requiresAdminApproval: true,
    podiumBonus: { first: 32, second: 18, thirdFourth: 9, mvp: 21 },
    description:
      "Kejuaraan skala Provinsi Sumatera Barat yang disetujui secara resmi oleh Admin ESPORT SUMBAR.",
  },
  tier_1_national: {
    id: "tier_1_national",
    label: "Tier 1 - Nasional / Pro Invitational",
    shortLabel: "Tier 1 Pro",
    kFactor: 44,
    tierWeight: 2.2,
    maxMatchDelta: 58,
    requiresVerifiedEo: true,
    requiresAdminApproval: true,
    podiumBonus: { first: 40, second: 22, thirdFourth: 11, mvp: 26 },
    description:
      "Turnamen undangan profesional atau kualifikasi nasional dengan pengesahan langsung Admin.",
  },
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Expected win probability (Elo / Glicko core logistic curve)
 */
export function calculateExpectedScore(ratingA: number, ratingB: number): number {
  const exponent = (ratingB - ratingA) / 400;
  return 1 / (1 + Math.pow(10, exponent));
}

/**
 * Sample confidence factor: prevents 1-win wonders from inflating to 90+ OVR.
 * 0 matches -> 0.00
 * 3 matches -> 0.39
 * 6 matches -> 0.63
 * 15 matches -> 0.92
 */
export function calculateConfidenceFactor(matchesPlayed: number): number {
  const safeMatches = Math.max(0, matchesPlayed);
  return 1 - Math.exp(-safeMatches / ESBR_CONSTANTS.CONFIDENCE_TAU);
}

/**
 * Smooth calibrated mapping from ESBR Rating Points -> OVR (40 - 99)
 * with Bayesian shrinkage toward baseline (58) for low-sample players.
 */
export function pointsToOvr(esbrPoints: number, matchesPlayed: number): number {
  const pts = clamp(esbrPoints, ESBR_CONSTANTS.MIN_POINTS, ESBR_CONSTANTS.MAX_POINTS);

  // Calibrated curve:
  // 800 -> ~50, 1000 -> ~58, 1200 -> 64, 1450 -> 74, 1700 -> 83, 1950 -> 91, 2250+ -> 97-99
  const rawOvr = 64 + ((pts - 1200) / 100) * 3.7;
  const boundedRaw = clamp(rawOvr, ESBR_CONSTANTS.MIN_OVR, ESBR_CONSTANTS.MAX_OVR);

  if (matchesPlayed <= 0) {
    return ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR;
  }

  const confidence = calculateConfidenceFactor(matchesPlayed);
  const weight = 0.45 + 0.55 * confidence;
  const shrunk =
    ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR +
    (boundedRaw - ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR) * weight;

  return Math.round(clamp(shrunk, ESBR_CONSTANTS.MIN_OVR, ESBR_CONSTANTS.MAX_OVR));
}

/**
 * Auto-sync Card Tier (Rookie, Contender, Elite, Legend) from OVR + Verified Gold Gate.
 * Approved Rule A3:
 * - Rookie: OVR 40-64 (or provisional < 3 matches)
 * - Contender: OVR 65-76 (or unverified accounts capped at Contender even if OVR >= 77)
 * - Elite: OVR 77-87 AND verified
 * - Legend: OVR 88-99 AND verified AND matchesPlayed >= 15
 */
export function resolveCardRarityFromOvr(
  ovr: number,
  verificationStatus?: string | null,
  matchesPlayed = 0
): RarityTier {
  const isVerified = verificationStatus === "verified" || verificationStatus === "prov_verified";

  if (matchesPlayed < ESBR_CONSTANTS.PROVISIONAL_MIN_MATCHES || ovr < 65) {
    return "rookie";
  }

  if (ovr >= 88) {
    if (isVerified && matchesPlayed >= ESBR_CONSTANTS.LEGEND_MIN_MATCHES) {
      return "legend";
    }
    return isVerified ? "elite" : "contender";
  }

  if (ovr >= 77) {
    return isVerified ? "elite" : "contender";
  }

  return "contender";
}

/**
 * Compute Individual Performance Index (IPI) modifier from optional EO stats.
 * Returns 0 when EO only inputs match result without individual stats (fair baseline).
 */
export function computeIndividualPerformanceDelta(
  stats?: OptionalPlayerMatchStats
): { ipiDelta: number; kdaRatio: number | null; perfScore: number | null } {
  if (!stats) {
    return { ipiDelta: 0, kdaRatio: null, perfScore: null };
  }

  const hasKda =
    typeof stats.kills === "number" ||
    typeof stats.deaths === "number" ||
    typeof stats.assists === "number";

  const kdaRatio = hasKda
    ? ((stats.kills ?? 0) + (stats.assists ?? 0) * 0.7) / Math.max(1, stats.deaths ?? 1)
    : null;

  let derivedPerf = stats.performanceScore ?? null;
  if (derivedPerf === null && kdaRatio !== null) {
    // Map KDA ~1.0 -> 5.0, ~2.5 -> 6.5, ~4.0 -> 8.0, ~6.0+ -> 9.2
    derivedPerf = clamp(4.2 + Math.log2(kdaRatio + 1) * 1.9, 2.0, 9.8);
  }
  if (derivedPerf === null && typeof stats.objectiveScore === "number") {
    derivedPerf = clamp(3.0 + (stats.objectiveScore / 100) * 6.5, 2.0, 9.8);
  }

  let delta = 0;
  if (derivedPerf !== null) {
    delta += clamp((derivedPerf - 6.0) * 2.5, -8, 10);
  }
  if (stats.isMvp) {
    delta += 6;
  }

  return {
    ipiDelta: Math.round(delta * 10) / 10,
    kdaRatio,
    perfScore: derivedPerf,
  };
}

/**
 * Update the 6 EA FC Player Sub-Attributes using exponential moving average (EMA)
 * so ratings feel responsive yet stable against noisy single matches.
 */
export function updatePlayerSubStats(
  current: PlayerSubAttributes,
  newOvr: number,
  matchesPlayed: number,
  wins: number,
  outcome: "win" | "loss" | "draw",
  stats?: OptionalPlayerMatchStats
): PlayerSubAttributes {
  const alpha = matchesPlayed <= 5 ? 0.35 : 0.2;
  const winRate = matchesPlayed > 0 ? wins / matchesPlayed : 0.5;
  const { kdaRatio, perfScore } = computeIndividualPerformanceDelta(stats);

  // Target values derived from match + optional telemetry
  const perfTarget = perfScore !== null ? clamp(42 + perfScore * 5.6, 40, 99) : newOvr;
  const kdaTarget =
    kdaRatio !== null ? clamp(48 + Math.log2(kdaRatio + 1) * 15, 40, 99) : perfTarget;
  const objTarget =
    typeof stats?.objectiveScore === "number"
      ? clamp(40 + stats.objectiveScore * 0.58, 40, 99)
      : outcome === "win"
      ? clamp(newOvr + 2, 40, 99)
      : clamp(newOvr - 2, 40, 99);

  const conTarget = clamp(Math.round(45 + winRate * 46 + Math.min(8, matchesPlayed * 0.3)), 40, 99);
  const expTarget = clamp(Math.round(44 + Math.min(54, Math.log2(matchesPlayed + 1) * 10.5)), 40, 99);
  const twrTarget =
    typeof stats?.assists === "number"
      ? clamp(50 + Math.min(48, stats.assists * 3.8 + (outcome === "win" ? 8 : 0)), 40, 99)
      : clamp(Math.round(newOvr * 0.75 + conTarget * 0.25), 40, 99);

  const blend = (prev: number, target: number) =>
    Math.round(clamp(prev * (1 - alpha) + target * alpha, ESBR_CONSTANTS.MIN_OVR, ESBR_CONSTANTS.MAX_OVR));

  return {
    MEC: blend(current.MEC, Math.round(perfTarget * 0.5 + kdaTarget * 0.5)),
    IMP: blend(current.IMP, stats?.isMvp ? clamp(kdaTarget + 4, 40, 99) : kdaTarget),
    OBJ: blend(current.OBJ, objTarget),
    CON: blend(current.CON, conTarget),
    EXP: Math.max(current.EXP, expTarget),
    TWR: blend(current.TWR, twrTarget),
  };
}

/**
 * Calculate Player Rating update for a Head-to-Head match (MOBA, FPS, Fighting, Sports).
 */
export function computeHeadToHeadMatchRating(
  input: HeadToHeadMatchInput
): PlayerMatchRatingResult {
  const spec = TOURNAMENT_TIER_CONFIG[input.tier] ?? TOURNAMENT_TIER_CONFIG.unrated;
  const prev = input.playerState;

  if (spec.kFactor === 0) {
    return {
      previousPoints: prev.esbrPoints,
      newPoints: prev.esbrPoints,
      delta: 0,
      expectedWinProb: calculateExpectedScore(prev.esbrPoints, input.opponentAveragePoints),
      previousOvr: prev.ovr,
      newOvr: prev.ovr,
      newPeakOvr: prev.peakOvr,
      newRarityTier: resolveCardRarityFromOvr(
        prev.ovr,
        prev.verificationStatus,
        prev.matchesPlayed
      ),
      isProvisional: prev.matchesPlayed < ESBR_CONSTANTS.PROVISIONAL_MIN_MATCHES,
      subStats: prev.subStats,
      breakdown: {
        baseMatchDelta: 0,
        movMultiplier: 1,
        ipiDelta: 0,
        tierWeight: 0,
        kFactor: 0,
      },
    };
  }

  const expected = calculateExpectedScore(prev.esbrPoints, input.opponentAveragePoints);
  const actualScore = input.outcome === "win" ? 1 : input.outcome === "draw" ? 0.5 : 0;

  const scoreDiff =
    typeof input.scoreWinner === "number" && typeof input.scoreLoser === "number"
      ? Math.max(1, Math.abs(input.scoreWinner - input.scoreLoser))
      : 1;
  const movMultiplier =
    input.outcome === "draw" ? 1.0 : clamp(1 + 0.12 * (scoreDiff - 1), 1.0, 1.3);

  const baseMatchDelta = spec.kFactor * movMultiplier * (actualScore - expected);
  const { ipiDelta } = computeIndividualPerformanceDelta(input.individualStats);

  // Scale IPI modestly by tier weight so low-tier stat padding cannot overpower high-tier wins
  const weightedIpi = ipiDelta * clamp(spec.tierWeight * 0.75, 0.75, 1.4);
  const totalDelta = Math.round(
    clamp(baseMatchDelta + weightedIpi, -spec.maxMatchDelta, spec.maxMatchDelta)
  );

  const newPoints = clamp(
    prev.esbrPoints + totalDelta,
    ESBR_CONSTANTS.MIN_POINTS,
    ESBR_CONSTANTS.MAX_POINTS
  );
  const newMatches = prev.matchesPlayed + 1;
  const newWins = prev.wins + (input.outcome === "win" ? 1 : 0);
  const newOvr = pointsToOvr(newPoints, newMatches);
  const newPeakOvr = Math.max(prev.peakOvr, newOvr);
  const subStats = updatePlayerSubStats(
    prev.subStats,
    newOvr,
    newMatches,
    newWins,
    input.outcome,
    input.individualStats
  );

  return {
    previousPoints: prev.esbrPoints,
    newPoints,
    delta: newPoints - prev.esbrPoints,
    expectedWinProb: Math.round(expected * 1000) / 1000,
    previousOvr: prev.ovr,
    newOvr,
    newPeakOvr,
    newRarityTier: resolveCardRarityFromOvr(newOvr, prev.verificationStatus, newMatches),
    isProvisional: newMatches < ESBR_CONSTANTS.PROVISIONAL_MIN_MATCHES,
    subStats,
    breakdown: {
      baseMatchDelta: Math.round(baseMatchDelta * 10) / 10,
      movMultiplier: Math.round(movMultiplier * 100) / 100,
      ipiDelta: Math.round(weightedIpi * 10) / 10,
      tierWeight: spec.tierWeight,
      kFactor: spec.kFactor,
    },
  };
}

/**
 * Calculate Player Rating update for Battle Royale multi-team lobbies (PUBG Mobile, Free Fire, etc.).
 */
export function computeBattleRoyaleLobbyRating(
  input: BattleRoyaleLobbyInput
): PlayerMatchRatingResult {
  const spec = TOURNAMENT_TIER_CONFIG[input.tier] ?? TOURNAMENT_TIER_CONFIG.unrated;
  const prev = input.playerState;
  const totalTeams = Math.max(2, input.totalTeamsInLobby);
  const safePlacement = clamp(input.placement, 1, totalTeams);

  if (spec.kFactor === 0) {
    return {
      previousPoints: prev.esbrPoints,
      newPoints: prev.esbrPoints,
      delta: 0,
      expectedWinProb: calculateExpectedScore(prev.esbrPoints, input.lobbyAveragePoints),
      previousOvr: prev.ovr,
      newOvr: prev.ovr,
      newPeakOvr: prev.peakOvr,
      newRarityTier: resolveCardRarityFromOvr(
        prev.ovr,
        prev.verificationStatus,
        prev.matchesPlayed
      ),
      isProvisional: prev.matchesPlayed < ESBR_CONSTANTS.PROVISIONAL_MIN_MATCHES,
      subStats: prev.subStats,
      breakdown: {
        baseMatchDelta: 0,
        movMultiplier: 1,
        ipiDelta: 0,
        tierWeight: 0,
        kFactor: 0,
      },
    };
  }

  // Normalized placement score in [0, 1]: 1st -> 1.0, middle -> 0.5, last -> 0.0
  const placementScore = (totalTeams - safePlacement) / (totalTeams - 1);
  // Subtle kill bonus up to +0.15 normalized score
  const killBonusScore = clamp((input.teamKills ?? 0) * 0.015, 0, 0.15);
  const actualScore = clamp(placementScore * 0.85 + killBonusScore, 0, 1);

  const expected = calculateExpectedScore(prev.esbrPoints, input.lobbyAveragePoints);
  const baseMatchDelta = spec.kFactor * (actualScore - expected);
  const { ipiDelta } = computeIndividualPerformanceDelta(input.individualStats);
  const weightedIpi = ipiDelta * clamp(spec.tierWeight * 0.75, 0.75, 1.4);

  const totalDelta = Math.round(
    clamp(baseMatchDelta + weightedIpi, -spec.maxMatchDelta, spec.maxMatchDelta)
  );
  const newPoints = clamp(
    prev.esbrPoints + totalDelta,
    ESBR_CONSTANTS.MIN_POINTS,
    ESBR_CONSTANTS.MAX_POINTS
  );
  const newMatches = prev.matchesPlayed + 1;
  const isTopQuarter = safePlacement <= Math.max(1, Math.ceil(totalTeams * 0.25));
  const newWins = prev.wins + (isTopQuarter ? 1 : 0);
  const newOvr = pointsToOvr(newPoints, newMatches);
  const newPeakOvr = Math.max(prev.peakOvr, newOvr);
  const subStats = updatePlayerSubStats(
    prev.subStats,
    newOvr,
    newMatches,
    newWins,
    isTopQuarter ? "win" : "loss",
    input.individualStats
  );

  return {
    previousPoints: prev.esbrPoints,
    newPoints,
    delta: newPoints - prev.esbrPoints,
    expectedWinProb: Math.round(expected * 1000) / 1000,
    previousOvr: prev.ovr,
    newOvr,
    newPeakOvr,
    newRarityTier: resolveCardRarityFromOvr(newOvr, prev.verificationStatus, newMatches),
    isProvisional: newMatches < ESBR_CONSTANTS.PROVISIONAL_MIN_MATCHES,
    subStats,
    breakdown: {
      baseMatchDelta: Math.round(baseMatchDelta * 10) / 10,
      movMultiplier: 1,
      ipiDelta: Math.round(weightedIpi * 10) / 10,
      tierWeight: spec.tierWeight,
      kFactor: spec.kFactor,
    },
  };
}

/**
 * Tournament Podium & MVP Bonus points scaled by tournament tier.
 */
export function computePodiumBonusPoints(
  tier: TournamentTier,
  placement: number,
  isTournamentMvp = false
): number {
  const spec = TOURNAMENT_TIER_CONFIG[tier];
  if (!spec || spec.tierWeight === 0) return 0;

  let bonus = 0;
  if (placement === 1) bonus += spec.podiumBonus.first;
  else if (placement === 2) bonus += spec.podiumBonus.second;
  else if (placement === 3 || placement === 4) bonus += spec.podiumBonus.thirdFourth;

  if (isTournamentMvp) {
    bonus += spec.podiumBonus.mvp;
  }

  return bonus;
}

/**
 * Gentle inactivity decay after 90 days without an official rated match.
 */
export function applyInactivityDecay(
  esbrPoints: number,
  daysSinceLastMatch: number
): { newPoints: number; decayedBy: number } {
  if (daysSinceLastMatch <= ESBR_CONSTANTS.INACTIVITY_GRACE_DAYS) {
    return { newPoints: esbrPoints, decayedBy: 0 };
  }
  const overdueDays = daysSinceLastMatch - ESBR_CONSTANTS.INACTIVITY_GRACE_DAYS;
  const periods = Math.floor(overdueDays / 30);
  if (periods <= 0 || esbrPoints <= ESBR_CONSTANTS.INACTIVITY_FLOOR_POINTS) {
    return { newPoints: esbrPoints, decayedBy: 0 };
  }

  const rawDecay = periods * ESBR_CONSTANTS.INACTIVITY_DECAY_PER_30D;
  const newPoints = Math.max(ESBR_CONSTANTS.INACTIVITY_FLOOR_POINTS, esbrPoints - rawDecay);
  return {
    newPoints,
    decayedBy: esbrPoints - newPoints,
  };
}

/**
 * CONNECTED TEAM RATING ENGINE
 * Team OVR is mathematically linked to the active registered roster's Player Ratings!
 * Formula:
 * - Roster Core Power (65%): Top-5 active roster players weighted average (with small incomplete-roster penalty if < 3 players)
 * - Competitive Team Record (20%): Team ESBR match points & verified podiums
 * - Roster Synergy & Coaching (15%): Shared matches + active Coach OVR tactical impact
 */
export function computeConnectedTeamRating(
  input: ConnectedTeamRatingInput
): ConnectedTeamRatingResult {
  const sortedPlayers = [...input.activeRosterPlayers].sort((a, b) => b.ovr - a.ovr);
  const corePlayers = sortedPlayers.slice(0, 5);
  const activeCoreCount = corePlayers.length;

  // Weighted average of core roster (top players carry slightly higher impact)
  let rosterAvgOvr = ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR;
  let rosterAvgPoints = ESBR_CONSTANTS.INITIAL_POINTS;

  if (activeCoreCount > 0) {
    const weights = [1.15, 1.1, 1.0, 0.95, 0.9];
    let weightSum = 0;
    let ovrSum = 0;
    let ptsSum = 0;
    corePlayers.forEach((p, idx) => {
      const w = weights[idx] ?? 0.9;
      weightSum += w;
      ovrSum += p.ovr * w;
      ptsSum += p.esbrPoints * w;
    });
    rosterAvgOvr = ovrSum / weightSum;
    rosterAvgPoints = ptsSum / weightSum;
  }

  // Incomplete roster penalty: teams with < 3 active players get modest cap so solo teams can't game team rankings
  const rosterCompletenessPenalty =
    activeCoreCount === 0 ? -8 : activeCoreCount === 1 ? -5 : activeCoreCount === 2 ? -2.5 : 0;

  const powStat = Math.round(
    clamp(rosterAvgOvr + rosterCompletenessPenalty, ESBR_CONSTANTS.MIN_OVR, ESBR_CONSTANTS.MAX_OVR)
  );

  // Team competitive performance score
  const teamWinRate =
    input.teamMatchesPlayed > 0 ? input.teamWins / input.teamMatchesPlayed : 0.5;
  const teamRecordOvr = pointsToOvr(input.teamEsbrPoints, input.teamMatchesPlayed);
  const podiumBoost = Math.min(6, input.teamPodiums * 2);
  const winStat = Math.round(
    clamp(teamRecordOvr * 0.65 + (45 + teamWinRate * 48) * 0.35 + podiumBoost, 40, 99)
  );

  // Roster Synergy & Active Coach Support
  const synBonus = Math.min(18, input.sharedRosterMatches * 1.4);
  const synStat = Math.round(
    clamp(50 + synBonus + (activeCoreCount >= 5 ? 8 : activeCoreCount * 1.5), 40, 99)
  );

  const coaStat = input.activeCoachOvr
    ? Math.round(clamp(input.activeCoachOvr, 40, 99))
    : Math.round(clamp(52 + Math.min(12, input.teamMatchesPlayed * 0.6), 40, 72));

  const disStat = Math.round(
    clamp(54 + (input.verificationStatus === "verified" ? 10 : 0) + Math.min(24, input.sharedRosterMatches * 1.2), 40, 99)
  );
  const expStat = Math.round(
    clamp(44 + Math.min(54, Math.log2(input.teamMatchesPlayed + 1) * 10.5), 40, 99)
  );

  const combinedOvr = Math.round(
    clamp(
      powStat * 0.65 + winStat * 0.2 + (synStat * 0.6 + coaStat * 0.4) * 0.15,
      ESBR_CONSTANTS.MIN_OVR,
      ESBR_CONSTANTS.MAX_OVR
    )
  );

  const combinedPoints = Math.round(
    clamp(
      rosterAvgPoints * 0.65 + input.teamEsbrPoints * 0.35 + podiumBoost * 8,
      ESBR_CONSTANTS.MIN_POINTS,
      ESBR_CONSTANTS.MAX_POINTS
    )
  );

  const totalRosterMatches = corePlayers.reduce((sum, p) => sum + p.matchesPlayed, 0);
  const effectiveMatches = Math.max(input.teamMatchesPlayed, Math.floor(totalRosterMatches / 3));

  const subStats: TeamSubAttributes = {
    POW: powStat,
    SYN: synStat,
    WIN: winStat,
    DIS: disStat,
    EXP: expStat,
    COA: coaStat,
  };

  return {
    ovr: combinedOvr,
    esbrPoints: combinedPoints,
    rarityTier: resolveCardRarityFromOvr(combinedOvr, input.verificationStatus, effectiveMatches),
    isProvisional: effectiveMatches < ESBR_CONSTANTS.PROVISIONAL_MIN_MATCHES && activeCoreCount === 0,
    subStats,
    rosterAverageOvr: Math.round(rosterAvgOvr * 10) / 10,
    activeCoreCount,
  };
}

/**
 * CONNECTED COACH RATING ENGINE
 * Coach OVR is mathematically linked to coached teams' win performance & roster player ΔOVR growth!
 * Formula:
 * - Coached Team Win & Tier Performance (40%)
 * - Roster Player Rating Growth ΔOVR (35%)
 * - Championship Podiums Led (15%)
 * - Experience & Coaching Discipline (10%)
 */
export function computeConnectedCoachRating(
  input: ConnectedCoachRatingInput
): ConnectedCoachRatingResult {
  const totalMatches = input.coachedTeams.reduce((s, t) => s + t.matchesUnderCoach, 0);
  const totalWins = input.coachedTeams.reduce((s, t) => s + t.winsUnderCoach, 0);
  const totalPodiums = input.coachedTeams.reduce((s, t) => s + t.podiumsUnderCoach, 0);

  if (input.coachedTeams.length === 0 || totalMatches === 0) {
    const baseOvr = input.isCertified ? 62 : ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR;
    return {
      ovr: baseOvr,
      esbrPoints: input.isCertified ? 1240 : ESBR_CONSTANTS.INITIAL_POINTS,
      rarityTier: "rookie",
      isProvisional: true,
      totalMatchesCoached: 0,
      subStats: {
        TAC: baseOvr + 2,
        DEV: baseOvr,
        WIN: baseOvr - 2,
        DIS: input.isCertified ? 66 : 58,
        EXP: 46,
        LDR: baseOvr,
      },
    };
  }

  const winRate = totalWins / Math.max(1, totalMatches);
  const weightedTeamOvr =
    input.coachedTeams.reduce((s, t) => s + t.teamOvr * Math.max(1, t.matchesUnderCoach), 0) /
    Math.max(1, totalMatches);

  const avgGrowth =
    input.coachedTeams.reduce((s, t) => s + t.avgRosterOvrGrowth * Math.max(1, t.matchesUnderCoach), 0) /
    Math.max(1, totalMatches);

  const winStat = Math.round(clamp(42 + winRate * 48 + (weightedTeamOvr - 64) * 0.35, 40, 99));
  // Player development: +0 ΔOVR -> 62, +5 ΔOVR -> 78, +10 ΔOVR -> 92
  const devStat = Math.round(clamp(62 + avgGrowth * 3.1, 40, 99));
  const ldrStat = Math.round(
    clamp(56 + Math.min(34, totalPodiums * 7.5) + (input.isCertified ? 5 : 0), 40, 99)
  );
  const expStat = Math.round(clamp(44 + Math.min(54, Math.log2(totalMatches + 1) * 10.5), 40, 99));
  const tacStat = Math.round(clamp(winStat * 0.55 + weightedTeamOvr * 0.45, 40, 99));
  const disStat = Math.round(
    clamp(58 + (input.isCertified ? 8 : 0) + (input.verificationStatus === "verified" ? 6 : 0) + Math.min(20, totalMatches * 0.8), 40, 99)
  );

  const rawOvr =
    winStat * 0.4 + devStat * 0.35 + ldrStat * 0.15 + ((expStat + disStat) / 2) * 0.1;

  const confidence = calculateConfidenceFactor(totalMatches);
  const weight = 0.5 + 0.5 * confidence;
  const ovr = Math.round(
    clamp(
      ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR +
        (rawOvr - ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR) * weight,
      ESBR_CONSTANTS.MIN_OVR,
      ESBR_CONSTANTS.MAX_OVR
    )
  );

  const esbrPoints = Math.round(clamp(1200 + (ovr - 64) * 27, 800, 2400));

  const subStats: CoachSubAttributes = {
    TAC: tacStat,
    DEV: devStat,
    WIN: winStat,
    DIS: disStat,
    EXP: expStat,
    LDR: ldrStat,
  };

  return {
    ovr,
    esbrPoints,
    rarityTier: resolveCardRarityFromOvr(ovr, input.verificationStatus, totalMatches),
    isProvisional: totalMatches < ESBR_CONSTANTS.PROVISIONAL_MIN_MATCHES,
    subStats,
    totalMatchesCoached: totalMatches,
  };
}

/**
 * EVENT ORGANIZER (EO) REPUTATION & CAPABILITY RATING
 */
export function computeOrganizerReputation(
  input: OrganizerReputationInput
): OrganizerReputationResult {
  const completionRate =
    input.totalEventsHosted > 0 ? input.completedEvents / input.totalEventsHosted : 0;

  const evtScore = Math.round(
    clamp(50 + Math.min(48, Math.log2(input.totalEventsHosted + 1) * 11.5), 45, 99)
  );
  const ratScore = Math.round(
    clamp(
      (input.isVerified ? 68 : 48) + Math.min(30, input.ratedEventsHosted * 4.5),
      45,
      99
    )
  );
  const prtScore = Math.round(
    clamp(48 + Math.min(50, Math.log2(input.totalParticipantsServed + 1) * 6.5), 45, 99)
  );
  const repScore = Math.round(
    clamp(
      (input.isVerified ? 66 : 52) + completionRate * 22 + Math.min(11, input.completedEvents * 1.5),
      45,
      99
    )
  );

  const ovr = Math.round(
    clamp(evtScore * 0.25 + ratScore * 0.3 + prtScore * 0.2 + repScore * 0.25, 50, 99)
  );

  const rarityTier: RarityTier =
    !input.isVerified
      ? "rookie"
      : ovr >= 88 && input.completedEvents >= 8
      ? "legend"
      : ovr >= 77 && input.completedEvents >= 3
      ? "elite"
      : ovr >= 65
      ? "contender"
      : "rookie";

  return {
    ovr,
    rarityTier,
    subStats: {
      EVT: evtScore,
      RAT: ratScore,
      PRT: prtScore,
      REP: repScore,
    },
  };
}

/**
 * Helper to format any entity's sub-stats into an ordered 6-stat or 4-stat collector card grid.
 */
export function formatStatsForCard(
  entityType: string,
  subStats?: Record<string, number> | null,
  fallbackOvr = 58
): CardStatItem[] {
  const safe = (key: string, offset = 0) => {
    const val = subStats?.[key];
    if (typeof val === "number" && Number.isFinite(val)) {
      return Math.round(clamp(val, 40, 99));
    }
    return Math.round(clamp(fallbackOvr + offset, 40, 99));
  };

  if (entityType === "team") {
    return [
      { code: "POW", label: "Roster Power", value: safe("POW", 0) },
      { code: "SYN", label: "Synergy", value: safe("SYN", -1) },
      { code: "WIN", label: "Win Rate", value: safe("WIN", 0) },
      { code: "DIS", label: "Discipline", value: safe("DIS", 1) },
      { code: "EXP", label: "Experience", value: safe("EXP", -3) },
      { code: "COA", label: "Coaching", value: safe("COA", -2) },
    ];
  }

  if (entityType === "coach") {
    return [
      { code: "TAC", label: "Tactics", value: safe("TAC", 2) },
      { code: "DEV", label: "Player Dev", value: safe("DEV", 0) },
      { code: "WIN", label: "Team Win", value: safe("WIN", -1) },
      { code: "DIS", label: "Discipline", value: safe("DIS", 2) },
      { code: "EXP", label: "Experience", value: safe("EXP", -3) },
      { code: "LDR", label: "Leadership", value: safe("LDR", 1) },
    ];
  }

  if (entityType === "organizer") {
    return [
      { code: "EVT", label: "Event", value: safe("EVT", 0) },
      { code: "RAT", label: "Rated", value: safe("RAT", 0) },
      { code: "PRT", label: "Peserta", value: safe("PRT", -2) },
      { code: "REP", label: "Reputasi", value: safe("REP", 2) },
    ];
  }

  // Default: Player 6-Stat Collector Grid
  return [
    { code: "MEC", label: "Mechanics", value: safe("MEC", 1) },
    { code: "IMP", label: "Impact", value: safe("IMP", 0) },
    { code: "OBJ", label: "Objective", value: safe("OBJ", -1) },
    { code: "CON", label: "Consistency", value: safe("CON", 0) },
    { code: "EXP", label: "Experience", value: safe("EXP", -4) },
    { code: "TWR", label: "Teamwork", value: safe("TWR", 1) },
  ];
}

export function createInitialPlayerRatingState(
  profileId: string,
  verificationStatus?: string
): PlayerRatingState {
  const base = ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR;
  return {
    profileId,
    esbrPoints: ESBR_CONSTANTS.INITIAL_POINTS,
    ovr: base,
    peakOvr: base,
    matchesPlayed: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    mvpCount: 0,
    podiumCount: 0,
    isProvisional: true,
    verificationStatus,
    subStats: {
      MEC: base,
      IMP: base,
      OBJ: base,
      CON: base,
      EXP: 48,
      TWR: base,
    },
  };
}
