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
 * Official 4-Pillar OVR Weights (ESBR V2)
 * OVR = (MEC * 0.40) + (PRF * 0.30) + (MAC * 0.20) + (MNT * 0.10)
 */
export const PLAYER_OVR_WEIGHTS = {
  MEC: 0.4,
  PRF: 0.3,
  MAC: 0.2,
  MNT: 0.1,
} as const;

/**
 * Baseline constants for ESBR (ESPORT SUMBAR Rating) V2 Engine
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
    performanceCeiling: 58,
    maxPillarStep: 0,
    requiresVerifiedEo: false,
    requiresAdminApproval: false,
    podiumBonus: { first: 0, second: 0, thirdFourth: 0, mvp: 0 },
    description:
      "Turnamen terbuka tanpa bobot rating resmi (mode latihan, fun match, atau belum disahkan rated).",
  },
  tier_4_community: {
    id: "tier_4_community",
    label: "Tier 4 - Komunitas / Grassroots",
    shortLabel: "Tier 4 Komunitas",
    kFactor: 20,
    tierWeight: 1.0,
    maxMatchDelta: 20,
    performanceCeiling: 78,
    maxPillarStep: 2,
    requiresVerifiedEo: true,
    requiresAdminApproval: false,
    podiumBonus: { first: 18, second: 10, thirdFourth: 5, mvp: 12 },
    description:
      "Turnamen komunitas, kampus, sekolah, atau warnet oleh EO terverifikasi atau disahkan Admin.",
  },
  tier_3_regional: {
    id: "tier_3_regional",
    label: "Tier 3 - Regional Kab/Kota",
    shortLabel: "Tier 3 Regional",
    kFactor: 27,
    tierWeight: 1.35,
    maxMatchDelta: 26,
    performanceCeiling: 85,
    maxPillarStep: 2,
    requiresVerifiedEo: true,
    requiresAdminApproval: false,
    podiumBonus: { first: 24, second: 14, thirdFourth: 7, mvp: 16 },
    description:
      "Kejuaraan tingkat Kota/Kabupaten se-Sumatera Barat oleh EO terverifikasi atau disahkan Admin.",
  },
  tier_2_provincial: {
    id: "tier_2_provincial",
    label: "Tier 2 - Provinsi / Sumbar Major",
    shortLabel: "Tier 2 Provinsi",
    kFactor: 35,
    tierWeight: 1.75,
    maxMatchDelta: 34,
    performanceCeiling: 92,
    maxPillarStep: 3,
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
    maxMatchDelta: 42,
    performanceCeiling: 99,
    maxPillarStep: 3,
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
 * Exact Official 4-Pillar Player OVR Formula:
 * OVR = round((MEC * 0.40) + (PRF * 0.30) + (MAC * 0.20) + (MNT * 0.10))
 */
export function computePlayerOvrFromFourPillars(sub: PlayerSubAttributes): number {
  const weighted =
    sub.MEC * PLAYER_OVR_WEIGHTS.MEC +
    sub.PRF * PLAYER_OVR_WEIGHTS.PRF +
    sub.MAC * PLAYER_OVR_WEIGHTS.MAC +
    sub.MNT * PLAYER_OVR_WEIGHTS.MNT;
  return Math.round(clamp(weighted, ESBR_CONSTANTS.MIN_OVR, ESBR_CONSTANTS.MAX_OVR));
}

/**
 * Safely normalizes legacy 6-stat or partial JSONB sub_stats into the official 4-pillar format.
 */
export function normalizePlayerSubAttributes(
  raw?: Partial<Record<string, number>> | PlayerSubAttributes | null,
  fallbackOvr: number = ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR
): PlayerSubAttributes {
  const base = Math.round(clamp(fallbackOvr, ESBR_CONSTANTS.MIN_OVR, ESBR_CONSTANTS.MAX_OVR));
  if (!raw || typeof raw !== "object") {
    return { MEC: base, PRF: base, MAC: base, MNT: base };
  }
  const map = raw as Record<string, unknown>;

  const pick = (v: unknown): number | null =>
    typeof v === "number" && Number.isFinite(v) ? clamp(v, ESBR_CONSTANTS.MIN_OVR, ESBR_CONSTANTS.MAX_OVR) : null;

  const mec = pick(map.MEC) ?? base;
  const prf = pick(map.PRF) ?? pick(map.IMP) ?? base;

  const legacyObj = pick(map.OBJ);
  const legacyTwr = pick(map.TWR);
  const mac =
    pick(map.MAC) ??
    (legacyObj !== null && legacyTwr !== null
      ? (legacyObj + legacyTwr) / 2
      : legacyObj ?? legacyTwr ?? base);

  const legacyCon = pick(map.CON);
  const legacyExp = pick(map.EXP);
  const mnt =
    pick(map.MNT) ??
    (legacyCon !== null && legacyExp !== null
      ? (legacyCon + legacyExp) / 2
      : legacyCon ?? legacyExp ?? base);

  return {
    MEC: Math.round(clamp(mec, ESBR_CONSTANTS.MIN_OVR, ESBR_CONSTANTS.MAX_OVR)),
    PRF: Math.round(clamp(prf, ESBR_CONSTANTS.MIN_OVR, ESBR_CONSTANTS.MAX_OVR)),
    MAC: Math.round(clamp(mac, ESBR_CONSTANTS.MIN_OVR, ESBR_CONSTANTS.MAX_OVR)),
    MNT: Math.round(clamp(mnt, ESBR_CONSTANTS.MIN_OVR, ESBR_CONSTANTS.MAX_OVR)),
  };
}

/**
 * Informational win probability curve (never used to subtract/drop player OVR).
 */
export function calculateExpectedScore(ratingA: number, ratingB: number): number {
  const exponent = (ratingB - ratingA) / 400;
  return 1 / (1 + Math.pow(10, exponent));
}

/**
 * Sample confidence factor: prevents 1-win wonders from inflating to 90+ OVR.
 */
export function calculateConfidenceFactor(matchesPlayed: number): number {
  const safeMatches = Math.max(0, matchesPlayed);
  return 1 - Math.exp(-safeMatches / ESBR_CONSTANTS.CONFIDENCE_TAU);
}

/**
 * Smooth calibrated mapping from ESBR Rating Points -> OVR (40 - 99)
 * Used for Team/Coach helpers and provisional reference calibration.
 */
export function pointsToOvr(esbrPoints: number, matchesPlayed: number): number {
  const pts = clamp(esbrPoints, ESBR_CONSTANTS.MIN_POINTS, ESBR_CONSTANTS.MAX_POINTS);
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
 * Compute Individual Performance telemetry from optional EO stats.
 * Returns neutral 0 when EO only inputs match result without individual stats.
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
    derivedPerf = clamp(4.4 + Math.log2(kdaRatio + 1) * 1.85, 2.5, 9.8);
  }
  if (derivedPerf === null && typeof stats.objectiveScore === "number") {
    derivedPerf = clamp(3.5 + (stats.objectiveScore / 100) * 6.0, 2.5, 9.8);
  }

  let delta = 0;
  if (derivedPerf !== null) {
    // Non-punitive: exceptional play adds modest recognition without crashing rating on bad games
    delta += clamp((derivedPerf - 5.5) * 1.6, 0, 8);
  }
  if (stats.isMvp) {
    delta += 4;
  }

  return {
    ipiDelta: Math.round(delta * 10) / 10,
    kdaRatio,
    perfScore: derivedPerf,
  };
}

/**
 * Balanced Event-Performance 4-Pillar Update (Anti-Drop, Anti-Spike, Zero Opponent Penalty)
 * - Playing 1 game or losing NEVER drops a player's pillar or OVR below previous value.
 * - Winning adjusts each pillar smoothly toward the event performance target with a strict
 *   per-match step cap so progression stays steady and balanced without sudden spikes.
 */
export function updatePlayerSubStats(
  currentRaw: PlayerSubAttributes | Record<string, number>,
  _referenceOvr: number,
  matchesPlayed: number,
  wins: number,
  outcome: "win" | "loss" | "draw",
  stats?: OptionalPlayerMatchStats,
  tier: TournamentTier = "tier_4_community",
  eventScoreOverride?: number
): PlayerSubAttributes {
  const spec = TOURNAMENT_TIER_CONFIG[tier] ?? TOURNAMENT_TIER_CONFIG.tier_4_community;
  const current = normalizePlayerSubAttributes(
    currentRaw as Record<string, number>,
    _referenceOvr || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR
  );

  if (spec.tierWeight === 0) {
    return current;
  }

  const ceiling = spec.performanceCeiling;
  const maxStep = spec.maxPillarStep;
  const eventScore =
    typeof eventScoreOverride === "number"
      ? clamp(eventScoreOverride, 0, 1)
      : outcome === "win"
      ? 0.85
      : outcome === "draw"
      ? 0.55
      : 0.3;

  const { kdaRatio, perfScore } = computeIndividualPerformanceDelta(stats);
  const winRate = matchesPlayed > 0 ? wins / matchesPlayed : 0.5;

  // Base event target scaled smoothly by tier ceiling & actual event performance (NOT opponent rating!)
  const baseEventTarget = clamp(
    56 + (ceiling - 56) * (0.45 + 0.55 * eventScore),
    ESBR_CONSTANTS.MIN_OVR,
    ceiling
  );

  // 1. Mechanic (40%): KDA / combat efficiency / event baseline
  const kdaTarget =
    kdaRatio !== null
      ? clamp(54 + Math.log2(kdaRatio + 1) * 14.5, ESBR_CONSTANTS.MIN_OVR, ceiling)
      : null;
  const perfMapped =
    perfScore !== null
      ? clamp(48 + perfScore * 5.1, ESBR_CONSTANTS.MIN_OVR, ceiling)
      : null;

  const mecTarget =
    kdaTarget !== null && perfMapped !== null
      ? clamp(kdaTarget * 0.6 + perfMapped * 0.4, ESBR_CONSTANTS.MIN_OVR, ceiling)
      : kdaTarget ?? perfMapped ?? baseEventTarget;

  // 2. Performance (30%): event result, analyst score, and MVP recognition
  const mvpLift = stats?.isMvp ? 5 : 0;
  const prfTarget = clamp(
    (perfMapped !== null ? perfMapped * 0.65 + baseEventTarget * 0.35 : baseEventTarget) + mvpLift,
    ESBR_CONSTANTS.MIN_OVR,
    ceiling
  );

  // 3. Macro (20%): objective control, assists/team coordination, map/event control
  const objMapped =
    typeof stats?.objectiveScore === "number"
      ? clamp(48 + stats.objectiveScore * 0.5, ESBR_CONSTANTS.MIN_OVR, ceiling)
      : null;
  const assistMapped =
    typeof stats?.assists === "number"
      ? clamp(56 + Math.min(34, stats.assists * 2.8) + (outcome === "win" ? 4 : 0), ESBR_CONSTANTS.MIN_OVR, ceiling)
      : null;
  const macTarget =
    objMapped !== null && assistMapped !== null
      ? clamp(objMapped * 0.65 + assistMapped * 0.35, ESBR_CONSTANTS.MIN_OVR, ceiling)
      : objMapped ?? assistMapped ?? clamp(baseEventTarget - 1, ESBR_CONSTANTS.MIN_OVR, ceiling);

  // 4. Mentality (10%): resilience, consistency, tournament match composure
  const expComposure = clamp(54 + Math.log2(matchesPlayed + 1) * 8.5, ESBR_CONSTANTS.MIN_OVR, ceiling);
  const consistencyScore = clamp(52 + winRate * 36 + (stats?.isMvp ? 4 : 0), ESBR_CONSTANTS.MIN_OVR, ceiling);
  const mntTarget = clamp(expComposure * 0.55 + consistencyScore * 0.45, ESBR_CONSTANTS.MIN_OVR, ceiling);

  // Dampened learning rate: winners climb smoothly without spikes; losses stay protected (delta >= 0)
  const alpha = outcome === "win" || eventScore >= 0.65 ? 0.16 : 0.08;
  const lossCap = outcome === "loss" && eventScore < 0.45 ? 1 : maxStep;

  const stepPillar = (prevVal: number, targetVal: number): number => {
    const rawDelta = (targetVal - prevVal) * alpha;
    // Strict Anti-Drop: 1 game or loss never drops earned pillar below prevVal
    if (rawDelta <= 0.25) {
      // On a clear win below ceiling, guarantee at least +1 balanced gain when target meaningfully exceeds prev
      if (outcome === "win" && targetVal >= prevVal + 2 && prevVal < ceiling) {
        return Math.min(ceiling, prevVal + 1);
      }
      return prevVal;
    }
    const boundedGain = clamp(Math.round(rawDelta), 0, lossCap);
    // Avoid zero progress on a legitimate win when still below target ceiling
    const finalGain =
      boundedGain === 0 && outcome === "win" && targetVal > prevVal + 1 && prevVal < ceiling
        ? 1
        : boundedGain;
    return Math.round(clamp(prevVal + finalGain, prevVal, ESBR_CONSTANTS.MAX_OVR));
  };

  return {
    MEC: stepPillar(current.MEC, mecTarget),
    PRF: stepPillar(current.PRF, prfTarget),
    MAC: stepPillar(current.MAC, macTarget),
    MNT: stepPillar(current.MNT, mntTarget),
  };
}

/**
 * Balanced Tournament Podium / MVP adjustment directly on the 4 pillars,
 * keeping OVR strictly synchronized with (MEC*0.4 + PRF*0.3 + MAC*0.2 + MNT*0.1).
 */
export function applyPodiumBonusToFourPillars(
  currentRaw: PlayerSubAttributes | Record<string, number>,
  tier: TournamentTier,
  placement: number,
  isTournamentMvp = false
): PlayerSubAttributes {
  const spec = TOURNAMENT_TIER_CONFIG[tier] ?? TOURNAMENT_TIER_CONFIG.unrated;
  const current = normalizePlayerSubAttributes(currentRaw as Record<string, number>);
  if (spec.tierWeight === 0) return current;

  const placementLift = placement === 1 ? 2 : placement === 2 ? 1 : placement === 3 || placement === 4 ? 1 : 0;
  const tierExtra = spec.tierWeight >= 1.75 && placement === 1 ? 1 : 0;
  const mvpLift = isTournamentMvp ? 1 : 0;
  const totalLift = Math.min(3, placementLift + tierExtra);

  const cap = spec.performanceCeiling;
  const bump = (v: number, delta: number) =>
    delta <= 0 ? v : Math.min(Math.max(v, cap), Math.min(ESBR_CONSTANTS.MAX_OVR, v + delta));

  return {
    MEC: bump(current.MEC, totalLift + mvpLift),
    PRF: bump(current.PRF, totalLift + mvpLift),
    MAC: bump(current.MAC, totalLift),
    MNT: bump(current.MNT, Math.max(1, totalLift)),
  };
}

/**
 * Calculate Player Rating update for a Head-to-Head match (MOBA, FPS, Fighting, Sports).
 * Strictly follows ESBR V2 4-Pillar Balanced Rules:
 * - OVR = (MEC * 0.4) + (PRF * 0.3) + (MAC * 0.2) + (MNT * 0.1)
 * - ZERO drop from 1 game or from opponent's rating gap
 * - Balanced progression on wins without sudden spikes
 */
export function computeHeadToHeadMatchRating(
  input: HeadToHeadMatchInput
): PlayerMatchRatingResult {
  const spec = TOURNAMENT_TIER_CONFIG[input.tier] ?? TOURNAMENT_TIER_CONFIG.unrated;
  const prev = input.playerState;
  const normalizedPrevSub = normalizePlayerSubAttributes(
    prev.subStats as unknown as Record<string, number>,
    prev.ovr
  );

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
      subStats: normalizedPrevSub,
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
  const scoreDiff =
    typeof input.scoreWinner === "number" && typeof input.scoreLoser === "number"
      ? Math.max(1, Math.abs(input.scoreWinner - input.scoreLoser))
      : 1;
  const movMultiplier =
    input.outcome === "draw" ? 1.0 : clamp(1 + 0.08 * (scoreDiff - 1), 1.0, 1.2);

  // Event-performance score in [0, 1] — completely independent of opponent rating!
  const eventScore =
    input.outcome === "win"
      ? clamp(0.82 + (movMultiplier - 1) * 0.5, 0.82, 0.95)
      : input.outcome === "draw"
      ? 0.55
      : 0.28;

  const newMatches = prev.matchesPlayed + 1;
  const newWins = prev.wins + (input.outcome === "win" ? 1 : 0);

  const subStats = updatePlayerSubStats(
    normalizedPrevSub,
    prev.ovr,
    newMatches,
    newWins,
    input.outcome,
    input.individualStats,
    input.tier,
    eventScore
  );

  // Exact 4-pillar weighted OVR
  const computedOvr = computePlayerOvrFromFourPillars(subStats);
  const newOvr = Math.max(prev.ovr, computedOvr);
  const newPeakOvr = Math.max(prev.peakOvr, newOvr);

  // Balanced event ESBR points (never negative from opponent gap or 1-game loss)
  const baseEventPts =
    input.outcome === "win"
      ? spec.kFactor * 0.45 * movMultiplier
      : input.outcome === "draw"
      ? spec.kFactor * 0.18
      : 0;
  const { ipiDelta } = computeIndividualPerformanceDelta(input.individualStats);
  const weightedIpi = ipiDelta * clamp(spec.tierWeight * 0.5, 0.5, 1.1);
  const totalDelta = Math.round(clamp(baseEventPts + weightedIpi, 0, spec.maxMatchDelta));

  const newPoints = clamp(
    prev.esbrPoints + totalDelta,
    ESBR_CONSTANTS.MIN_POINTS,
    ESBR_CONSTANTS.MAX_POINTS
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
      baseMatchDelta: Math.round(baseEventPts * 10) / 10,
      movMultiplier: Math.round(movMultiplier * 100) / 100,
      ipiDelta: Math.round(weightedIpi * 10) / 10,
      tierWeight: spec.tierWeight,
      kFactor: spec.kFactor,
    },
  };
}

/**
 * Calculate Player Rating update for Battle Royale multi-team lobbies (PUBG Mobile, Free Fire, etc.).
 * Strictly obeys 4-pillar formula, zero single-game drop, and balanced anti-spike progression.
 */
export function computeBattleRoyaleLobbyRating(
  input: BattleRoyaleLobbyInput
): PlayerMatchRatingResult {
  const spec = TOURNAMENT_TIER_CONFIG[input.tier] ?? TOURNAMENT_TIER_CONFIG.unrated;
  const prev = input.playerState;
  const normalizedPrevSub = normalizePlayerSubAttributes(
    prev.subStats as unknown as Record<string, number>,
    prev.ovr
  );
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
      subStats: normalizedPrevSub,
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
  const killBonusScore = clamp((input.teamKills ?? 0) * 0.015, 0, 0.15);
  const eventScore = clamp(placementScore * 0.85 + killBonusScore, 0, 1);

  const expected = calculateExpectedScore(prev.esbrPoints, input.lobbyAveragePoints);
  const newMatches = prev.matchesPlayed + 1;
  const isTopQuarter = safePlacement <= Math.max(1, Math.ceil(totalTeams * 0.25));
  const isTopHalf = safePlacement <= Math.max(1, Math.ceil(totalTeams * 0.5));
  const newWins = prev.wins + (isTopQuarter ? 1 : 0);

  const subStats = updatePlayerSubStats(
    normalizedPrevSub,
    prev.ovr,
    newMatches,
    newWins,
    isTopQuarter ? "win" : isTopHalf ? "draw" : "loss",
    input.individualStats,
    input.tier,
    eventScore
  );

  const computedOvr = computePlayerOvrFromFourPillars(subStats);
  const newOvr = Math.max(prev.ovr, computedOvr);
  const newPeakOvr = Math.max(prev.peakOvr, newOvr);

  // Non-negative event points scaled smoothly by placement + kills + tier
  const baseEventPts = eventScore >= 0.45 ? spec.kFactor * 0.5 * eventScore : 0;
  const { ipiDelta } = computeIndividualPerformanceDelta(input.individualStats);
  const weightedIpi = ipiDelta * clamp(spec.tierWeight * 0.5, 0.5, 1.1);
  const totalDelta = Math.round(clamp(baseEventPts + weightedIpi, 0, spec.maxMatchDelta));

  const newPoints = clamp(
    prev.esbrPoints + totalDelta,
    ESBR_CONSTANTS.MIN_POINTS,
    ESBR_CONSTANTS.MAX_POINTS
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
      baseMatchDelta: Math.round(baseEventPts * 10) / 10,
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
 * Team OVR is mathematically linked to the active registered roster's 4-pillar Player Ratings!
 */
export function computeConnectedTeamRating(
  input: ConnectedTeamRatingInput
): ConnectedTeamRatingResult {
  const sortedPlayers = [...input.activeRosterPlayers].sort((a, b) => b.ovr - a.ovr);
  const corePlayers = sortedPlayers.slice(0, 5);
  const activeCoreCount = corePlayers.length;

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

  const rosterCompletenessPenalty =
    activeCoreCount === 0 ? -8 : activeCoreCount === 1 ? -5 : activeCoreCount === 2 ? -2.5 : 0;

  const powStat = Math.round(
    clamp(rosterAvgOvr + rosterCompletenessPenalty, ESBR_CONSTANTS.MIN_OVR, ESBR_CONSTANTS.MAX_OVR)
  );

  const teamWinRate =
    input.teamMatchesPlayed > 0 ? input.teamWins / input.teamMatchesPlayed : 0.5;
  const teamRecordOvr = pointsToOvr(input.teamEsbrPoints, input.teamMatchesPlayed);
  const podiumBoost = Math.min(6, input.teamPodiums * 2);
  const winStat = Math.round(
    clamp(teamRecordOvr * 0.65 + (45 + teamWinRate * 48) * 0.35 + podiumBoost, 40, 99)
  );

  const synBonus = Math.min(18, input.sharedRosterMatches * 1.4);
  const synStat = Math.round(
    clamp(50 + synBonus + (activeCoreCount >= 5 ? 8 : activeCoreCount * 1.5), 40, 99)
  );

  const coaStat = input.activeCoachOvr
    ? Math.round(clamp(input.activeCoachOvr, 40, 99))
    : Math.round(clamp(52 + Math.min(12, input.teamMatchesPlayed * 0.6), 40, 72));

  const disStat = Math.round(
    clamp(
      54 +
        (input.verificationStatus === "verified" ? 10 : 0) +
        Math.min(24, input.sharedRosterMatches * 1.2),
      40,
      99
    )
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
    input.coachedTeams.reduce(
      (s, t) => s + t.avgRosterOvrGrowth * Math.max(1, t.matchesUnderCoach),
      0
    ) / Math.max(1, totalMatches);

  const winStat = Math.round(clamp(42 + winRate * 48 + (weightedTeamOvr - 64) * 0.35, 40, 99));
  const devStat = Math.round(clamp(62 + avgGrowth * 3.1, 40, 99));
  const ldrStat = Math.round(
    clamp(56 + Math.min(34, totalPodiums * 7.5) + (input.isCertified ? 5 : 0), 40, 99)
  );
  const expStat = Math.round(clamp(44 + Math.min(54, Math.log2(totalMatches + 1) * 10.5), 40, 99));
  const tacStat = Math.round(clamp(winStat * 0.55 + weightedTeamOvr * 0.45, 40, 99));
  const disStat = Math.round(
    clamp(
      58 +
        (input.isCertified ? 8 : 0) +
        (input.verificationStatus === "verified" ? 6 : 0) +
        Math.min(20, totalMatches * 0.8),
      40,
      99
    )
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

  const rarityTier: RarityTier = !input.isVerified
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
 * Helper to format any entity's sub-stats into an ordered collector card grid.
 * Player cards display the official 4 weighted pillars (MEC 40%, PRF 30%, MAC 20%, MNT 10%).
 */
export function formatStatsForCard(
  entityType: string,
  subStats?: Partial<Record<string, number>> | PlayerSubAttributes | null,
  fallbackOvr: number = 58
): CardStatItem[] {
  const statsMap = (subStats || {}) as Record<string, number | undefined>;
  const safe = (key: string, offset = 0) => {
    const val = statsMap[key];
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

  // Player: Official 4-Pillar Balanced Grid (MEC 40%, PRF 30%, MAC 20%, MNT 10%)
  const norm = normalizePlayerSubAttributes(subStats, fallbackOvr);
  return [
    { code: "MEC", label: "Mechanic", value: norm.MEC, weightLabel: "40%" },
    { code: "PRF", label: "Performance", value: norm.PRF, weightLabel: "30%" },
    { code: "MAC", label: "Macro", value: norm.MAC, weightLabel: "20%" },
    { code: "MNT", label: "Mentality", value: norm.MNT, weightLabel: "10%" },
  ];
}

export function createInitialPlayerRatingState(
  profileId: string,
  verificationStatus?: string
): PlayerRatingState {
  const base = ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR;
  const subStats: PlayerSubAttributes = {
    MEC: base,
    PRF: base,
    MAC: base,
    MNT: base,
  };
  return {
    profileId,
    esbrPoints: ESBR_CONSTANTS.INITIAL_POINTS,
    ovr: computePlayerOvrFromFourPillars(subStats),
    peakOvr: computePlayerOvrFromFourPillars(subStats),
    matchesPlayed: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    mvpCount: 0,
    podiumCount: 0,
    isProvisional: true,
    verificationStatus,
    subStats,
  };
}
