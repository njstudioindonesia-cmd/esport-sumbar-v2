import { describe, it, expect } from "vitest";
import {
  applyInactivityDecay,
  applyPodiumBonusToFourPillars,
  calculateConfidenceFactor,
  calculateExpectedScore,
  computeBattleRoyaleLobbyRating,
  computeConnectedCoachRating,
  computeConnectedTeamRating,
  computeHeadToHeadMatchRating,
  computeOrganizerReputation,
  computePlayerOvrFromFourPillars,
  computePodiumBonusPoints,
  createInitialPlayerRatingState,
  formatStatsForCard,
  normalizePlayerSubAttributes,
  pointsToOvr,
  resolveCardRarityFromOvr,
} from "../engine";

describe("ESBR V2 4-Pillar Balanced Esports Rating Analytics Engine", () => {
  it("computes exact weighted 4-pillar Player OVR: (MEC*0.4) + (PRF*0.3) + (MAC*0.2) + (MNT*0.1)", () => {
    // 80*0.4 (32) + 70*0.3 (21) + 60*0.2 (12) + 50*0.1 (5) = 70
    expect(computePlayerOvrFromFourPillars({ MEC: 80, PRF: 70, MAC: 60, MNT: 50 })).toBe(70);
    // 90*0.4 (36) + 85*0.3 (25.5) + 80*0.2 (16) + 75*0.1 (7.5) = 85
    expect(computePlayerOvrFromFourPillars({ MEC: 90, PRF: 85, MAC: 80, MNT: 75 })).toBe(85);
    // 60*0.4 (24) + 64*0.3 (19.2) + 62*0.2 (12.4) + 58*0.1 (5.8) = 61.4 -> 61
    expect(computePlayerOvrFromFourPillars({ MEC: 60, PRF: 64, MAC: 62, MNT: 58 })).toBe(61);
  });

  it("normalizes legacy 6-stat JSONB records cleanly into 4 pillars", () => {
    const legacy = normalizePlayerSubAttributes({
      MEC: 80,
      IMP: 76,
      OBJ: 70,
      TWR: 74,
      CON: 68,
      EXP: 64,
    });
    expect(legacy).toEqual({ MEC: 80, PRF: 76, MAC: 72, MNT: 66 });

    const cardStats = formatStatsForCard("player", legacy, 75);
    expect(cardStats.map((s) => s.code)).toEqual(["MEC", "PRF", "MAC", "MNT"]);
    expect(cardStats.map((s) => s.weightLabel)).toEqual(["40%", "30%", "20%", "10%"]);
  });

  it("expected win probabilities remain strictly symmetric and sum to 1.0", () => {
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

  it("NEVER drops a player's OVR or pillars from playing 1 game or losing to a lower-rated opponent", () => {
    const veteran = {
      ...createInitialPlayerRatingState("p-vet", "verified"),
      esbrPoints: 1650,
      ovr: 78,
      peakOvr: 78,
      matchesPlayed: 12,
      wins: 9,
      losses: 3,
      subStats: { MEC: 80, PRF: 78, MAC: 76, MNT: 74 },
    };

    const singleLossVsLowRated = computeHeadToHeadMatchRating({
      tier: "tier_3_regional",
      playerState: veteran,
      opponentAveragePoints: 900, // much lower-rated opponent!
      outcome: "loss",
      individualStats: { kills: 1, deaths: 7, assists: 2, performanceScore: 4.0 },
    });

    expect(singleLossVsLowRated.newOvr).toBeGreaterThanOrEqual(veteran.ovr);
    expect(singleLossVsLowRated.newPoints).toBeGreaterThanOrEqual(veteran.esbrPoints);
    expect(singleLossVsLowRated.subStats.MEC).toBeGreaterThanOrEqual(veteran.subStats.MEC);
    expect(singleLossVsLowRated.subStats.PRF).toBeGreaterThanOrEqual(veteran.subStats.PRF);
    expect(singleLossVsLowRated.subStats.MAC).toBeGreaterThanOrEqual(veteran.subStats.MAC);
    expect(singleLossVsLowRated.subStats.MNT).toBeGreaterThanOrEqual(veteran.subStats.MNT);
    expect(singleLossVsLowRated.newOvr).toBe(
      computePlayerOvrFromFourPillars(singleLossVsLowRated.subStats)
    );
  });

  it("produces balanced, steady OVR gains on wins without wild spikes (1 win <= +3 OVR)", () => {
    const rookie = createInitialPlayerRatingState("p-rookie", "verified");

    const tier4Win = computeHeadToHeadMatchRating({
      tier: "tier_4_community",
      playerState: rookie,
      opponentAveragePoints: 1200,
      outcome: "win",
      individualStats: { kills: 10, deaths: 2, assists: 8, objectiveScore: 80, isMvp: true },
    });

    const tier1Win = computeHeadToHeadMatchRating({
      tier: "tier_1_national",
      playerState: rookie,
      opponentAveragePoints: 1200,
      outcome: "win",
      individualStats: { kills: 15, deaths: 1, assists: 12, objectiveScore: 95, isMvp: true },
    });

    // Winners gain smoothly without spiking wildly
    expect(tier4Win.newOvr).toBeGreaterThan(rookie.ovr);
    expect(tier4Win.newOvr - rookie.ovr).toBeLessThanOrEqual(2);
    expect(tier1Win.newOvr).toBeGreaterThanOrEqual(tier4Win.newOvr);
    expect(tier1Win.newOvr - rookie.ovr).toBeLessThanOrEqual(3);
    expect(tier1Win.newOvr).toBe(computePlayerOvrFromFourPillars(tier1Win.subStats));
  });

  it("higher tournament tiers award higher balanced event points than grassroots tiers", () => {
    const player = {
      ...createInitialPlayerRatingState("p-2", "verified"),
      matchesPlayed: 10,
      wins: 6,
      ovr: 64,
      subStats: { MEC: 64, PRF: 64, MAC: 64, MNT: 64 },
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

  it("optional individual stats & MVP refine 4-pillar progression while match-only scoring remains valid", () => {
    const player = {
      ...createInitialPlayerRatingState("p-3", "verified"),
      matchesPlayed: 8,
      wins: 5,
      ovr: 64,
      subStats: { MEC: 64, PRF: 64, MAC: 64, MNT: 64 },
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
    expect(withMvpStats.subStats.PRF).toBeGreaterThanOrEqual(matchOnly.subStats.PRF);
    expect(withMvpStats.newOvr).toBe(computePlayerOvrFromFourPillars(withMvpStats.subStats));
  });

  it("Bayesian confidence shrinkage prevents 1-win wonder inflation in reference pointsToOvr", () => {
    const oneMatchOvr = pointsToOvr(1650, 1);
    const veteranOvr = pointsToOvr(1650, 20);
    expect(calculateConfidenceFactor(1)).toBeLessThan(0.2);
    expect(veteranOvr).toBeGreaterThan(oneMatchOvr + 6);
    expect(oneMatchOvr).toBeLessThan(75);
  });

  it("enforces Gold Verification gate on Elite & Legend card tiers (Decision A3)", () => {
    expect(resolveCardRarityFromOvr(80, "verified", 2)).toBe("rookie");
    expect(resolveCardRarityFromOvr(84, "unverified", 10)).toBe("contender");
    expect(resolveCardRarityFromOvr(92, "unverified", 25)).toBe("contender");
    expect(resolveCardRarityFromOvr(82, "verified", 8)).toBe("elite");
    expect(resolveCardRarityFromOvr(90, "verified", 10)).toBe("elite");
    expect(resolveCardRarityFromOvr(90, "verified", 15)).toBe("legend");
  });

  it("computes Battle Royale multi-team lobby ratings with zero single-game drop on early elimination", () => {
    const player = {
      ...createInitialPlayerRatingState("br-1", "verified"),
      matchesPlayed: 8,
      wins: 3,
      ovr: 64,
      subStats: { MEC: 64, PRF: 64, MAC: 64, MNT: 64 },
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

    expect(booyah.delta).toBeGreaterThan(8);
    expect(booyah.newOvr).toBeGreaterThan(player.ovr);
    expect(booyah.newOvr - player.ovr).toBeLessThanOrEqual(3);
    // Early elimination in 1 match does NOT drop OVR or ESBR points
    expect(earlyElim.delta).toBe(0);
    expect(earlyElim.newOvr).toBe(player.ovr);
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
    const decayed = applyInactivityDecay(1400, 150);
    expect(decayed.decayedBy).toBe(30);
    expect(decayed.newPoints).toBe(1370);
    expect(applyInactivityDecay(1060, 240).newPoints).toBe(1050);
  });

  it("computes tournament podium bonuses, 4-pillar podium lift & EO reputation accurately", () => {
    expect(computePodiumBonusPoints("tier_2_provincial", 1, true)).toBe(53);
    expect(computePodiumBonusPoints("unrated", 1, true)).toBe(0);

    const lifted = applyPodiumBonusToFourPillars(
      { MEC: 65, PRF: 65, MAC: 65, MNT: 65 },
      "tier_2_provincial",
      1,
      true
    );
    expect(computePlayerOvrFromFourPillars(lifted)).toBeGreaterThan(65);
    expect(computePlayerOvrFromFourPillars(lifted)).toBeLessThanOrEqual(69);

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
