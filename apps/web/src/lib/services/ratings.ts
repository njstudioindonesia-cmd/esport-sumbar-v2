import { createAdminClient, createPublicServerClient } from "@/lib/supabase/server";
import { getBulkActiveRelationsMap } from "@/lib/services/relations";
import {
  ESBR_CONSTANTS,
  TOURNAMENT_TIER_CONFIG,
  applyPodiumBonusToFourPillars,
  computeBattleRoyaleLobbyRating,
  computeConnectedCoachRating,
  computeConnectedTeamRating,
  computeHeadToHeadMatchRating,
  computeOrganizerReputation,
  computePlayerOvrFromFourPillars,
  computePodiumBonusPoints,
  createInitialPlayerRatingState,
  isValidSpecialCardType,
  normalizePlayerSubAttributes,
  resolveCardRarityFromOvr,
  type OptionalPlayerMatchStats,
  type PlayerRatingState,
  type SpecialCardType,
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
  mainGameShort?: string | null;
  rarityTier: string;
  specialCardType?: SpecialCardType | null;
  specialCardLabel?: string | null;
  specialCardGrantedAt?: string | null;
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
  teamAffiliation?: { name: string; logoUrl?: string; slug?: string };
  communityAffiliation?: { name: string; logoUrl?: string; slug?: string };
}

interface RatingHistoryContext {
  tournamentId?: string | null;
  matchId?: string | null;
  reason?: string;
}

function assertDbSuccess(context: string, error: any): void {
  if (error) {
    console.error(`[ESBR Ratings] ${context} failed:`, error);
    throw new Error(`${context}: ${error.message || "Database write error"}`);
  }
}

/**
 * Safely upserts into public.profile_ratings with graceful fallback if
 * base_team_esbr_points column is not yet present before V6 migration runs.
 */
async function upsertProfileRatingSafely(
  admin: any,
  payload: Record<string, any>,
  context: string
): Promise<void> {
  const { error } = await admin.from("profile_ratings").upsert(payload);
  if (!error) return;

  if (
    "base_team_esbr_points" in payload &&
    (error.code === "42703" ||
      String(error.message || "").toLowerCase().includes("base_team_esbr_points"))
  ) {
    const { base_team_esbr_points: _omitted, ...legacyPayload } = payload;
    const { error: retryErr } = await admin
      .from("profile_ratings")
      .upsert(legacyPayload);
    assertDbSuccess(`${context} (legacy fallback)`, retryErr);
    return;
  }

  assertDbSuccess(context, error);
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
  const fallbackOvr = Number(ratingRow.ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR;
  const normalizedSub = normalizePlayerSubAttributes(sub, fallbackOvr);
  const syncedOvr = Number(ratingRow.ovr) || computePlayerOvrFromFourPillars(normalizedSub);
  return {
    profileId,
    esbrPoints: Number(ratingRow.esbr_points) || ESBR_CONSTANTS.INITIAL_POINTS,
    ovr: syncedOvr,
    peakOvr:
      Number(ratingRow.peak_ovr) ||
      syncedOvr ||
      ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR,
    matchesPlayed: Number(ratingRow.matches_played) || 0,
    wins: Number(ratingRow.wins) || 0,
    losses: Number(ratingRow.losses) || 0,
    draws: Number(ratingRow.draws) || 0,
    mvpCount: Number(ratingRow.mvp_count) || 0,
    podiumCount: Number(ratingRow.podium_count) || 0,
    isProvisional: Boolean(ratingRow.is_provisional),
    verificationStatus: profileRow?.verification_status || "unverified",
    subStats: normalizedSub,
  };
}

/**
 * Recalculates a Team's rating directly from its active roster Player Ratings,
 * raw match-earned base_team_esbr_points (never feeding back blended esbr_points),
 * roster synergy, and active Coach rating!
 */
export async function recalculateTeamRating(
  teamProfileId: string,
  historyContext?: RatingHistoryContext
): Promise<void> {
  const admin = createAdminClient() as any;
  try {
    const { data: teamProfile, error: profErr } = await admin
      .from("profiles")
      .select("id, entity_type, main_game_id, verification_status")
      .eq("id", teamProfileId)
      .maybeSingle();

    if (profErr || !teamProfile || teamProfile.entity_type !== "team") return;

    // 1. Find all active roster players & active coach connected to this specific division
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
        .select("id, entity_type, main_game_id")
        .in("id", rosterArray)
        .eq("entity_type", "player");

      // Isolasi murni per divisi game: hanya agregasi pemain dengan cabang game yang sama persis!
      const validPlayerIds = (rosterProfiles || [])
        .filter(
          (p: any) =>
            !teamProfile.main_game_id || p.main_game_id === teamProfile.main_game_id
        )
        .map((p: any) => p.id);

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

    // 2. Fetch active Coach OVR if any (strict same-game division isolation)
    let activeCoachOvr: number | null = null;
    if (coachIds.size > 0) {
      const { data: coachProfiles } = await admin
        .from("profiles")
        .select("id, main_game_id")
        .in("id", Array.from(coachIds))
        .eq("entity_type", "coach");

      const validCoachIds = (coachProfiles || [])
        .filter(
          (c: any) =>
            !teamProfile.main_game_id || c.main_game_id === teamProfile.main_game_id
        )
        .map((c: any) => c.id);

      if (validCoachIds.length > 0) {
        const { data: coachRatings } = await admin
          .from("profile_ratings")
          .select("ovr")
          .in("profile_id", validCoachIds)
          .order("ovr", { ascending: false })
          .limit(1);
        if (coachRatings && coachRatings[0]) {
          activeCoachOvr = Number(coachRatings[0].ovr);
        }
      }
    }

    // 3. Load current Team cumulative stats & true unblended base_team_esbr_points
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

    // Anti-drift fix: ALWAYS feed true match-earned base_team_esbr_points (default 1200),
    // NEVER feed back previously blended esbr_points!
    const baseTeamEsbrPoints =
      typeof currentTeamRating?.base_team_esbr_points === "number" &&
      Number.isFinite(currentTeamRating.base_team_esbr_points)
        ? currentTeamRating.base_team_esbr_points
        : ESBR_CONSTANTS.INITIAL_POINTS;

    const prevDisplayedPoints =
      Number(currentTeamRating?.esbr_points) || ESBR_CONSTANTS.INITIAL_POINTS;
    const prevOvr = Number(currentTeamRating?.ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR;

    const computed = computeConnectedTeamRating({
      teamProfileId,
      verificationStatus: teamProfile.verification_status,
      activeRosterPlayers,
      teamEsbrPoints: baseTeamEsbrPoints,
      teamMatchesPlayed,
      teamWins,
      teamPodiums,
      sharedRosterMatches: teamMatchesPlayed,
      activeCoachOvr,
    });

    const peakOvr = Math.max(Number(currentTeamRating?.peak_ovr) || prevOvr, computed.ovr);

    await upsertProfileRatingSafely(
      admin,
      {
        profile_id: teamProfileId,
        entity_type: "team",
        esbr_points: computed.esbrPoints,
        base_team_esbr_points: baseTeamEsbrPoints,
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
      },
      `recalculateTeamRating upsert (${teamProfileId})`
    );

    // Sync Team Card Rarity Tier
    const { error: rarityErr } = await admin
      .from("profiles")
      .update({ rarity_tier: computed.rarityTier })
      .eq("id", teamProfileId);
    assertDbSuccess(`recalculateTeamRating rarity update (${teamProfileId})`, rarityErr);

    // Log team rating history when triggered by match or podium finalization
    if (historyContext?.reason) {
      const { error: histErr } = await admin.from("rating_history").insert({
        profile_id: teamProfileId,
        entity_type: "team",
        tournament_id: historyContext.tournamentId || null,
        match_id: historyContext.matchId || null,
        reason: historyContext.reason,
        previous_points: prevDisplayedPoints,
        new_points: computed.esbrPoints,
        delta: computed.esbrPoints - prevDisplayedPoints,
        previous_ovr: prevOvr,
        new_ovr: computed.ovr,
        breakdown_jsonb: {
          baseTeamEsbrPoints,
          rosterAverageOvr: computed.rosterAverageOvr,
          activeCoreCount: computed.activeCoreCount,
        },
      });
      assertDbSuccess(`recalculateTeamRating history insert (${teamProfileId})`, histErr);
    }

    // Cascade to active coaches of this team
    for (const cid of coachIds) {
      await recalculateCoachRating(cid, historyContext);
    }
  } catch (err) {
    console.error("recalculateTeamRating error:", err);
  }
}

/**
 * Recalculates a Coach's rating directly from coached teams' performance & roster ΔOVR growth!
 */
export async function recalculateCoachRating(
  coachProfileId: string,
  historyContext?: RatingHistoryContext
): Promise<void> {
  const admin = createAdminClient() as any;
  try {
    const { data: coachProfile, error: profErr } = await admin
      .from("profiles")
      .select("id, entity_type, verification_status, attributes")
      .eq("id", coachProfileId)
      .maybeSingle();

    if (profErr || !coachProfile || coachProfile.entity_type !== "coach") return;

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
      lossesUnderCoach: number;
      drawsUnderCoach: number;
      podiumsUnderCoach: number;
      avgRosterOvrGrowth: number;
    }> = [];

    if (teamIds.length > 0) {
      const { data: teamRatings } = await admin
        .from("profile_ratings")
        .select("profile_id, ovr, matches_played, wins, losses, draws, podium_count")
        .in("profile_id", teamIds);

      for (const tr of teamRatings || []) {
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
          // Order recent rating_history explicitly by created_at DESC for accurate recent tenure growth
          const { data: histRows } = await admin
            .from("rating_history")
            .select("profile_id, previous_ovr, new_ovr, created_at")
            .in("profile_id", playerIds)
            .order("created_at", { ascending: false })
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
          lossesUnderCoach: Number(tr.losses) || 0,
          drawsUnderCoach: Number(tr.draws) || 0,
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
      .select("esbr_points, ovr, peak_ovr")
      .eq("profile_id", coachProfileId)
      .maybeSingle();

    const prevPoints =
      Number(existingCoachRating?.esbr_points) || ESBR_CONSTANTS.INITIAL_POINTS;
    const prevOvr =
      Number(existingCoachRating?.ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR;

    const totalWins = coachedTeams.reduce((s, t) => s + t.winsUnderCoach, 0);
    const totalDraws = coachedTeams.reduce((s, t) => s + t.drawsUnderCoach, 0);
    const totalPodiums = coachedTeams.reduce((s, t) => s + t.podiumsUnderCoach, 0);
    const rawLosses = coachedTeams.reduce((s, t) => s + t.lossesUnderCoach, 0);
    const totalLosses = Math.max(
      rawLosses,
      Math.max(0, computed.totalMatchesCoached - totalWins - totalDraws)
    );

    const { error: upsertErr } = await admin.from("profile_ratings").upsert({
      profile_id: coachProfileId,
      entity_type: "coach",
      esbr_points: computed.esbrPoints,
      ovr: computed.ovr,
      peak_ovr: Math.max(Number(existingCoachRating?.peak_ovr) || 58, computed.ovr),
      matches_played: computed.totalMatchesCoached,
      wins: totalWins,
      losses: totalLosses,
      draws: totalDraws,
      mvp_count: 0,
      podium_count: totalPodiums,
      is_provisional: computed.isProvisional,
      sub_stats_jsonb: computed.subStats,
      updated_at: new Date().toISOString(),
    });
    assertDbSuccess(`recalculateCoachRating upsert (${coachProfileId})`, upsertErr);

    const { error: rarityErr } = await admin
      .from("profiles")
      .update({ rarity_tier: computed.rarityTier })
      .eq("id", coachProfileId);
    assertDbSuccess(`recalculateCoachRating rarity update (${coachProfileId})`, rarityErr);

    if (historyContext?.reason) {
      const { error: histErr } = await admin.from("rating_history").insert({
        profile_id: coachProfileId,
        entity_type: "coach",
        tournament_id: historyContext.tournamentId || null,
        match_id: historyContext.matchId || null,
        reason: `coach_${historyContext.reason}`,
        previous_points: prevPoints,
        new_points: computed.esbrPoints,
        delta: computed.esbrPoints - prevPoints,
        previous_ovr: prevOvr,
        new_ovr: computed.ovr,
        breakdown_jsonb: {
          coachedTeamsCount: coachedTeams.length,
          totalMatchesCoached: computed.totalMatchesCoached,
          totalWins,
          totalDraws,
          totalPodiums,
        },
      });
      assertDbSuccess(`recalculateCoachRating history insert (${coachProfileId})`, histErr);
    }
  } catch (err) {
    console.error("recalculateCoachRating error:", err);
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

    const { error: upsertErr } = await admin.from("profile_ratings").upsert({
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
    assertDbSuccess(`recalculateOrganizerReputation upsert (${organizerProfileId})`, upsertErr);

    const updatedAttrs = {
      ...(eoProfile.attributes || {}),
      total_events_hosted: totalEventsHosted,
      rated_events_hosted: ratedEventsHosted,
      total_participants_served: totalParticipantsServed,
    };

    const { error: profErr } = await admin
      .from("profiles")
      .update({
        rarity_tier: computed.rarityTier,
        attributes: updatedAttrs,
      })
      .eq("id", organizerProfileId);
    assertDbSuccess(`recalculateOrganizerReputation profile update (${organizerProfileId})`, profErr);
  } catch (err) {
    console.error("recalculateOrganizerReputation error:", err);
  }
}

/**
 * Processes an official Head-to-Head match and atomically updates:
 * 1) All participating Players (ESBR + OVR + 6-stats + rating_history + Card Tier)
 * 2) Participating Teams' cumulative record + true base_team_esbr_points + Connected Team Rating
 * 3) Active Coaches via cascade
 *
 * Returns early with skipped: true for unrated tournaments without polluting official stats or history.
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
}): Promise<{ processedPlayers: number; skipped?: boolean }> {
  const tierSpec = TOURNAMENT_TIER_CONFIG[params.tier] ?? TOURNAMENT_TIER_CONFIG.unrated;
  if (params.tier === "unrated" || tierSpec.kFactor === 0) {
    return { processedPlayers: 0, skipped: true };
  }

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

      const { error: ratingErr } = await admin.from("profile_ratings").upsert({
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
      assertDbSuccess(`H2H player rating upsert (${st.profileId})`, ratingErr);

      const { error: rarityErr } = await admin
        .from("profiles")
        .update({ rarity_tier: result.newRarityTier })
        .eq("id", st.profileId);
      assertDbSuccess(`H2H player rarity update (${st.profileId})`, rarityErr);

      if (pStats) {
        const { error: statsErr } = await admin.from("match_player_stats").upsert(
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
        assertDbSuccess(`H2H match_player_stats upsert (${st.profileId})`, statsErr);
      }

      const { error: histErr } = await admin.from("rating_history").insert({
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
      assertDbSuccess(`H2H rating_history insert (${st.profileId})`, histErr);
    }
  };

  const outcomeA = params.winnerSide === "A" ? "win" : params.winnerSide === "B" ? "loss" : "draw";
  const outcomeB = params.winnerSide === "B" ? "win" : params.winnerSide === "A" ? "loss" : "draw";

  await applyForSide(sideAStates, avgB, outcomeA, params.sideA.registrationId);
  await applyForSide(sideBStates, avgA, outcomeB, params.sideB.registrationId);

  // Update Team match records using unblended base_team_esbr_points & trigger Team -> Coach propagation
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

    const prevBasePts =
      typeof curr?.base_team_esbr_points === "number" &&
      Number.isFinite(curr.base_team_esbr_points)
        ? curr.base_team_esbr_points
        : ESBR_CONSTANTS.INITIAL_POINTS;

    const rawDelta =
      outcome === "win"
        ? Math.round(tierSpec.kFactor * 0.45)
        : outcome === "draw"
        ? Math.round(tierSpec.kFactor * 0.18)
        : 0;
    const clampedDelta = Math.max(0, Math.min(tierSpec.maxMatchDelta, rawDelta));
    const newBasePts = Math.min(
      ESBR_CONSTANTS.MAX_POINTS,
      Math.max(ESBR_CONSTANTS.MIN_POINTS, prevBasePts + clampedDelta)
    );

    await upsertProfileRatingSafely(
      admin,
      {
        profile_id: teamId,
        entity_type: "team",
        esbr_points: Number(curr?.esbr_points) || ESBR_CONSTANTS.INITIAL_POINTS,
        base_team_esbr_points: newBasePts,
        ovr: Number(curr?.ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR,
        peak_ovr: Number(curr?.peak_ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR,
        matches_played: (Number(curr?.matches_played) || 0) + 1,
        wins: (Number(curr?.wins) || 0) + (outcome === "win" ? 1 : 0),
        losses: (Number(curr?.losses) || 0) + (outcome === "loss" ? 1 : 0),
        draws: (Number(curr?.draws) || 0) + (outcome === "draw" ? 1 : 0),
        podium_count: Number(curr?.podium_count) || 0,
        last_match_at: nowIso,
        updated_at: nowIso,
      },
      `H2H team base stat upsert (${teamId})`
    );

    await recalculateTeamRating(teamId, {
      tournamentId: params.tournamentId,
      matchId: params.matchId,
      reason: `team_match_${outcome}`,
    });
  };

  await updateTeamMatchStat(params.sideA.teamProfileId, avgB, outcomeA);
  await updateTeamMatchStat(params.sideB.teamProfileId, avgA, outcomeB);

  return { processedPlayers: sideAStates.length + sideBStates.length };
}

/**
 * Processes a Battle Royale Multi-Team Lobby match (PUBG Mobile / Free Fire).
 * Updates both Player ratings AND Team match counters + base_team_esbr_points before cascading.
 * Returns early with skipped: true for unrated tournaments.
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
}): Promise<{ processedPlayers: number; skipped?: boolean }> {
  const tierSpec = TOURNAMENT_TIER_CONFIG[params.tier] ?? TOURNAMENT_TIER_CONFIG.unrated;
  if (params.tier === "unrated" || tierSpec.kFactor === 0) {
    return { processedPlayers: 0, skipped: true };
  }

  const admin = createAdminClient() as any;
  const totalTeams = Math.max(2, params.entries.length);

  const loadedEntries = await Promise.all(
    params.entries.map(async (entry) => ({
      ...entry,
      states: await Promise.all(
        entry.playerProfileIds.map((pid) => loadOrInitPlayerState(admin, pid))
      ),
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
    const safePlacement = Math.min(totalTeams, Math.max(1, entry.placement));
    const isTopQuarter = safePlacement <= Math.max(1, Math.ceil(totalTeams * 0.25));

    for (const st of entry.states) {
      const pStats = params.playerStatsMap[st.profileId];
      const result = computeBattleRoyaleLobbyRating({
        tier: params.tier,
        playerState: st,
        lobbyAveragePoints: lobbyAvg,
        placement: safePlacement,
        totalTeamsInLobby: totalTeams,
        teamKills: entry.teamKills,
        individualStats: pStats,
      });

      const { error: ratingErr } = await admin.from("profile_ratings").upsert({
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
      assertDbSuccess(`BR player rating upsert (${st.profileId})`, ratingErr);

      const { error: rarityErr } = await admin
        .from("profiles")
        .update({ rarity_tier: result.newRarityTier })
        .eq("id", st.profileId);
      assertDbSuccess(`BR player rarity update (${st.profileId})`, rarityErr);

      if (pStats) {
        const { error: statsErr } = await admin.from("match_player_stats").upsert(
          {
            match_id: params.matchId,
            tournament_id: params.tournamentId,
            profile_id: st.profileId,
            registration_id: entry.registrationId,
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
        assertDbSuccess(`BR match_player_stats upsert (${st.profileId})`, statsErr);
      }

      const { error: histErr } = await admin.from("rating_history").insert({
        profile_id: st.profileId,
        entity_type: "player",
        tournament_id: params.tournamentId,
        match_id: params.matchId,
        reason: `br_rank_${safePlacement}`,
        previous_points: result.previousPoints,
        new_points: result.newPoints,
        delta: result.delta,
        previous_ovr: result.previousOvr,
        new_ovr: result.newOvr,
        breakdown_jsonb: result.breakdown,
      });
      assertDbSuccess(`BR rating_history insert (${st.profileId})`, histErr);
      count += 1;
    }

    // Update Battle Royale Team cumulative stats & base_team_esbr_points BEFORE cascading recalculateTeamRating
    if (entry.teamProfileId) {
      const { data: currTeam } = await admin
        .from("profile_ratings")
        .select("*")
        .eq("profile_id", entry.teamProfileId)
        .maybeSingle();

      const prevBasePts =
        typeof currTeam?.base_team_esbr_points === "number" &&
        Number.isFinite(currTeam.base_team_esbr_points)
          ? currTeam.base_team_esbr_points
          : ESBR_CONSTANTS.INITIAL_POINTS;

      const placementScore = (totalTeams - safePlacement) / (totalTeams - 1);
      const killBonusScore = Math.min(0.15, Math.max(0, (entry.teamKills || 0) * 0.015));
      const actualScore = Math.min(1, Math.max(0, placementScore * 0.85 + killBonusScore));
      const rawDelta = actualScore >= 0.45 ? Math.round(tierSpec.kFactor * 0.5 * actualScore) : 0;
      const clampedDelta = Math.max(0, Math.min(tierSpec.maxMatchDelta, rawDelta));
      const newBasePts = Math.min(
        ESBR_CONSTANTS.MAX_POINTS,
        Math.max(ESBR_CONSTANTS.MIN_POINTS, prevBasePts + clampedDelta)
      );

      await upsertProfileRatingSafely(
        admin,
        {
          profile_id: entry.teamProfileId,
          entity_type: "team",
          esbr_points: Number(currTeam?.esbr_points) || ESBR_CONSTANTS.INITIAL_POINTS,
          base_team_esbr_points: newBasePts,
          ovr: Number(currTeam?.ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR,
          peak_ovr: Number(currTeam?.peak_ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR,
          matches_played: (Number(currTeam?.matches_played) || 0) + 1,
          wins: (Number(currTeam?.wins) || 0) + (isTopQuarter ? 1 : 0),
          losses: (Number(currTeam?.losses) || 0) + (isTopQuarter ? 0 : 1),
          draws: Number(currTeam?.draws) || 0,
          podium_count: Number(currTeam?.podium_count) || 0,
          last_match_at: nowIso,
          updated_at: nowIso,
        },
        `BR team base stat upsert (${entry.teamProfileId})`
      );

      await recalculateTeamRating(entry.teamProfileId, {
        tournamentId: params.tournamentId,
        matchId: params.matchId,
        reason: `team_br_rank_${safePlacement}`,
      });
    }
  }

  return { processedPlayers: count };
}

/**
 * Awards Podium Bonuses (1st, 2nd, 3rd, MVP) at Tournament Finalization.
 * Ensures Tournament MVP receives MVP bonus + mvp_count even if not on a top-3 podium team,
 * updates sub_stats_jsonb, and logs rating_history for Players, Teams, and Coaches.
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
  const tierSpec = TOURNAMENT_TIER_CONFIG[params.tier] ?? TOURNAMENT_TIER_CONFIG.unrated;
  if (params.tier === "unrated" || tierSpec.tierWeight === 0) {
    return;
  }

  const admin = createAdminClient() as any;
  const nowIso = new Date().toISOString();
  const processedPlayers = new Set<string>();
  let mvpCredited = false;

  for (const item of params.placements) {
    const baseBonus = computePodiumBonusPoints(params.tier, item.placement, false);

    for (const pid of item.playerProfileIds) {
      if (processedPlayers.has(pid)) continue;
      const isMvp = Boolean(params.mvpProfileId && params.mvpProfileId === pid);
      const bonus = computePodiumBonusPoints(params.tier, item.placement, isMvp);
      if (bonus <= 0) continue;

      processedPlayers.add(pid);
      if (isMvp) mvpCredited = true;

      const st = await loadOrInitPlayerState(admin, pid);
      const newPoints = Math.min(ESBR_CONSTANTS.MAX_POINTS, st.esbrPoints + bonus);
      const newSubStats = applyPodiumBonusToFourPillars(
        st.subStats,
        params.tier,
        item.placement,
        isMvp
      );
      const newOvr = Math.max(st.ovr, computePlayerOvrFromFourPillars(newSubStats));
      const newRarity = resolveCardRarityFromOvr(newOvr, st.verificationStatus, st.matchesPlayed);

      const { error: ratingErr } = await admin.from("profile_ratings").upsert({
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
        sub_stats_jsonb: newSubStats,
        last_match_at: nowIso,
        updated_at: nowIso,
      });
      assertDbSuccess(`Podium player rating upsert (${pid})`, ratingErr);

      const { error: rarityErr } = await admin
        .from("profiles")
        .update({ rarity_tier: newRarity })
        .eq("id", pid);
      assertDbSuccess(`Podium player rarity update (${pid})`, rarityErr);

      const { error: histErr } = await admin.from("rating_history").insert({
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
      assertDbSuccess(`Podium player history insert (${pid})`, histErr);
    }

    if (item.teamProfileId && item.placement <= 3 && baseBonus > 0) {
      const { data: currTeam } = await admin
        .from("profile_ratings")
        .select("*")
        .eq("profile_id", item.teamProfileId)
        .maybeSingle();

      const prevBasePts =
        typeof currTeam?.base_team_esbr_points === "number" &&
        Number.isFinite(currTeam.base_team_esbr_points)
          ? currTeam.base_team_esbr_points
          : ESBR_CONSTANTS.INITIAL_POINTS;

      const newBasePts = Math.min(ESBR_CONSTANTS.MAX_POINTS, prevBasePts + baseBonus);

      await upsertProfileRatingSafely(
        admin,
        {
          profile_id: item.teamProfileId,
          entity_type: "team",
          esbr_points: Number(currTeam?.esbr_points) || ESBR_CONSTANTS.INITIAL_POINTS,
          base_team_esbr_points: newBasePts,
          ovr: Number(currTeam?.ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR,
          peak_ovr: Number(currTeam?.peak_ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR,
          matches_played: Number(currTeam?.matches_played) || 0,
          wins: Number(currTeam?.wins) || 0,
          losses: Number(currTeam?.losses) || 0,
          draws: Number(currTeam?.draws) || 0,
          podium_count: (Number(currTeam?.podium_count) || 0) + 1,
          updated_at: nowIso,
        },
        `Podium team base stat upsert (${item.teamProfileId})`
      );

      await recalculateTeamRating(item.teamProfileId, {
        tournamentId: params.tournamentId,
        reason: `team_podium_${item.placement}`,
      });
    }
  }

  // Standalone Tournament MVP credit even when the MVP's team finished outside Top-3 podium
  if (params.mvpProfileId && !mvpCredited) {
    const mvpBonus = computePodiumBonusPoints(params.tier, 0, true);
    if (mvpBonus > 0) {
      const pid = params.mvpProfileId;
      const st = await loadOrInitPlayerState(admin, pid);
      const newPoints = Math.min(ESBR_CONSTANTS.MAX_POINTS, st.esbrPoints + mvpBonus);
      const newSubStats = applyPodiumBonusToFourPillars(
        st.subStats,
        params.tier,
        0,
        true
      );
      const newOvr = Math.max(st.ovr, computePlayerOvrFromFourPillars(newSubStats));
      const newRarity = resolveCardRarityFromOvr(newOvr, st.verificationStatus, st.matchesPlayed);

      const { error: ratingErr } = await admin.from("profile_ratings").upsert({
        profile_id: pid,
        entity_type: "player",
        esbr_points: newPoints,
        ovr: newOvr,
        peak_ovr: Math.max(st.peakOvr, newOvr),
        matches_played: st.matchesPlayed,
        wins: st.wins,
        losses: st.losses,
        draws: st.draws,
        mvp_count: st.mvpCount + 1,
        podium_count: st.podiumCount,
        is_provisional: st.isProvisional,
        sub_stats_jsonb: newSubStats,
        last_match_at: nowIso,
        updated_at: nowIso,
      });
      assertDbSuccess(`Standalone MVP player rating upsert (${pid})`, ratingErr);

      const { error: rarityErr } = await admin
        .from("profiles")
        .update({ rarity_tier: newRarity })
        .eq("id", pid);
      assertDbSuccess(`Standalone MVP player rarity update (${pid})`, rarityErr);

      const { error: histErr } = await admin.from("rating_history").insert({
        profile_id: pid,
        entity_type: "player",
        tournament_id: params.tournamentId,
        reason: "tournament_mvp",
        previous_points: st.esbrPoints,
        new_points: newPoints,
        delta: mvpBonus,
        previous_ovr: st.ovr,
        new_ovr: newOvr,
        breakdown_jsonb: { placement: null, isMvp: true, tier: params.tier },
      });
      assertDbSuccess(`Standalone MVP history insert (${pid})`, histErr);

      // Cascade to active team(s) of standalone MVP so Team & Coach OVR stay synchronized
      const { data: mvpTeamRels } = await admin
        .from("entity_relations")
        .select("source_profile_id, target_profile_id")
        .eq("relation_type", "anggota")
        .eq("status", "active")
        .or(`source_profile_id.eq.${pid},target_profile_id.eq.${pid}`);

      for (const rel of mvpTeamRels || []) {
        const teamId = rel.source_profile_id === pid ? rel.target_profile_id : rel.source_profile_id;
        if (teamId) {
          await recalculateTeamRating(teamId, {
            tournamentId: params.tournamentId,
            reason: "team_roster_mvp",
          });
        }
      }
    }
  }
}

/**
 * Live Public Leaderboard for Players, Teams, Coaches, and Organizers!
 * M-04 Fix: Filters by entityType, gameId, regionCode, approval_status, and optional search
 * AT QUERY LEVEL ordered by OVR / ESBR points BEFORE slicing so players/teams in specific
 * games or regions never vanish when outside the global top 100.
 */
export async function getLiveRatingLeaderboard(options?: {
  entityType?: "player" | "team" | "coach" | "organizer";
  gameId?: string;
  regionCode?: string;
  search?: string;
  limit?: number;
}): Promise<LeaderboardEntry[]> {
  const supabase = createPublicServerClient() as any;
  const entityType = options?.entityType || "player";
  const limit = Math.min(100, Math.max(1, options?.limit || 50));
  const safeSearch = (options?.search || "")
    .replace(/[\\%_(),*;]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);

  try {
    // Resolve regionId from regionCode once so joined profile_ratings query can filter directly
    let resolvedRegionId: string | null = null;
    if (options?.regionCode && options.regionCode !== "all") {
      const { data: regRow } = await supabase
        .from("regions")
        .select("id")
        .eq("code", options.regionCode)
        .maybeSingle();
      resolvedRegionId = regRow?.id || null;
      if (!resolvedRegionId) {
        return [];
      }
    }

    // Step 1: Query top-rated profiles directly from profile_ratings INNER JOIN profiles
    // ordered by ovr DESC, esbr_points DESC, matches_played DESC AFTER applying all filters.
    const ratedProfilesMap = new Map<string, any>();
    const ratingMap = new Map<string, any>();

    const runJoinedRatingsQuery = async (withSpecialAndApproval: boolean) => {
      const profileCols = withSpecialAndApproval
        ? "id, slug, esport_id, entity_type, display_name, ign, role_name, avatar_url, region_id, main_game_id, rarity_tier, special_card_type, special_card_label, special_card_granted_at, verification_status, approval_status, is_demo, is_published, attributes, regions(name, code), games(name, short_name)"
        : "id, slug, esport_id, entity_type, display_name, ign, role_name, avatar_url, region_id, main_game_id, rarity_tier, verification_status, is_demo, is_published, attributes, regions(name, code), games(name, short_name)";

      let q = supabase
        .from("profile_ratings")
        .select(`*, profile:profiles!inner(${profileCols})`)
        .eq("entity_type", entityType)
        .eq("profile.entity_type", entityType)
        .eq("profile.is_demo", false)
        .eq("profile.is_published", true)
        .neq("profile.verification_status", "draft")
        .neq("profile.verification_status", "suspended")
        .order("ovr", { ascending: false })
        .order("esbr_points", { ascending: false })
        .order("matches_played", { ascending: false })
        .limit(limit);

      if (withSpecialAndApproval) {
        q = q.or("approval_status.is.null,approval_status.eq.approved", {
          referencedTable: "profiles",
        });
      }
      if (options?.gameId && options.gameId !== "all") {
        q = q.eq("profile.main_game_id", options.gameId);
      }
      if (resolvedRegionId) {
        q = q.eq("profile.region_id", resolvedRegionId);
      }
      if (safeSearch) {
        q = q.or(
          `display_name.ilike.%${safeSearch}%,ign.ilike.%${safeSearch}%,esport_id.ilike.%${safeSearch}%`,
          { referencedTable: "profiles" }
        );
      }
      return q;
    };

    let joinedRes = await runJoinedRatingsQuery(true);
    if (
      joinedRes.error &&
      (joinedRes.error.code === "42703" ||
        String(joinedRes.error.message || "").toLowerCase().includes("column"))
    ) {
      joinedRes = await runJoinedRatingsQuery(false);
    }

    if (!joinedRes.error && Array.isArray(joinedRes.data)) {
      for (const row of joinedRes.data) {
        const p = row.profile;
        if (!p?.id) continue;
        if (p.approval_status && p.approval_status !== "approved") continue;
        ratingMap.set(p.id, row);
        ratedProfilesMap.set(p.id, {
          id: p.id,
          slug: p.slug,
          esport_id: p.esport_id,
          entity_type: p.entity_type,
          display_name: p.display_name,
          ign: p.ign,
          role_name: p.role_name,
          avatar_url: p.avatar_url,
          region_name: p.regions?.name || "Sumatera Barat",
          region_code: p.regions?.code || "SB",
          main_game_id: p.main_game_id,
          main_game_name: p.games?.name || "Esport",
          main_game_short: p.games?.short_name || null,
          rarity_tier: p.rarity_tier,
          special_card_type: p.special_card_type ?? null,
          special_card_label: p.special_card_label ?? null,
          special_card_granted_at: p.special_card_granted_at ?? null,
          verification_status: p.verification_status,
          attributes: p.attributes,
        });
      }
    }

    // Step 2: Backfill remaining slots (or full fallback if joined query errored) from filtered public_profiles
    const remainingSlots = Math.max(0, limit - ratedProfilesMap.size);
    const needFallback = Boolean(joinedRes.error) || remainingSlots > 0;

    if (needFallback) {
      const fetchCap = joinedRes.error ? Math.max(limit * 4, 250) : remainingSlots + ratedProfilesMap.size;
      const runLeaderboardQuery = async (
        withApprovalFilter: boolean,
        withSpecialCols: boolean
      ) => {
        const cols = withSpecialCols
          ? "id, slug, esport_id, entity_type, display_name, ign, role_name, avatar_url, region_name, region_code, main_game_id, main_game_name, main_game_short, rarity_tier, special_card_type, special_card_label, special_card_granted_at, verification_status, approval_status, attributes"
          : "id, slug, esport_id, entity_type, display_name, ign, role_name, avatar_url, region_name, region_code, main_game_id, main_game_name, main_game_short, rarity_tier, verification_status, attributes";
        let profileQuery = supabase
          .from("public_profiles")
          .select(cols)
          .eq("entity_type", entityType)
          .eq("is_demo", false)
          .order("display_name", { ascending: true })
          .limit(fetchCap);

        if (withApprovalFilter) {
          profileQuery = profileQuery.or("approval_status.is.null,approval_status.eq.approved");
        }
        if (options?.gameId && options.gameId !== "all") {
          profileQuery = profileQuery.eq("main_game_id", options.gameId);
        }
        if (options?.regionCode && options.regionCode !== "all") {
          profileQuery = profileQuery.eq("region_code", options.regionCode);
        }
        if (safeSearch) {
          profileQuery = profileQuery.or(
            `display_name.ilike.%${safeSearch}%,ign.ilike.%${safeSearch}%,esport_id.ilike.%${safeSearch}%`
          );
        }
        return profileQuery;
      };

      let { data: fallbackProfiles, error: profErr } = await runLeaderboardQuery(true, true);
      if (profErr && profErr.code === "42703") {
        const errMsg = String(profErr.message || "").toLowerCase();
        if (errMsg.includes("special_card")) {
          const retryNoSpecial = await runLeaderboardQuery(true, false);
          fallbackProfiles = retryNoSpecial.data;
          profErr = retryNoSpecial.error;
        }
        if (
          profErr &&
          (profErr.code === "42703" || String(profErr.message || "").includes("approval_status"))
        ) {
          const retryMinimal = await runLeaderboardQuery(false, false);
          fallbackProfiles = retryMinimal.data;
        }
      }

      const newlyAddedIds: string[] = [];
      for (const p of fallbackProfiles || []) {
        if (p.approval_status && p.approval_status !== "approved") continue;
        if (!ratedProfilesMap.has(p.id)) {
          ratedProfilesMap.set(p.id, p);
          newlyAddedIds.push(p.id);
        }
      }

      if (newlyAddedIds.length > 0 && joinedRes.error) {
        const { data: extraRatings } = await supabase
          .from("profile_ratings")
          .select("*")
          .in("profile_id", newlyAddedIds)
          .then((res: any) => res, () => ({ data: [] }));
        for (const r of extraRatings || []) {
          ratingMap.set(r.profile_id, r);
        }
      }
    }

    const profiles = Array.from(ratedProfilesMap.values());
    if (profiles.length === 0) return [];

    const ids = profiles.map((p: any) => p.id);
    const relationsMap =
      entityType === "player" || entityType === "coach"
        ? await getBulkActiveRelationsMap(ids).catch(() => new Map<string, any[]>())
        : new Map<string, any[]>();

    const combined: LeaderboardEntry[] = profiles.map((p: any) => {
      const r = ratingMap.get(p.id);
      const matchesPlayed = Number(r?.matches_played) || 0;
      // Aturan Kemurnian Rating V10: Player tanpa pertandingan rated selalu baseline OVR 58 (Provisional), tidak pernah ditarik dari rarity_tier.
      const isZeroMatchPlayer = p.entity_type === "player" && matchesPlayed === 0;
      const ovr = isZeroMatchPlayer
        ? ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR
        : Number(r?.ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR;
      const esbrPoints = isZeroMatchPlayer
        ? ESBR_CONSTANTS.INITIAL_POINTS
        : Number(r?.esbr_points) || ESBR_CONSTANTS.INITIAL_POINTS;
      const rels = relationsMap.get(p.id) || [];
      const activeTeam = rels.find(
        (rel: any) =>
          rel.otherProfile?.entityType === "team" &&
          (rel.relationType === "anggota" || rel.relationType === "pelatih")
      );
      const activeComm = rels.find(
        (rel: any) =>
          rel.otherProfile?.entityType === "community" &&
          (rel.relationType === "anggota" ||
            rel.relationType === "naungan" ||
            rel.relationType === "penasihat" ||
            rel.relationType === "afiliasi")
      );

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
        mainGameShort: p.main_game_short || null,
        rarityTier: isZeroMatchPlayer ? "rookie" : p.rarity_tier || "rookie",
        specialCardType: isValidSpecialCardType(p.special_card_type)
          ? (p.special_card_type as SpecialCardType)
          : null,
        specialCardLabel: p.special_card_label ? String(p.special_card_label) : null,
        specialCardGrantedAt: p.special_card_granted_at
          ? String(p.special_card_granted_at)
          : null,
        verificationStatus: p.verification_status || "unverified",
        ovr,
        esbrPoints,
        peakOvr: isZeroMatchPlayer ? ovr : Number(r?.peak_ovr) || ovr,
        matchesPlayed,
        wins: Number(r?.wins) || 0,
        losses: Number(r?.losses) || 0,
        mvpCount: Number(r?.mvp_count) || 0,
        podiumCount: Number(r?.podium_count) || 0,
        isProvisional: r ? Boolean(r.is_provisional) : true,
        subStats: (r?.sub_stats_jsonb as Record<string, number>) || {},
        teamAffiliation: activeTeam?.otherProfile
          ? {
              name: activeTeam.otherProfile.displayName,
              logoUrl: activeTeam.otherProfile.avatarUrl || undefined,
              slug: activeTeam.otherProfile.slug,
            }
          : undefined,
        communityAffiliation: activeComm?.otherProfile
          ? {
              name: activeComm.otherProfile.displayName,
              logoUrl: activeComm.otherProfile.avatarUrl || undefined,
              slug: activeComm.otherProfile.slug,
            }
          : undefined,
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
