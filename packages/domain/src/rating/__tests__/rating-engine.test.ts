import { describe, it, expect } from "vitest";
import {
  applyInactivityDecay,
  calculateConfidenceFactor,
  calculateExpectedScore,
  computeBattleRoyaleLobbyRating,
  computeConnectedCoachRating,
  computeConnectedTeamRating,
  computeHeadToHeadMatchRating,
  computeOrganizerReputation,
  computePodiumBonusPoints,
  createInitialPlayerRatingState,
  pointsToOvr,
  resolveCardRarityFromOvr,
} from "../engine";

describe("ESBR V1 Esports Rating Analytics Engine", () => {
  it("expected win probabilities are strictly symmetric and sum to 1.0", () => {
    const eA = calculateExpectedScore(1400, 1200);
    const eB = calculateExpectedScore(1200, 1400);
    expect(eA).toBeGreaterThan(0.7);
    expect(eA + eB).toBeCloseTo(1.0, 6);
    expect(calculateExpectedScore(1200, 1200)).toBeCloseTo(0.5, 6);
  });

  it("unrated tournaments produce zero rating change (anti-boosting gate)", () => {
    const player = createInitialPlayerRatingState("p-1", "verified");
    const res = computeHeadToHeadMatchRating({
      tier: "unrated",
      playerState: player,
      opponentAveragePoints: 1600,
      outcome: "win",
      individualStats: { kills: 20, deaths: 0, assists: 10, isMvp: true },
    });
    expect(res.delta).toBe(0);
    expect(res.newPoints).toBe(player.esbrPoints);
    expect(res.newOvr).toBe(player.ovr);
  });

  it("higher tournament tiers award proportionally larger rating deltas on upsets", () => {
    const player = {
      ...createInitialPlayerRatingState("p-2", "verified"),
      matchesPlayed: 10,
      wins: 6,
      ovr: 64,
    };

    const tier4Win = computeHeadToHeadMatchRating({
      tier: "tier_4_community",
      playerState: player,
      opponentAveragePoints: 1450,
      outcome: "win",
    });

    const tier2Win = computeHeadToHeadMatchRating({
      tier: "tier_2_provincial",
      playerState: player,
      opponentAveragePoints: 1450,
      outcome: "win",
    });

    const tier1Win = computeHeadToHeadMatchRating({
      tier: "tier_1_national",
      playerState: player,
      opponentAveragePoints: 1450,
      outcome: "win",
    });

    expect(tier4Win.delta).toBeGreaterThan(0);
    expect(tier2Win.delta).toBeGreaterThan(tier4Win.delta);
    expect(tier1Win.delta).toBeGreaterThan(tier2Win.delta);
  });

  it("optional individual stats & MVP refine rating delta while match-only scoring remains valid", () => {
    const player = {
      ...createInitialPlayerRatingState("p-3", "verified"),
      matchesPlayed: 8,
      wins: 5,
      ovr: 64,
    };

    const matchOnly = computeHeadToHeadMatchRating({
      tier: "tier_3_regional",
      playerState: player,
      opponentAveragePoints: 1200,
      outcome: "win",
    });

    const withMvpStats = computeHeadToHeadMatchRating({
      tier: "tier_3_regional",
      playerState: player,
      opponentAveragePoints: 1200,
      outcome: "win",
      individualStats: { kills: 12, deaths: 1, assists: 9, objectiveScore: 88, isMvp: true },
    });

    expect(matchOnly.delta).toBeGreaterThan(0);
    expect(matchOnly.breakdown.ipiDelta).toBe(0);
    expect(withMvpStats.delta).toBeGreaterThan(matchOnly.delta);
    expect(withMvpStats.subStats.IMP).toBeGreaterThan(matchOnly.subStats.IMP);
  });

  it("Bayesian confidence shrinkage prevents 1-win wonder inflation", () => {
    const oneMatchOvr = pointsToOvr(1650, 1);
    const veteranOvr = pointsToOvr(1650, 20);
    expect(calculateConfidenceFactor(1)).toBeLessThan(0.2);
    expect(veteranOvr).toBeGreaterThan(oneMatchOvr + 6);
    expect(oneMatchOvr).toBeLessThan(75);
  });

  it("enforces Gold Verification gate on Elite & Legend card tiers (Decision A3)", () => {
    // Provisional < 3 matches stays Rookie
    expect(resolveCardRarityFromOvr(80, "verified", 2)).toBe("rookie");
    // Unverified high OVR caps at Contender
    expect(resolveCardRarityFromOvr(84, "unverified", 10)).toBe("contender");
    expect(resolveCardRarityFromOvr(92, "unverified", 25)).toBe("contender");
    // Verified unlocks Elite (77-87) and Legend (88+ with >= 15 matches)
    expect(resolveCardRarityFromOvr(82, "verified", 8)).toBe("elite");
    expect(resolveCardRarityFromOvr(90, "verified", 10)).toBe("elite"); // Needs 15 matches for Legend
    expect(resolveCardRarityFromOvr(90, "verified", 15)).toBe("legend");
  });

  it("computes Battle Royale multi-team lobby ratings accurately", () => {
    const player = {
      ...createInitialPlayerRatingState("br-1", "verified"),
      matchesPlayed: 8,
      wins: 3,
      ovr: 64,
    };

    const booyah = computeBattleRoyaleLobbyRating({
      tier: "tier_3_regional",
      playerState: player,
      lobbyAveragePoints: 1250,
      placement: 1,
      totalTeamsInLobby: 16,
      teamKills: 14,
    });

    const earlyElim = computeBattleRoyaleLobbyRating({
      tier: "tier_3_regional",
      playerState: player,
      lobbyAveragePoints: 1250,
      placement: 15,
      totalTeamsInLobby: 16,
      teamKills: 0,
    });

    expect(booyah.delta).toBeGreaterThan(10);
    expect(earlyElim.delta).toBeLessThan(-5);
  });

  it("connects Team Rating directly to active roster Player Ratings & Coaching", () => {
    const weakRosterTeam = computeConnectedTeamRating({
      teamProfileId: "team-1",
      verificationStatus: "verified",
      activeRosterPlayers: [
        { profileId: "p1", ovr: 60, esbrPoints: 1120, matchesPlayed: 5 },
        { profileId: "p2", ovr: 61, esbrPoints: 1140, matchesPlayed: 5 },
        { profileId: "p3", ovr: 59, esbrPoints: 1100, matchesPlayed: 5 },
        { profileId: "p4", ovr: 60, esbrPoints: 1120, matchesPlayed: 5 },
        { profileId: "p5", ovr: 62, esbrPoints: 1160, matchesPlayed: 5 },
      ],
      teamEsbrPoints: 1200,
      teamMatchesPlayed: 5,
      teamWins: 2,
      teamPodiums: 0,
      sharedRosterMatches: 4,
      activeCoachOvr: null,
    });

    const starRosterTeam = computeConnectedTeamRating({
      teamProfileId: "team-1",
      verificationStatus: "verified",
      activeRosterPlayers: [
        { profileId: "p1", ovr: 86, esbrPoints: 1780, matchesPlayed: 20 },
        { profileId: "p2", ovr: 84, esbrPoints: 1720, matchesPlayed: 18 },
        { profileId: "p3", ovr: 83, esbrPoints: 1690, matchesPlayed: 16 },
        { profileId: "p4", ovr: 85, esbrPoints: 1750, matchesPlayed: 19 },
        { profileId: "p5", ovr: 82, esbrPoints: 1670, matchesPlayed: 17 },
      ],
      teamEsbrPoints: 1680,
      teamMatchesPlayed: 18,
      teamWins: 14,
      teamPodiums: 3,
      sharedRosterMatches: 16,
      activeCoachOvr: 84,
    });

    expect(starRosterTeam.ovr).toBeGreaterThan(weakRosterTeam.ovr + 18);
    expect(starRosterTeam.subStats.POW).toBeGreaterThan(80);
    expect(starRosterTeam.subStats.COA).toBe(84);
    expect(starRosterTeam.rarityTier).toBe("elite");
  });

  it("connects Coach Rating directly to coached team wins & roster ΔOVR player growth", () => {
    const highImpactCoach = computeConnectedCoachRating({
      coachProfileId: "coach-1",
      verificationStatus: "verified",
      isCertified: true,
      coachedTeams: [
        {
          teamProfileId: "team-1",
          teamOvr: 85,
          matchesUnderCoach: 20,
          winsUnderCoach: 16,
          podiumsUnderCoach: 3,
          avgRosterOvrGrowth: 7.5,
        },
      ],
    });

    const strugglingCoach = computeConnectedCoachRating({
      coachProfileId: "coach-2",
      verificationStatus: "verified",
      isCertified: false,
      coachedTeams: [
        {
          teamProfileId: "team-2",
          teamOvr: 60,
          matchesUnderCoach: 12,
          winsUnderCoach: 3,
          podiumsUnderCoach: 0,
          avgRosterOvrGrowth: -1.5,
        },
      ],
    });

    expect(highImpactCoach.ovr).toBeGreaterThan(strugglingCoach.ovr + 20);
    expect(highImpactCoach.subStats.DEV).toBeGreaterThan(80);
    expect(highImpactCoach.rarityTier).toBe("elite");
  });

  it("applies gentle inactivity decay after 90 days down to floor 1050", () => {
    expect(applyInactivityDecay(1400, 89).decayedBy).toBe(0);
    const decayed = applyInactivityDecay(1400, 150); // 60 overdue days = 2 periods * 15 = 30
    expect(decayed.decayedBy).toBe(30);
    expect(decayed.newPoints).toBe(1370);
    // Floor guard
    expect(applyInactivityDecay(1060, 240).newPoints).toBe(1050);
  });

  it("computes tournament podium bonuses & EO reputation accurately", () => {
    expect(computePodiumBonusPoints("tier_2_provincial", 1, true)).toBe(53);
    expect(computePodiumBonusPoints("unrated", 1, true)).toBe(0);

    const verifiedEo = computeOrganizerReputation({
      totalEventsHosted: 10,
      completedEvents: 9,
      ratedEventsHosted: 7,
      totalParticipantsServed: 256,
      isVerified: true,
    });
    expect(verifiedEo.ovr).toBeGreaterThanOrEqual(80);
    expect(["elite", "legend"]).toContain(verifiedEo.rarityTier);
  });
});
