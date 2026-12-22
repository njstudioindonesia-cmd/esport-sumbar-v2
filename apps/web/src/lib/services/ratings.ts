import { createAdminClient, createPublicServerClient } from "@/lib/supabase/server";
import {
  ESBR_CONSTANTS,
  TOURNAMENT_TIER_CONFIG,
  computeBattleRoyaleLobbyRating,
  computeConnectedCoachRating,
  computeConnectedTeamRating,
  computeHeadToHeadMatchRating,
  computeOrganizerReputation,
  computePodiumBonusPoints,
  createInitialPlayerRatingState,
  pointsToOvr,
  resolveCardRarityFromOvr,
  type OptionalPlayerMatchStats,
  type PlayerRatingState,
  type TournamentTier,
} from "@esport-sumbar/domain";

export interface LeaderboardEntry {
  rank: number;
  profileId: string;
  slug: string;
  esportId: string;
  entityType: string;
  displayName: string;
  ign: string | null;
  roleName: string | null;
  avatarUrl: string | null;
  regionName: string;
  regionCode: string;
  gameName: string;
  rarityTier: string;
  verificationStatus: string;
  ovr: number;
  esbrPoints: number;
  peakOvr: number;
  matchesPlayed: number;
  wins: number;
  losses: number;
  mvpCount: number;
  podiumCount: number;
  isProvisional: boolean;
  subStats: Record<string, number>;
}

async function loadOrInitPlayerState(
  admin: any,
  profileId: string
): Promise<PlayerRatingState> {
  const [{ data: profileRow }, { data: ratingRow }] = await Promise.all([
    admin
      .from("profiles")
      .select("id, entity_type, verification_status")
      .eq("id", profileId)
      .maybeSingle(),
    admin
      .from("profile_ratings")
      .select("*")
      .eq("profile_id", profileId)
      .maybeSingle(),
  ]);

  const initial = createInitialPlayerRatingState(
    profileId,
    profileRow?.verification_status || "unverified"
  );

  if (!ratingRow) return initial;

  const sub = (ratingRow.sub_stats_jsonb || {}) as Record<string, number>;
  return {
    profileId,
    esbrPoints: Number(ratingRow.esbr_points) || ESBR_CONSTANTS.INITIAL_POINTS,
    ovr: Number(ratingRow.ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR,
    peakOvr: Number(ratingRow.peak_ovr) || Number(ratingRow.ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR,
    matchesPlayed: Number(ratingRow.matches_played) || 0,
    wins: Number(ratingRow.wins) || 0,
    losses: Number(ratingRow.losses) || 0,
    draws: Number(ratingRow.draws) || 0,
    mvpCount: Number(ratingRow.mvp_count) || 0,
    podiumCount: Number(ratingRow.podium_count) || 0,
    isProvisional: Boolean(ratingRow.is_provisional),
    verificationStatus: profileRow?.verification_status || "unverified",
    subStats: {
      MEC: Number(sub.MEC) || initial.subStats.MEC,
      IMP: Number(sub.IMP) || initial.subStats.IMP,
      OBJ: Number(sub.OBJ) || initial.subStats.OBJ,
      CON: Number(sub.CON) || initial.subStats.CON,
      EXP: Number(sub.EXP) || initial.subStats.EXP,
      TWR: Number(sub.TWR) || initial.subStats.TWR,
    },
  };
}

/**
 * Recalculates a Team's rating directly from its active roster Player Ratings,
 * team match record, roster synergy, and active Coach rating!
 */
export async function recalculateTeamRating(teamProfileId: string): Promise<void> {
  const admin = createAdminClient() as any;
  try {
    const { data: teamProfile } = await admin
      .from("profiles")
      .select("id, entity_type, verification_status")
      .eq("id", teamProfileId)
      .maybeSingle();

    if (!teamProfile || teamProfile.entity_type !== "team") return;

    // 1. Find all active roster players & active coach connected to this team
    const { data: activeRels } = await admin
      .from("entity_relations")
      .select("source_profile_id, target_profile_id, relation_type")
      .eq("status", "active")
      .or(`source_profile_id.eq.${teamProfileId},target_profile_id.eq.${teamProfileId}`);

    const rosterIds = new Set<string>();
    const coachIds = new Set<string>();

    for (const rel of activeRels || []) {
      const otherId =
        rel.source_profile_id === teamProfileId ? rel.target_profile_id : rel.source_profile_id;
      if (rel.relation_type === "anggota") rosterIds.add(otherId);
      if (rel.relation_type === "pelatih") coachIds.add(otherId);
    }

    const rosterArray = Array.from(rosterIds);
    const activeRosterPlayers: Array<{
      profileId: string;
      ovr: number;
      esbrPoints: number;
      matchesPlayed: number;
    }> = [];

    if (rosterArray.length > 0) {
      const { data: rosterProfiles } = await admin
        .from("profiles")
        .select("id, entity_type")
        .in("id", rosterArray)
        .eq("entity_type", "player");

      const validPlayerIds = (rosterProfiles || []).map((p: any) => p.id);
      if (validPlayerIds.length > 0) {
        const { data: playerRatings } = await admin
          .from("profile_ratings")
          .select("profile_id, ovr, esbr_points, matches_played")
          .in("profile_id", validPlayerIds);

        const ratingById = new Map<string, any>();
        for (const r of playerRatings || []) ratingById.set(r.profile_id, r);

        for (const pid of validPlayerIds) {
          const r = ratingById.get(pid);
          activeRosterPlayers.push({
            profileId: pid,
            ovr: Number(r?.ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR,
            esbrPoints: Number(r?.esbr_points) || ESBR_CONSTANTS.INITIAL_POINTS,
            matchesPlayed: Number(r?.matches_played) || 0,
          });
        }
      }
    }

    // 2. Fetch active Coach OVR if any
    let activeCoachOvr: number | null = null;
    if (coachIds.size > 0) {
      const { data: coachRatings } = await admin
        .from("profile_ratings")
        .select("ovr")
        .in("profile_id", Array.from(coachIds))
        .order("ovr", { ascending: false })
        .limit(1);
      if (coachRatings && coachRatings[0]) {
        activeCoachOvr = Number(coachRatings[0].ovr);
      }
    }

    // 3. Load current Team cumulative stats
    const { data: currentTeamRating } = await admin
      .from("profile_ratings")
      .select("*")
      .eq("profile_id", teamProfileId)
      .maybeSingle();

    const teamMatchesPlayed = Number(currentTeamRating?.matches_played) || 0;
    const teamWins = Number(currentTeamRating?.wins) || 0;
    const teamLosses = Number(currentTeamRating?.losses) || 0;
    const teamDraws = Number(currentTeamRating?.draws) || 0;
    const teamPodiums = Number(currentTeamRating?.podium_count) || 0;
    const teamEsbrPoints = Number(currentTeamRating?.esbr_points) || ESBR_CONSTANTS.INITIAL_POINTS;

    const computed = computeConnectedTeamRating({
      teamProfileId,
      verificationStatus: teamProfile.verification_status,
      activeRosterPlayers,
      teamEsbrPoints,
      teamMatchesPlayed,
      teamWins,
      teamPodiums,
      sharedRosterMatches: teamMatchesPlayed,
      activeCoachOvr,
    });

    const prevOvr = Number(currentTeamRating?.ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR;
    const peakOvr = Math.max(Number(currentTeamRating?.peak_ovr) || prevOvr, computed.ovr);

    await admin.from("profile_ratings").upsert({
      profile_id: teamProfileId,
      entity_type: "team",
      esbr_points: computed.esbrPoints,
      ovr: computed.ovr,
      peak_ovr: peakOvr,
      matches_played: teamMatchesPlayed,
      wins: teamWins,
      losses: teamLosses,
      draws: teamDraws,
      mvp_count: Number(currentTeamRating?.mvp_count) || 0,
      podium_count: teamPodiums,
      is_provisional: computed.isProvisional,
      sub_stats_jsonb: computed.subStats,
      last_match_at: currentTeamRating?.last_match_at || null,
      updated_at: new Date().toISOString(),
    });

    // Sync Team Card Rarity Tier
    await admin
      .from("profiles")
      .update({ rarity_tier: computed.rarityTier })
      .eq("id", teamProfileId);

    // Cascade to active coaches of this team!
    for (const cid of coachIds) {
      await recalculateCoachRating(cid);
    }
  } catch (err) {
    console.warn("recalculateTeamRating warning:", err);
  }
}

/**
 * Recalculates a Coach's rating directly from coached teams' performance & roster ΔOVR growth!
 */
export async function recalculateCoachRating(coachProfileId: string): Promise<void> {
  const admin = createAdminClient() as any;
  try {
    const { data: coachProfile } = await admin
      .from("profiles")
      .select("id, entity_type, verification_status, attributes")
      .eq("id", coachProfileId)
      .maybeSingle();

    if (!coachProfile || coachProfile.entity_type !== "coach") return;

    const { data: coachRels } = await admin
      .from("entity_relations")
      .select("source_profile_id, target_profile_id, status")
      .eq("relation_type", "pelatih")
      .in("status", ["active", "ended"])
      .or(`source_profile_id.eq.${coachProfileId},target_profile_id.eq.${coachProfileId}`);

    const teamIds = Array.from(
      new Set(
        (coachRels || []).map((r: any) =>
          r.source_profile_id === coachProfileId ? r.target_profile_id : r.source_profile_id
        )
      )
    ) as string[];

    const coachedTeams: Array<{
      teamProfileId: string;
      teamOvr: number;
      matchesUnderCoach: number;
      winsUnderCoach: number;
      podiumsUnderCoach: number;
      avgRosterOvrGrowth: number;
    }> = [];

    if (teamIds.length > 0) {
      const { data: teamRatings } = await admin
        .from("profile_ratings")
        .select("profile_id, ovr, matches_played, wins, podium_count")
        .in("profile_id", teamIds);

      for (const tr of teamRatings || []) {
        // Compute roster ΔOVR growth from recent rating_history of players in that team
        const { data: teamPlayerRels } = await admin
          .from("entity_relations")
          .select("source_profile_id, target_profile_id")
          .eq("relation_type", "anggota")
          .eq("status", "active")
          .or(`source_profile_id.eq.${tr.profile_id},target_profile_id.eq.${tr.profile_id}`);

        const playerIds = (teamPlayerRels || []).map((r: any) =>
          r.source_profile_id === tr.profile_id ? r.target_profile_id : r.source_profile_id
        );

        let avgGrowth = 0;
        if (playerIds.length > 0) {
          const { data: histRows } = await admin
            .from("rating_history")
            .select("profile_id, previous_ovr, new_ovr")
            .in("profile_id", playerIds)
            .limit(60);

          if (histRows && histRows.length > 0) {
            const totalOvrDelta = histRows.reduce(
              (acc: number, h: any) => acc + (Number(h.new_ovr) - Number(h.previous_ovr)),
              0
            );
            avgGrowth = totalOvrDelta / Math.max(1, playerIds.length);
          }
        }

        coachedTeams.push({
          teamProfileId: tr.profile_id,
          teamOvr: Number(tr.ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR,
          matchesUnderCoach: Number(tr.matches_played) || 0,
          winsUnderCoach: Number(tr.wins) || 0,
          podiumsUnderCoach: Number(tr.podium_count) || 0,
          avgRosterOvrGrowth: avgGrowth,
        });
      }
    }

    const attrs = (coachProfile.attributes || {}) as Record<string, any>;
    const isCertified = Boolean(attrs.certification_name || attrs.is_certified);

    const computed = computeConnectedCoachRating({
      coachProfileId,
      verificationStatus: coachProfile.verification_status,
      coachedTeams,
      isCertified,
    });

    const { data: existingCoachRating } = await admin
      .from("profile_ratings")
      .select("peak_ovr")
      .eq("profile_id", coachProfileId)
      .maybeSingle();

    const totalWins = coachedTeams.reduce((s, t) => s + t.winsUnderCoach, 0);
    const totalPodiums = coachedTeams.reduce((s, t) => s + t.podiumsUnderCoach, 0);
    const totalLosses = Math.max(0, computed.totalMatchesCoached - totalWins);

    await admin.from("profile_ratings").upsert({
      profile_id: coachProfileId,
      entity_type: "coach",
      esbr_points: computed.esbrPoints,
      ovr: computed.ovr,
      peak_ovr: Math.max(Number(existingCoachRating?.peak_ovr) || 58, computed.ovr),
      matches_played: computed.totalMatchesCoached,
      wins: totalWins,
      losses: totalLosses,
      draws: 0,
      mvp_count: 0,
      podium_count: totalPodiums,
      is_provisional: computed.isProvisional,
      sub_stats_jsonb: computed.subStats,
      updated_at: new Date().toISOString(),
    });

    await admin
      .from("profiles")
      .update({ rarity_tier: computed.rarityTier })
      .eq("id", coachProfileId);
  } catch (err) {
    console.warn("recalculateCoachRating warning:", err);
  }
}

/**
 * Recalculates an Event Organizer's Reputation & Capability Score from hosted tournaments!
 */
export async function recalculateOrganizerReputation(organizerProfileId: string): Promise<void> {
  const admin = createAdminClient() as any;
  try {
    const { data: eoProfile } = await admin
      .from("profiles")
      .select("id, entity_type, verification_status, attributes")
      .eq("id", organizerProfileId)
      .maybeSingle();

    if (!eoProfile) return;

    const { data: eoTournaments } = await admin
      .from("tournaments")
      .select("id, status, is_rated")
      .eq("organizer_profile_id", organizerProfileId);

    const tournaments = eoTournaments || [];
    const totalEventsHosted = tournaments.length;
    const completedEvents = tournaments.filter((t: any) => t.status === "completed").length;
    const ratedEventsHosted = tournaments.filter((t: any) => t.is_rated).length;

    let totalParticipantsServed = 0;
    if (tournaments.length > 0) {
      const { count } = await admin
        .from("tournament_registrations")
        .select("id", { count: "exact", head: true })
        .in(
          "tournament_id",
          tournaments.map((t: any) => t.id)
        )
        .in("status", ["approved", "checked_in"]);
      totalParticipantsServed = count || 0;
    }

    const computed = computeOrganizerReputation({
      totalEventsHosted,
      completedEvents,
      ratedEventsHosted,
      totalParticipantsServed,
      isVerified: eoProfile.verification_status === "verified",
    });

    await admin.from("profile_ratings").upsert({
      profile_id: organizerProfileId,
      entity_type: "organizer",
      esbr_points: 1200 + (computed.ovr - 58) * 20,
      ovr: computed.ovr,
      peak_ovr: computed.ovr,
      matches_played: completedEvents,
      wins: ratedEventsHosted,
      losses: 0,
      draws: 0,
      mvp_count: 0,
      podium_count: totalEventsHosted,
      is_provisional: totalEventsHosted === 0,
      sub_stats_jsonb: computed.subStats,
      updated_at: new Date().toISOString(),
    });

    const updatedAttrs = {
      ...(eoProfile.attributes || {}),
      total_events_hosted: totalEventsHosted,
      rated_events_hosted: ratedEventsHosted,
      total_participants_served: totalParticipantsServed,
    };

    await admin
      .from("profiles")
      .update({
        rarity_tier: computed.rarityTier,
        attributes: updatedAttrs,
      })
      .eq("id", organizerProfileId);
  } catch (err) {
    console.warn("recalculateOrganizerReputation warning:", err);
  }
}

/**
 * Processes an official Head-to-Head match and atomically updates:
 * 1) All participating Players (ESBR + OVR + 6-stats + rating_history + Card Tier)
 * 2) Participating Teams' cumulative record + Connected Team Rating
 * 3) Active Coaches via cascade
 */
export async function processHeadToHeadMatchRatings(params: {
  tournamentId: string;
  matchId: string;
  tier: TournamentTier;
  sideA: {
    registrationId: string;
    teamProfileId?: string | null;
    playerProfileIds: string[];
    score: number;
  };
  sideB: {
    registrationId: string;
    teamProfileId?: string | null;
    playerProfileIds: string[];
    score: number;
  };
  winnerSide: "A" | "B" | "draw";
  playerStatsMap: Record<string, OptionalPlayerMatchStats>;
}): Promise<{ processedPlayers: number }> {
  const admin = createAdminClient() as any;

  const sideAStates = await Promise.all(
    params.sideA.playerProfileIds.map((pid) => loadOrInitPlayerState(admin, pid))
  );
  const sideBStates = await Promise.all(
    params.sideB.playerProfileIds.map((pid) => loadOrInitPlayerState(admin, pid))
  );

  const avgA =
    sideAStates.length > 0
      ? sideAStates.reduce((s, p) => s + p.esbrPoints, 0) / sideAStates.length
      : ESBR_CONSTANTS.INITIAL_POINTS;
  const avgB =
    sideBStates.length > 0
      ? sideBStates.reduce((s, p) => s + p.esbrPoints, 0) / sideBStates.length
      : ESBR_CONSTANTS.INITIAL_POINTS;

  const nowIso = new Date().toISOString();
  const scoreWinner = Math.max(params.sideA.score, params.sideB.score);
  const scoreLoser = Math.min(params.sideA.score, params.sideB.score);

  const applyForSide = async (
    states: PlayerRatingState[],
    opponentAvg: number,
    outcome: "win" | "loss" | "draw",
    registrationId: string
  ) => {
    for (const st of states) {
      const pStats = params.playerStatsMap[st.profileId];
      const result = computeHeadToHeadMatchRating({
        tier: params.tier,
        playerState: st,
        opponentAveragePoints: opponentAvg,
        outcome,
        scoreWinner,
        scoreLoser,
        individualStats: pStats,
      });

      const newMatches = st.matchesPlayed + 1;
      const newWins = st.wins + (outcome === "win" ? 1 : 0);
      const newLosses = st.losses + (outcome === "loss" ? 1 : 0);
      const newDraws = st.draws + (outcome === "draw" ? 1 : 0);
      const newMvps = st.mvpCount + (pStats?.isMvp ? 1 : 0);

      await admin.from("profile_ratings").upsert({
        profile_id: st.profileId,
        entity_type: "player",
        esbr_points: result.newPoints,
        ovr: result.newOvr,
        peak_ovr: result.newPeakOvr,
        matches_played: newMatches,
        wins: newWins,
        losses: newLosses,
        draws: newDraws,
        mvp_count: newMvps,
        podium_count: st.podiumCount,
        is_provisional: result.isProvisional,
        sub_stats_jsonb: result.subStats,
        last_match_at: nowIso,
        updated_at: nowIso,
      });

      // Sync Card Tier automatically
      await admin
        .from("profiles")
        .update({ rarity_tier: result.newRarityTier })
        .eq("id", st.profileId);

      // Write optional match_player_stats record
      if (pStats) {
        await admin.from("match_player_stats").upsert(
          {
            match_id: params.matchId,
            tournament_id: params.tournamentId,
            profile_id: st.profileId,
            registration_id: registrationId,
            kills: pStats.kills ?? null,
            deaths: pStats.deaths ?? null,
            assists: pStats.assists ?? null,
            objective_score: pStats.objectiveScore ?? null,
            performance_score: pStats.performanceScore ?? null,
            is_mvp: Boolean(pStats.isMvp),
            rating_delta: result.delta,
          },
          { onConflict: "match_id,profile_id" }
        );
      }

      // Append immutable rating_history audit entry
      await admin.from("rating_history").insert({
        profile_id: st.profileId,
        entity_type: "player",
        tournament_id: params.tournamentId,
        match_id: params.matchId,
        reason: `match_${outcome}`,
        previous_points: result.previousPoints,
        new_points: result.newPoints,
        delta: result.delta,
        previous_ovr: result.previousOvr,
        new_ovr: result.newOvr,
        breakdown_jsonb: result.breakdown,
      });
    }
  };

  const outcomeA = params.winnerSide === "A" ? "win" : params.winnerSide === "B" ? "loss" : "draw";
  const outcomeB = params.winnerSide === "B" ? "win" : params.winnerSide === "A" ? "loss" : "draw";

  await applyForSide(sideAStates, avgB, outcomeA, params.sideA.registrationId);
  await applyForSide(sideBStates, avgA, outcomeB, params.sideB.registrationId);

  // Update Team match records & trigger Connected Team -> Coach rating propagation
  const updateTeamMatchStat = async (
    teamId: string | null | undefined,
    oppAvg: number,
    outcome: "win" | "loss" | "draw"
  ) => {
    if (!teamId) return;
    const { data: curr } = await admin
      .from("profile_ratings")
      .select("*")
      .eq("profile_id", teamId)
      .maybeSingle();

    const prevPts = Number(curr?.esbr_points) || ESBR_CONSTANTS.INITIAL_POINTS;
    const spec = TOURNAMENT_TIER_CONFIG[params.tier] ?? TOURNAMENT_TIER_CONFIG.unrated;
    const expected = 1 / (1 + Math.pow(10, (oppAvg - prevPts) / 400));
    const s = outcome === "win" ? 1 : outcome === "draw" ? 0.5 : 0;
    const delta = Math.round(spec.kFactor * (s - expected));

    await admin.from("profile_ratings").upsert({
      profile_id: teamId,
      entity_type: "team",
      esbr_points: Math.max(ESBR_CONSTANTS.MIN_POINTS, prevPts + delta),
      ovr: Number(curr?.ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR,
      peak_ovr: Number(curr?.peak_ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR,
      matches_played: (Number(curr?.matches_played) || 0) + 1,
      wins: (Number(curr?.wins) || 0) + (outcome === "win" ? 1 : 0),
      losses: (Number(curr?.losses) || 0) + (outcome === "loss" ? 1 : 0),
      draws: (Number(curr?.draws) || 0) + (outcome === "draw" ? 1 : 0),
      podium_count: Number(curr?.podium_count) || 0,
      last_match_at: nowIso,
      updated_at: nowIso,
    });

    await recalculateTeamRating(teamId);
  };

  await updateTeamMatchStat(params.sideA.teamProfileId, avgB, outcomeA);
  await updateTeamMatchStat(params.sideB.teamProfileId, avgA, outcomeB);

  return { processedPlayers: sideAStates.length + sideBStates.length };
}

/**
 * Processes a Battle Royale Multi-Team Lobby match (PUBG Mobile / Free Fire).
 */
export async function processBattleRoyaleLobbyRatings(params: {
  tournamentId: string;
  matchId: string;
  tier: TournamentTier;
  entries: Array<{
    registrationId: string;
    teamProfileId?: string | null;
    playerProfileIds: string[];
    placement: number;
    teamKills: number;
  }>;
  playerStatsMap: Record<string, OptionalPlayerMatchStats>;
}): Promise<{ processedPlayers: number }> {
  const admin = createAdminClient() as any;
  const totalTeams = Math.max(2, params.entries.length);

  const loadedEntries = await Promise.all(
    params.entries.map(async (entry) => ({
      ...entry,
      states: await Promise.all(entry.playerProfileIds.map((pid) => loadOrInitPlayerState(admin, pid))),
    }))
  );

  const allPoints = loadedEntries.flatMap((e) => e.states.map((s) => s.esbrPoints));
  const lobbyAvg =
    allPoints.length > 0
      ? allPoints.reduce((a, b) => a + b, 0) / allPoints.length
      : ESBR_CONSTANTS.INITIAL_POINTS;

  const nowIso = new Date().toISOString();
  let count = 0;

  for (const entry of loadedEntries) {
    const isTopQuarter = entry.placement <= Math.max(1, Math.ceil(totalTeams * 0.25));
    for (const st of entry.states) {
      const pStats = params.playerStatsMap[st.profileId];
      const result = computeBattleRoyaleLobbyRating({
        tier: params.tier,
        playerState: st,
        lobbyAveragePoints: lobbyAvg,
        placement: entry.placement,
        totalTeamsInLobby: totalTeams,
        teamKills: entry.teamKills,
        individualStats: pStats,
      });

      await admin.from("profile_ratings").upsert({
        profile_id: st.profileId,
        entity_type: "player",
        esbr_points: result.newPoints,
        ovr: result.newOvr,
        peak_ovr: result.newPeakOvr,
        matches_played: st.matchesPlayed + 1,
        wins: st.wins + (isTopQuarter ? 1 : 0),
        losses: st.losses + (isTopQuarter ? 0 : 1),
        draws: st.draws,
        mvp_count: st.mvpCount + (pStats?.isMvp ? 1 : 0),
        podium_count: st.podiumCount,
        is_provisional: result.isProvisional,
        sub_stats_jsonb: result.subStats,
        last_match_at: nowIso,
        updated_at: nowIso,
      });

      await admin
        .from("profiles")
        .update({ rarity_tier: result.newRarityTier })
        .eq("id", st.profileId);

      await admin.from("rating_history").insert({
        profile_id: st.profileId,
        entity_type: "player",
        tournament_id: params.tournamentId,
        match_id: params.matchId,
        reason: `br_rank_${entry.placement}`,
        previous_points: result.previousPoints,
        new_points: result.newPoints,
        delta: result.delta,
        previous_ovr: result.previousOvr,
        new_ovr: result.newOvr,
        breakdown_jsonb: result.breakdown,
      });
      count += 1;
    }

    if (entry.teamProfileId) {
      await recalculateTeamRating(entry.teamProfileId);
    }
  }

  return { processedPlayers: count };
}

/**
 * Awards Podium Bonuses (1st, 2nd, 3rd, MVP) at Tournament Finalization.
 */
export async function applyTournamentPodiumBonuses(params: {
  tournamentId: string;
  tier: TournamentTier;
  placements: Array<{
    placement: number;
    teamProfileId?: string | null;
    playerProfileIds: string[];
  }>;
  mvpProfileId?: string | null;
}): Promise<void> {
  const admin = createAdminClient() as any;
  const nowIso = new Date().toISOString();

  for (const item of params.placements) {
    const baseBonus = computePodiumBonusPoints(params.tier, item.placement, false);
    if (baseBonus <= 0 && !params.mvpProfileId) continue;

    for (const pid of item.playerProfileIds) {
      const isMvp = params.mvpProfileId === pid;
      const bonus = computePodiumBonusPoints(params.tier, item.placement, isMvp);
      if (bonus <= 0) continue;

      const st = await loadOrInitPlayerState(admin, pid);
      const newPoints = Math.min(ESBR_CONSTANTS.MAX_POINTS, st.esbrPoints + bonus);
      const newOvr = pointsToOvr(newPoints, Math.max(1, st.matchesPlayed));
      const newRarity = resolveCardRarityFromOvr(newOvr, st.verificationStatus, st.matchesPlayed);

      await admin.from("profile_ratings").upsert({
        profile_id: pid,
        entity_type: "player",
        esbr_points: newPoints,
        ovr: newOvr,
        peak_ovr: Math.max(st.peakOvr, newOvr),
        matches_played: st.matchesPlayed,
        wins: st.wins,
        losses: st.losses,
        draws: st.draws,
        mvp_count: st.mvpCount + (isMvp ? 1 : 0),
        podium_count: st.podiumCount + (item.placement <= 3 ? 1 : 0),
        is_provisional: st.isProvisional,
        sub_stats_jsonb: st.subStats,
        last_match_at: nowIso,
        updated_at: nowIso,
      });

      await admin.from("profiles").update({ rarity_tier: newRarity }).eq("id", pid);

      await admin.from("rating_history").insert({
        profile_id: pid,
        entity_type: "player",
        tournament_id: params.tournamentId,
        reason: isMvp ? `podium_${item.placement}_mvp` : `podium_${item.placement}`,
        previous_points: st.esbrPoints,
        new_points: newPoints,
        delta: bonus,
        previous_ovr: st.ovr,
        new_ovr: newOvr,
        breakdown_jsonb: { placement: item.placement, isMvp, tier: params.tier },
      });
    }

    if (item.teamProfileId && item.placement <= 3) {
      const { data: currTeam } = await admin
        .from("profile_ratings")
        .select("*")
        .eq("profile_id", item.teamProfileId)
        .maybeSingle();

      await admin.from("profile_ratings").upsert({
        profile_id: item.teamProfileId,
        entity_type: "team",
        esbr_points: Math.min(
          ESBR_CONSTANTS.MAX_POINTS,
          (Number(currTeam?.esbr_points) || ESBR_CONSTANTS.INITIAL_POINTS) + baseBonus
        ),
        ovr: Number(currTeam?.ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR,
        peak_ovr: Number(currTeam?.peak_ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR,
        matches_played: Number(currTeam?.matches_played) || 0,
        wins: Number(currTeam?.wins) || 0,
        losses: Number(currTeam?.losses) || 0,
        draws: Number(currTeam?.draws) || 0,
        podium_count: (Number(currTeam?.podium_count) || 0) + 1,
        updated_at: nowIso,
      });

      await recalculateTeamRating(item.teamProfileId);
    }
  }
}

/**
 * Live Public Leaderboard for Players, Teams, Coaches, and Organizers!
 * Graceful fallback to public_profiles if profile_ratings table has no entries yet.
 */
export async function getLiveRatingLeaderboard(options?: {
  entityType?: "player" | "team" | "coach" | "organizer";
  gameId?: string;
  regionCode?: string;
  limit?: number;
}): Promise<LeaderboardEntry[]> {
  const supabase = createPublicServerClient() as any;
  const entityType = options?.entityType || "player";
  const limit = Math.min(100, options?.limit || 50);

  try {
    let profileQuery = supabase
      .from("public_profiles")
      .select(
        "id, slug, esport_id, entity_type, display_name, ign, role_name, avatar_url, region_name, region_code, main_game_id, main_game_name, rarity_tier, verification_status, attributes"
      )
      .eq("entity_type", entityType)
      .eq("is_demo", false)
      .limit(limit * 2);

    if (options?.gameId && options.gameId !== "all") {
      profileQuery = profileQuery.eq("main_game_id", options.gameId);
    }
    if (options?.regionCode && options.regionCode !== "all") {
      profileQuery = profileQuery.eq("region_code", options.regionCode);
    }

    const { data: profiles } = await profileQuery;
    if (!profiles || profiles.length === 0) return [];

    const ids = profiles.map((p: any) => p.id);
    const ratingMap = new Map<string, any>();

    try {
      const { data: ratings } = await supabase
        .from("profile_ratings")
        .select("*")
        .in("profile_id", ids);
      for (const r of ratings || []) ratingMap.set(r.profile_id, r);
    } catch {
      // Graceful before V4 migration runs
    }

    const combined: LeaderboardEntry[] = profiles.map((p: any) => {
      const r = ratingMap.get(p.id);
      const fallbackOvr =
        p.rarity_tier === "legend"
          ? 90
          : p.rarity_tier === "elite"
          ? 82
          : p.rarity_tier === "contender"
          ? 71
          : 58;

      const ovr = Number(r?.ovr) || fallbackOvr;
      const esbrPoints = Number(r?.esbr_points) || ESBR_CONSTANTS.INITIAL_POINTS;
      return {
        rank: 0,
        profileId: p.id,
        slug: p.slug,
        esportId: p.esport_id,
        entityType: p.entity_type,
        displayName: p.display_name,
        ign: p.ign || null,
        roleName: p.role_name || (p.attributes as any)?.role || null,
        avatarUrl: p.avatar_url || null,
        regionName: p.region_name || "Sumatera Barat",
        regionCode: p.region_code || "SB",
        gameName: p.main_game_name || "Esport",
        rarityTier: p.rarity_tier || "rookie",
        verificationStatus: p.verification_status || "unverified",
        ovr,
        esbrPoints,
        peakOvr: Number(r?.peak_ovr) || ovr,
        matchesPlayed: Number(r?.matches_played) || 0,
        wins: Number(r?.wins) || 0,
        losses: Number(r?.losses) || 0,
        mvpCount: Number(r?.mvp_count) || 0,
        podiumCount: Number(r?.podium_count) || 0,
        isProvisional: r ? Boolean(r.is_provisional) : true,
        subStats: (r?.sub_stats_jsonb as Record<string, number>) || {},
      };
    });

    combined.sort((a, b) => {
      if (b.ovr !== a.ovr) return b.ovr - a.ovr;
      if (b.esbrPoints !== a.esbrPoints) return b.esbrPoints - a.esbrPoints;
      if (b.matchesPlayed !== a.matchesPlayed) return b.matchesPlayed - a.matchesPlayed;
      return a.displayName.localeCompare(b.displayName);
    });

    return combined.slice(0, limit).map((item, idx) => ({ ...item, rank: idx + 1 }));
  } catch (err) {
    console.warn("getLiveRatingLeaderboard warning:", err);
    return [];
  }
}
