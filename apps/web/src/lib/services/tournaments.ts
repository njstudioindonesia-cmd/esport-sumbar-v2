import { createAdminClient, createPublicServerClient } from "@/lib/supabase/server";
import { getProfileManagerRole } from "@/lib/services/managed-profiles";
import {
  isValidSpecialCardType,
  type SeriesFormat,
  type SpecialCardType,
  type TournamentEntryType,
  type TournamentFormat,
  type TournamentMode,
  type TournamentTier,
} from "@esport-sumbar/domain";

export interface CustomRegistrationField {
  id: string;
  label: string;
  type: "text" | "url" | "select";
  required: boolean;
  placeholder?: string;
  options?: string[];
}

export interface PrizeDistributionItem {
  label: string;
  amountIdr: number;
}

export interface TournamentSummary {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  bannerUrl: string | null;
  gameId: string;
  gameName: string;
  gameShort: string;
  regionId: string | null;
  regionName: string;
  venueName: string | null;
  mode: TournamentMode;
  tier: TournamentTier;
  entryType: TournamentEntryType;
  format: TournamentFormat;
  seriesFormat: SeriesFormat;
  maxParticipants: number;
  registeredCount: number;
  minRosterSize: number;
  maxRosterSize: number;
  maxSubs: number;
  allowCoachSlot: boolean;
  requireVerifiedAccount: boolean;
  regionRestrictionId: string | null;
  minOvr: number | null;
  maxOvr: number | null;
  ageCategory: string;
  entryFeeIdr: number;
  prizePoolIdr: number;
  prizeDistribution: PrizeDistributionItem[];
  registrationOpenAt: string | null;
  registrationCloseAt: string | null;
  checkInAt: string | null;
  startAt: string;
  endAt: string | null;
  rulesMarkdown: string | null;
  contactLink: string | null;
  customFields: CustomRegistrationField[];
  isRated: boolean;
  ratingApprovalStatus: string;
  status: string;
  mvpProfileId: string | null;
  podiumFinalizedAt: string | null;
  organizer: {
    id: string;
    slug: string;
    displayName: string;
    avatarUrl: string | null;
    verificationStatus: string;
    specialCardType?: SpecialCardType | null;
    specialCardLabel?: string | null;
  };
}

export interface TournamentRegistrationView {
  id: string;
  participantProfileId: string;
  participantName: string;
  participantSlug: string;
  participantEntityType: string;
  participantAvatar: string | null;
  participantOvr: number;
  participantVerification: string;
  participantSpecialCardType?: SpecialCardType | null;
  participantSpecialCardLabel?: string | null;
  entryType: string;
  rosterPlayers: Array<{
    id: string;
    displayName: string;
    ign: string | null;
    slug: string;
    ovr: number;
    specialCardType?: SpecialCardType | null;
    specialCardLabel?: string | null;
  }>;
  coachProfileId: string | null;
  customAnswers: Record<string, string>;
  status: string;
  seedNumber: number | null;
  finalPlacement: number | null;
  totalPoints: number;
  createdAt: string;
}

export interface TournamentMatchView {
  id: string;
  roundName: string;
  roundNumber: number;
  matchNumber: number;
  matchMode: "head_to_head" | "battle_royale_lobby";
  sideARegistrationId: string | null;
  sideBRegistrationId: string | null;
  scoreA: number;
  scoreB: number;
  winnerRegistrationId: string | null;
  isDraw: boolean;
  lobbyResults: Array<{
    registrationId: string;
    placement: number;
    kills: number;
    points: number;
  }>;
  mvpProfileId: string | null;
  status: string;
  ratingProcessedAt: string | null;
  playedAt: string | null;
}

export interface TournamentDetail extends TournamentSummary {
  registrations: TournamentRegistrationView[];
  matches: TournamentMatchView[];
  canManage: boolean;
}

function mapTournamentRow(
  row: any,
  gamesMap: Map<string, any>,
  regionsMap: Map<string, any>,
  organizersMap: Map<string, any>,
  regCountsMap: Map<string, number>
): TournamentSummary {
  const game = gamesMap.get(row.game_id);
  const region = row.region_id ? regionsMap.get(row.region_id) : null;
  const org = organizersMap.get(row.organizer_profile_id);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description || null,
    bannerUrl: row.banner_url || null,
    gameId: row.game_id,
    gameName: game?.name || row.game_id,
    gameShort: game?.short_name || row.game_id.toUpperCase(),
    regionId: row.region_id || null,
    regionName: region?.name || "Sumatera Barat (Online)",
    venueName: row.venue_name || null,
    mode: (row.mode || "online") as TournamentMode,
    tier: (row.tier || "tier_4_community") as TournamentTier,
    entryType: (row.entry_type || "team") as TournamentEntryType,
    format: (row.format || "single_elimination") as TournamentFormat,
    seriesFormat: (row.series_format || "bo3") as SeriesFormat,
    maxParticipants: Number(row.max_participants) || 16,
    registeredCount: regCountsMap.get(row.id) || 0,
    minRosterSize: Number(row.min_roster_size) || 5,
    maxRosterSize: Number(row.max_roster_size) || 5,
    maxSubs: Number(row.max_subs) || 2,
    allowCoachSlot: Boolean(row.allow_coach_slot),
    requireVerifiedAccount: Boolean(row.require_verified_account),
    regionRestrictionId: row.region_restriction_id || null,
    minOvr: row.min_ovr !== null && row.min_ovr !== undefined ? Number(row.min_ovr) : null,
    maxOvr: row.max_ovr !== null && row.max_ovr !== undefined ? Number(row.max_ovr) : null,
    ageCategory: row.age_category || "open",
    entryFeeIdr: Number(row.entry_fee_idr) || 0,
    prizePoolIdr: Number(row.prize_pool_idr) || 0,
    prizeDistribution: Array.isArray(row.prize_distribution_jsonb)
      ? row.prize_distribution_jsonb
      : [],
    registrationOpenAt: row.registration_open_at || null,
    registrationCloseAt: row.registration_close_at || null,
    checkInAt: row.check_in_at || null,
    startAt: row.start_at,
    endAt: row.end_at || null,
    rulesMarkdown: row.rules_markdown || null,
    contactLink: row.contact_link || null,
    customFields: Array.isArray(row.custom_fields_jsonb) ? row.custom_fields_jsonb : [],
    isRated: Boolean(row.is_rated),
    ratingApprovalStatus: row.rating_approval_status || "not_applicable",
    status: row.status || "registration_open",
    mvpProfileId: row.mvp_profile_id || null,
    podiumFinalizedAt: row.podium_finalized_at || null,
    organizer: {
      id: org?.id || row.organizer_profile_id,
      slug: org?.slug || "",
      displayName: org?.display_name || "Event Organizer",
      avatarUrl: org?.avatar_url || null,
      verificationStatus: org?.verification_status || "unverified",
      specialCardType: isValidSpecialCardType(org?.special_card_type)
        ? (org.special_card_type as SpecialCardType)
        : null,
      specialCardLabel: org?.special_card_label ? String(org.special_card_label) : null,
    },
  };
}

export async function listPublicTournaments(filters?: {
  gameId?: string;
  status?: string;
  tier?: string;
  organizerProfileId?: string;
  limit?: number;
}): Promise<TournamentSummary[]> {
  try {
    const supabase = createPublicServerClient() as any;
    let query = supabase
      .from("tournaments")
      .select("*")
      .neq("status", "draft")
      .order("start_at", { ascending: false })
      .limit(filters?.limit || 40);

    if (filters?.gameId && filters.gameId !== "all") {
      query = query.eq("game_id", filters.gameId);
    }
    if (filters?.status && filters.status !== "all") {
      query = query.eq("status", filters.status);
    }
    if (filters?.tier && filters.tier !== "all") {
      query = query.eq("tier", filters.tier);
    }
    if (filters?.organizerProfileId) {
      query = query.eq("organizer_profile_id", filters.organizerProfileId);
    }

    const { data: rows, error } = await query;
    if (error || !rows || rows.length === 0) return [];

    const orgIds = Array.from(new Set(rows.map((r: any) => r.organizer_profile_id)));
    const tournIds = rows.map((r: any) => r.id);

    const [{ data: games }, { data: regions }, { data: orgs }, { data: regs }] =
      await Promise.all([
        supabase.from("games").select("id, name, short_name"),
        supabase.from("regions").select("id, name, code"),
        supabase
          .from("public_profiles")
          .select(
            "id, slug, display_name, avatar_url, verification_status, special_card_type, special_card_label"
          )
          .in("id", orgIds)
          .then(async (res: any) => {
            if (res.error && res.error.code === "42703") {
              return supabase
                .from("public_profiles")
                .select("id, slug, display_name, avatar_url, verification_status")
                .in("id", orgIds);
            }
            return res;
          }),
        supabase
          .from("tournament_registrations")
          .select("tournament_id, status")
          .in("tournament_id", tournIds)
          .in("status", ["pending", "approved", "checked_in"]),
      ]);

    const gamesMap = new Map<string, any>((games || []).map((g: any) => [g.id, g]));
    const regionsMap = new Map<string, any>((regions || []).map((r: any) => [r.id, r]));
    const orgsMap = new Map<string, any>((orgs || []).map((o: any) => [o.id, o]));
    const regCountsMap = new Map<string, number>();
    for (const r of regs || []) {
      regCountsMap.set(r.tournament_id, (regCountsMap.get(r.tournament_id) || 0) + 1);
    }

    return rows.map((row: any) =>
      mapTournamentRow(row, gamesMap, regionsMap, orgsMap, regCountsMap)
    );
  } catch (err) {
    console.warn("listPublicTournaments warning:", err);
    return [];
  }
}

export async function getTournamentDetail(
  slugOrId: string,
  currentUserId?: string
): Promise<TournamentDetail | null> {
  try {
    const supabase = createAdminClient() as any;
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slugOrId);

    const { data: row, error } = await supabase
      .from("tournaments")
      .select("*")
      .eq(isUuid ? "id" : "slug", slugOrId)
      .maybeSingle();

    if (error || !row) return null;

    const [{ data: games }, { data: regions }, { data: orgs }, { data: regs }, { data: matches }] =
      await Promise.all([
        supabase.from("games").select("id, name, short_name"),
        supabase.from("regions").select("id, name, code"),
        supabase
          .from("public_profiles")
          .select(
            "id, slug, display_name, avatar_url, verification_status, special_card_type, special_card_label, account_id"
          )
          .eq("id", row.organizer_profile_id)
          .then(async (res: any) => {
            if (res.error && res.error.code === "42703") {
              return supabase
                .from("public_profiles")
                .select("id, slug, display_name, avatar_url, verification_status, account_id")
                .eq("id", row.organizer_profile_id);
            }
            return res;
          }),
        supabase
          .from("tournament_registrations")
          .select("*")
          .eq("tournament_id", row.id)
          .order("created_at", { ascending: true }),
        supabase
          .from("tournament_matches")
          .select("*")
          .eq("tournament_id", row.id)
          .order("round_number", { ascending: true })
          .order("match_number", { ascending: true }),
      ]);

    const gamesMap = new Map<string, any>((games || []).map((g: any) => [g.id, g]));
    const regionsMap = new Map<string, any>((regions || []).map((r: any) => [r.id, r]));
    const orgsMap = new Map<string, any>((orgs || []).map((o: any) => [o.id, o]));

    const activeRegCount = (regs || []).filter((r: any) =>
      ["pending", "approved", "checked_in"].includes(r.status)
    ).length;
    const regCountsMap = new Map<string, number>([[row.id, activeRegCount]]);

    // Hydrate participant & roster profile info + OVR
    const allProfileIds = new Set<string>();
    for (const r of regs || []) {
      allProfileIds.add(r.participant_profile_id);
      if (Array.isArray(r.roster_player_ids)) {
        r.roster_player_ids.forEach((pid: string) => allProfileIds.add(pid));
      }
    }

    const profileMap = new Map<string, any>();
    const ratingMap = new Map<string, number>();

    if (allProfileIds.size > 0) {
      const idArr = Array.from(allProfileIds);
      const [{ data: profs }, { data: rats }] = await Promise.all([
        supabase
          .from("public_profiles")
          .select(
            "id, slug, display_name, ign, entity_type, avatar_url, verification_status, special_card_type, special_card_label"
          )
          .in("id", idArr)
          .then(async (res: any) => {
            if (res.error && res.error.code === "42703") {
              return supabase
                .from("public_profiles")
                .select("id, slug, display_name, ign, entity_type, avatar_url, verification_status")
                .in("id", idArr);
            }
            return res;
          }),
        supabase.from("profile_ratings").select("profile_id, ovr").in("profile_id", idArr),
      ]);
      for (const p of profs || []) profileMap.set(p.id, p);
      for (const rt of rats || []) ratingMap.set(rt.profile_id, Number(rt.ovr) || 58);
    }

    const mappedRegs: TournamentRegistrationView[] = (regs || []).map((r: any) => {
      const p = profileMap.get(r.participant_profile_id);
      const rosterIds: string[] = Array.isArray(r.roster_player_ids) ? r.roster_player_ids : [];
      return {
        id: r.id,
        participantProfileId: r.participant_profile_id,
        participantName: p?.ign || p?.display_name || "Peserta",
        participantSlug: p?.slug || "",
        participantEntityType: p?.entity_type || r.entry_type,
        participantAvatar: p?.avatar_url || null,
        participantOvr: ratingMap.get(r.participant_profile_id) || 58,
        participantVerification: p?.verification_status || "unverified",
        participantSpecialCardType: isValidSpecialCardType(p?.special_card_type)
          ? (p.special_card_type as SpecialCardType)
          : null,
        participantSpecialCardLabel: p?.special_card_label ? String(p.special_card_label) : null,
        entryType: r.entry_type,
        rosterPlayers: rosterIds.map((pid) => {
          const rp = profileMap.get(pid);
          return {
            id: pid,
            displayName: rp?.display_name || "Pemain",
            ign: rp?.ign || null,
            slug: rp?.slug || "",
            ovr: ratingMap.get(pid) || 58,
            specialCardType: isValidSpecialCardType(rp?.special_card_type)
              ? (rp.special_card_type as SpecialCardType)
              : null,
            specialCardLabel: rp?.special_card_label ? String(rp.special_card_label) : null,
          };
        }),
        coachProfileId: r.coach_profile_id || null,
        customAnswers: (r.custom_answers_jsonb as Record<string, string>) || {},
        status: r.status,
        seedNumber: r.seed_number ?? null,
        finalPlacement: r.final_placement ?? null,
        totalPoints: Number(r.total_points) || 0,
        createdAt: r.created_at,
      };
    });

    const mappedMatches: TournamentMatchView[] = (matches || []).map((m: any) => ({
      id: m.id,
      roundName: m.round_name,
      roundNumber: Number(m.round_number) || 1,
      matchNumber: Number(m.match_number) || 1,
      matchMode: (m.match_mode || "head_to_head") as "head_to_head" | "battle_royale_lobby",
      sideARegistrationId: m.side_a_registration_id || null,
      sideBRegistrationId: m.side_b_registration_id || null,
      scoreA: Number(m.score_a) || 0,
      scoreB: Number(m.score_b) || 0,
      winnerRegistrationId: m.winner_registration_id || null,
      isDraw: Boolean(m.is_draw),
      lobbyResults: Array.isArray(m.lobby_results_jsonb) ? m.lobby_results_jsonb : [],
      mvpProfileId: m.mvp_profile_id || null,
      status: m.status,
      ratingProcessedAt: m.rating_processed_at || null,
      playedAt: m.played_at || null,
    }));

    let canManage = false;
    if (currentUserId) {
      const org = orgsMap.get(row.organizer_profile_id);
      if (org?.account_id === currentUserId || row.created_by_account_id === currentUserId) {
        canManage = true;
      } else {
        const mgrRole = await getProfileManagerRole(currentUserId, row.organizer_profile_id);
        canManage = Boolean(mgrRole);
      }
    }

    const base = mapTournamentRow(row, gamesMap, regionsMap, orgsMap, regCountsMap);

    return {
      ...base,
      registrations: mappedRegs,
      matches: mappedMatches,
      canManage,
    };
  } catch (err) {
    console.warn("getTournamentDetail warning:", err);
    return null;
  }
}
