"use server";

import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { getProfileManagerRole } from "@/lib/services/managed-profiles";
import {
  TOURNAMENT_TIER_CONFIG,
  type OptionalPlayerMatchStats,
  type SeriesFormat,
  type TournamentEntryType,
  type TournamentFormat,
  type TournamentMode,
  type TournamentTier,
} from "@esport-sumbar/domain";
import {
  applyTournamentPodiumBonuses,
  processBattleRoyaleLobbyRatings,
  processHeadToHeadMatchRatings,
  recalculateOrganizerReputation,
} from "@/lib/services/ratings";
import type { CustomRegistrationField, PrizeDistributionItem } from "@/lib/services/tournaments";

export interface CreateTournamentInput {
  organizerProfileId: string;
  title: string;
  description?: string;
  bannerUrl?: string;
  gameId: string;
  regionId?: string | null;
  venueName?: string;
  mode: TournamentMode;
  tier: TournamentTier;
  entryType: TournamentEntryType;
  format: TournamentFormat;
  seriesFormat: SeriesFormat;
  maxParticipants: number;
  minRosterSize: number;
  maxRosterSize: number;
  maxSubs: number;
  allowCoachSlot: boolean;
  requireVerifiedAccount: boolean;
  regionRestrictionId?: string | null;
  minOvr?: number | null;
  maxOvr?: number | null;
  ageCategory: string;
  entryFeeIdr: number;
  prizePoolIdr: number;
  prizeDistribution?: PrizeDistributionItem[];
  registrationOpenAt?: string | null;
  registrationCloseAt?: string | null;
  checkInAt?: string | null;
  startAt: string;
  endAt?: string | null;
  rulesMarkdown?: string;
  contactLink?: string;
  customFields?: CustomRegistrationField[];
}

async function verifyOrganizerAuthority(accountId: string, organizerProfileId: string) {
  const admin = createAdminClient() as any;
  const { data: orgProfile } = await admin
    .from("profiles")
    .select("id, account_id, entity_type, verification_status, display_name")
    .eq("id", organizerProfileId)
    .maybeSingle();

  if (!orgProfile) {
    return { allowed: false, error: "Profil Event Organizer tidak ditemukan." };
  }
  if (orgProfile.entity_type !== "organizer") {
    return {
      allowed: false,
      error: "Hanya profil bertipe Event Organizer (EO) yang dapat menyelenggarakan turnamen.",
    };
  }

  let hasRight = orgProfile.account_id === accountId;
  if (!hasRight) {
    const role = await getProfileManagerRole(accountId, organizerProfileId);
    hasRight = Boolean(role);
  }
  if (!hasRight) {
    return { allowed: false, error: "Anda tidak memiliki izin mengelola Event Organizer ini." };
  }

  return { allowed: true, orgProfile };
}

export async function createTournamentAction(input: CreateTournamentInput) {
  try {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth?.user) {
      return { success: false, error: "Silakan masuk ke akun Anda terlebih dahulu." };
    }

    const title = input.title?.trim();
    if (!title || title.length < 4) {
      return { success: false, error: "Judul turnamen minimal 4 karakter." };
    }
    if (!input.gameId || !input.startAt) {
      return { success: false, error: "Cabang game dan tanggal mulai turnamen wajib diisi." };
    }

    const authCheck = await verifyOrganizerAuthority(auth.user.id, input.organizerProfileId);
    if (!authCheck.allowed || !authCheck.orgProfile) {
      return { success: false, error: authCheck.error };
    }

    const org = authCheck.orgProfile;
    const isVerifiedEo = org.verification_status === "verified";
    const requestedTier = input.tier || "tier_4_community";
    const tierSpec = TOURNAMENT_TIER_CONFIG[requestedTier] || TOURNAMENT_TIER_CONFIG.unrated;

    // Decision A4 Tiered Anti-Boosting Gate:
    // - Unverified EO: can immediately host Open/Unrated tournament (0 official rating weight)
    // - Verified EO + Tier 4 / Tier 3: auto-approved Rated Tournament!
    // - Verified EO + Tier 2 / Tier 1: requires Platform Admin approval before rating activates!
    let effectiveTier: TournamentTier = requestedTier;
    let isRated = false;
    let ratingApprovalStatus: "not_applicable" | "pending_admin" | "approved" = "not_applicable";

    if (!isVerifiedEo || requestedTier === "unrated") {
      effectiveTier = "unrated";
      isRated = false;
      ratingApprovalStatus = "not_applicable";
    } else if (tierSpec.requiresAdminApproval) {
      effectiveTier = requestedTier;
      isRated = false; // Flipped to true once Admin approves
      ratingApprovalStatus = "pending_admin";
    } else {
      effectiveTier = requestedTier;
      isRated = true;
      ratingApprovalStatus = "approved";
    }

    const baseSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 72);
    const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;

    const admin = createAdminClient() as any;
    const { data: created, error } = await admin
      .from("tournaments")
      .insert({
        organizer_profile_id: org.id,
        created_by_account_id: auth.user.id,
        slug,
        title,
        description: input.description?.trim() || null,
        banner_url: input.bannerUrl?.trim() || null,
        game_id: input.gameId,
        region_id: input.regionId || null,
        venue_name: input.venueName?.trim() || null,
        mode: input.mode || "online",
        tier: effectiveTier,
        entry_type: input.entryType || "team",
        format: input.format || "single_elimination",
        series_format: input.seriesFormat || "bo3",
        max_participants: Math.max(2, Math.min(512, Number(input.maxParticipants) || 16)),
        min_roster_size: input.entryType === "solo" ? 1 : Math.max(1, Number(input.minRosterSize) || 5),
        max_roster_size: input.entryType === "solo" ? 1 : Math.max(1, Number(input.maxRosterSize) || 5),
        max_subs: input.entryType === "solo" ? 0 : Math.max(0, Number(input.maxSubs) || 2),
        allow_coach_slot: input.entryType === "solo" ? false : Boolean(input.allowCoachSlot),
        require_verified_account: Boolean(input.requireVerifiedAccount),
        region_restriction_id: input.regionRestrictionId || null,
        min_ovr: input.minOvr ?? null,
        max_ovr: input.maxOvr ?? null,
        age_category: input.ageCategory || "open",
        entry_fee_idr: Math.max(0, Number(input.entryFeeIdr) || 0),
        prize_pool_idr: Math.max(0, Number(input.prizePoolIdr) || 0),
        prize_distribution_jsonb: input.prizeDistribution || [],
        registration_open_at: input.registrationOpenAt || new Date().toISOString(),
        registration_close_at: input.registrationCloseAt || null,
        check_in_at: input.checkInAt || null,
        start_at: input.startAt,
        end_at: input.endAt || null,
        rules_markdown: input.rulesMarkdown?.trim() || null,
        contact_link: input.contactLink?.trim() || null,
        custom_fields_jsonb: input.customFields || [],
        is_rated: isRated,
        rating_approval_status: ratingApprovalStatus,
        status: "registration_open",
      })
      .select("id, slug")
      .single();

    if (error || !created) {
      return {
        success: false,
        error:
          error?.message ||
          "Gagal membuat turnamen. Pastikan migrasi SQL V4 sudah dijalankan di Supabase.",
      };
    }

    await recalculateOrganizerReputation(org.id);

    revalidatePath("/tournaments");
    revalidatePath(`/tournaments/${created.slug}`);
    revalidatePath("/me/organizer");

    return {
      success: true,
      tournamentId: created.id,
      slug: created.slug,
      isRated,
      ratingApprovalStatus,
      message:
        ratingApprovalStatus === "pending_admin"
          ? "Turnamen diterbitkan. Persetujuan bobot Rating Tier 1/2 sedang menunggu pengesahan Admin ESPORT SUMBAR."
          : isRated
          ? "Turnamen Resmi Ber-Rating berhasil diterbitkan dan pendaftaran telah dibuka."
          : "Turnamen Komunitas Terbuka berhasil diterbitkan (Non-Rated hingga profil EO terverifikasi).",
    };
  } catch (err: any) {
    return { success: false, error: err?.message || "Terjadi kesalahan saat membuat turnamen." };
  }
}

export async function registerForTournamentAction(input: {
  tournamentId: string;
  participantProfileId: string;
  rosterPlayerIds?: string[];
  subPlayerIds?: string[];
  coachProfileId?: string | null;
  customAnswers?: Record<string, string>;
}) {
  try {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth?.user) {
      return { success: false, error: "Silakan masuk ke akun Anda terlebih dahulu untuk mendaftar." };
    }

    const admin = createAdminClient() as any;

    // 1. Load tournament
    const { data: tourn } = await admin
      .from("tournaments")
      .select("*")
      .eq("id", input.tournamentId)
      .maybeSingle();

    if (!tourn) return { success: false, error: "Turnamen tidak ditemukan." };
    if (tourn.status !== "registration_open") {
      return { success: false, error: "Pendaftaran untuk turnamen ini sudah ditutup." };
    }

    // 2. Check capacity
    const { count: currentCount } = await admin
      .from("tournament_registrations")
      .select("id", { count: "exact", head: true })
      .eq("tournament_id", tourn.id)
      .in("status", ["pending", "approved", "checked_in"]);

    if ((currentCount || 0) >= Number(tourn.max_participants)) {
      return { success: false, error: "Kuota peserta turnamen ini sudah penuh." };
    }

    // 3. Verify actor owns/co-manages the participant profile
    const { data: participant } = await admin
      .from("profiles")
      .select("id, account_id, entity_type, main_game_id, region_id, verification_status, display_name")
      .eq("id", input.participantProfileId)
      .maybeSingle();

    if (!participant) return { success: false, error: "Profil pendaftar tidak ditemukan." };

    let canRegister = participant.account_id === auth.user.id;
    if (!canRegister) {
      const mgr = await getProfileManagerRole(auth.user.id, participant.id);
      canRegister = Boolean(mgr);
    }
    if (!canRegister) {
      return { success: false, error: "Anda tidak memiliki izin mendaftarkan profil ini." };
    }

    // 4. Validate Entry Type (Solo vs Team)
    if (tourn.entry_type === "solo" && participant.entity_type !== "player") {
      return { success: false, error: "Turnamen Solo hanya dapat diikuti oleh profil Atlet (Player)." };
    }
    if (tourn.entry_type === "team" && participant.entity_type !== "team") {
      return { success: false, error: "Turnamen Tim hanya dapat diikuti oleh profil Tim/Klub." };
    }

    // 5. Validate Eligibility (Verification, Region, OVR)
    if (tourn.require_verified_account && participant.verification_status !== "verified") {
      return {
        success: false,
        error: "Turnamen ini mewajibkan profil peserta berstatus Terverifikasi Emas ESPORT SUMBAR.",
      };
    }

    if (tourn.region_restriction_id && participant.region_id !== tourn.region_restriction_id) {
      return {
        success: false,
        error: "Turnamen ini dibatasi khusus untuk domisili Kota/Kabupaten penyelenggara.",
      };
    }

    if (tourn.min_ovr || tourn.max_ovr) {
      const { data: ratingRow } = await admin
        .from("profile_ratings")
        .select("ovr")
        .eq("profile_id", participant.id)
        .maybeSingle();
      const currentOvr = Number(ratingRow?.ovr) || 58;
      if (tourn.min_ovr && currentOvr < Number(tourn.min_ovr)) {
        return {
          success: false,
          error: `Rating OVR profil Anda (${currentOvr}) belum memenuhi batas minimum OVR ${tourn.min_ovr}.`,
        };
      }
      if (tourn.max_ovr && currentOvr > Number(tourn.max_ovr)) {
        return {
          success: false,
          error: `Rating OVR profil Anda (${currentOvr}) melebihi batas maksimum OVR ${tourn.max_ovr} untuk kelas turnamen ini.`,
        };
      }
    }

    // 6. Validate Roster Selection for Team Entries
    const finalRoster =
      tourn.entry_type === "solo"
        ? [participant.id]
        : Array.from(new Set(input.rosterPlayerIds || []));

    if (tourn.entry_type === "team" && finalRoster.length < Number(tourn.min_roster_size)) {
      return {
        success: false,
        error: `Minimal pilih ${tourn.min_roster_size} pemain roster aktif untuk mendaftarkan tim.`,
      };
    }

    const { error } = await admin.from("tournament_registrations").insert({
      tournament_id: tourn.id,
      participant_profile_id: participant.id,
      registered_by_account_id: auth.user.id,
      entry_type: tourn.entry_type,
      roster_player_ids: finalRoster,
      sub_player_ids: input.subPlayerIds || [],
      coach_profile_id: input.coachProfileId || null,
      custom_answers_jsonb: input.customAnswers || {},
      status: "pending",
    });

    if (error) {
      if (error.code === "23505") {
        return { success: false, error: "Profil ini sudah terdaftar di turnamen tersebut." };
      }
      return { success: false, error: error.message || "Gagal memproses pendaftaran." };
    }

    revalidatePath(`/tournaments/${tourn.slug}`);
    revalidatePath("/tournaments");
    return {
      success: true,
      message: "Pendaftaran berhasil dikirim. Menunggu persetujuan panitia Event Organizer.",
    };
  } catch (err: any) {
    return { success: false, error: err?.message || "Gagal mendaftar turnamen." };
  }
}

export async function updateRegistrationStatusAction(
  tournamentId: string,
  registrationId: string,
  status: "approved" | "rejected" | "checked_in" | "disqualified"
) {
  try {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth?.user) return { success: false, error: "Sesi tidak ditemukan." };

    const admin = createAdminClient() as any;
    const { data: tourn } = await admin
      .from("tournaments")
      .select("id, slug, organizer_profile_id")
      .eq("id", tournamentId)
      .maybeSingle();

    if (!tourn) return { success: false, error: "Turnamen tidak ditemukan." };
    const check = await verifyOrganizerAuthority(auth.user.id, tourn.organizer_profile_id);
    if (!check.allowed) return { success: false, error: check.error };

    await admin
      .from("tournament_registrations")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", registrationId)
      .eq("tournament_id", tournamentId);

    revalidatePath(`/tournaments/${tourn.slug}`);
    revalidatePath(`/me/organizer/tournaments/${tourn.id}`);
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Gagal memperbarui status peserta." };
  }
}

export async function updateTournamentStatusAction(
  tournamentId: string,
  status: "registration_open" | "registration_closed" | "ongoing" | "completed" | "cancelled"
) {
  try {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth?.user) return { success: false, error: "Sesi tidak ditemukan." };

    const admin = createAdminClient() as any;
    const { data: tourn } = await admin
      .from("tournaments")
      .select("id, slug, organizer_profile_id")
      .eq("id", tournamentId)
      .maybeSingle();

    if (!tourn) return { success: false, error: "Turnamen tidak ditemukan." };
    const check = await verifyOrganizerAuthority(auth.user.id, tourn.organizer_profile_id);
    if (!check.allowed) return { success: false, error: check.error };

    await admin
      .from("tournaments")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", tournamentId);

    if (status === "completed") {
      await recalculateOrganizerReputation(tourn.organizer_profile_id);
    }

    revalidatePath("/tournaments");
    revalidatePath(`/tournaments/${tourn.slug}`);
    revalidatePath(`/me/organizer/tournaments/${tourn.id}`);
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Gagal mengubah status turnamen." };
  }
}

export async function createTournamentMatchAction(input: {
  tournamentId: string;
  roundName: string;
  roundNumber: number;
  matchNumber: number;
  matchMode: "head_to_head" | "battle_royale_lobby";
  sideARegistrationId?: string | null;
  sideBRegistrationId?: string | null;
}) {
  try {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth?.user) return { success: false, error: "Sesi tidak ditemukan." };

    const admin = createAdminClient() as any;
    const { data: tourn } = await admin
      .from("tournaments")
      .select("id, slug, organizer_profile_id")
      .eq("id", input.tournamentId)
      .maybeSingle();

    if (!tourn) return { success: false, error: "Turnamen tidak ditemukan." };
    const check = await verifyOrganizerAuthority(auth.user.id, tourn.organizer_profile_id);
    if (!check.allowed) return { success: false, error: check.error };

    const { data: match, error } = await admin
      .from("tournament_matches")
      .insert({
        tournament_id: input.tournamentId,
        round_name: input.roundName.trim() || `Babak ${input.roundNumber}`,
        round_number: input.roundNumber || 1,
        match_number: input.matchNumber || 1,
        match_mode: input.matchMode || "head_to_head",
        side_a_registration_id: input.sideARegistrationId || null,
        side_b_registration_id: input.sideBRegistrationId || null,
        status: "scheduled",
      })
      .select("id")
      .single();

    if (error) return { success: false, error: error.message };

    revalidatePath(`/tournaments/${tourn.slug}`);
    revalidatePath(`/me/organizer/tournaments/${tourn.id}`);
    return { success: true, matchId: match.id };
  } catch (err: any) {
    return { success: false, error: err?.message || "Gagal membuat jadwal pertandingan." };
  }
}

export async function submitMatchResultAction(input: {
  tournamentId: string;
  matchId: string;
  scoreA: number;
  scoreB: number;
  winnerSide: "A" | "B" | "draw";
  mvpProfileId?: string | null;
  playerStats?: Array<{
    profileId: string;
    kills?: number;
    deaths?: number;
    assists?: number;
    objectiveScore?: number;
    performanceScore?: number;
    isMvp?: boolean;
  }>;
  lobbyResults?: Array<{
    registrationId: string;
    placement: number;
    kills: number;
    points: number;
  }>;
}) {
  try {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth?.user) return { success: false, error: "Sesi tidak ditemukan." };

    const admin = createAdminClient() as any;
    const { data: tourn } = await admin
      .from("tournaments")
      .select("*")
      .eq("id", input.tournamentId)
      .maybeSingle();

    if (!tourn) return { success: false, error: "Turnamen tidak ditemukan." };
    const check = await verifyOrganizerAuthority(auth.user.id, tourn.organizer_profile_id);
    if (!check.allowed) return { success: false, error: check.error };

    const { data: match } = await admin
      .from("tournament_matches")
      .select("*")
      .eq("id", input.matchId)
      .eq("tournament_id", input.tournamentId)
      .maybeSingle();

    if (!match) return { success: false, error: "Pertandingan tidak ditemukan." };
    if (match.rating_processed_at) {
      return {
        success: false,
        error: "Hasil pertandingan ini sudah dikunci dan dihitung ke dalam sistem rating.",
      };
    }

    const winnerRegId =
      input.winnerSide === "A"
        ? match.side_a_registration_id
        : input.winnerSide === "B"
        ? match.side_b_registration_id
        : null;

    const nowIso = new Date().toISOString();

    // Effective tier: only rated if is_rated === true AND rating_approval_status === 'approved'
    const isOfficiallyRated =
      Boolean(tourn.is_rated) && tourn.rating_approval_status === "approved";
    const effectiveTier: TournamentTier = isOfficiallyRated
      ? (tourn.tier as TournamentTier)
      : "unrated";

    const playerStatsMap: Record<string, OptionalPlayerMatchStats> = {};
    for (const s of input.playerStats || []) {
      playerStatsMap[s.profileId] = {
        kills: s.kills,
        deaths: s.deaths,
        assists: s.assists,
        objectiveScore: s.objectiveScore,
        performanceScore: s.performanceScore,
        isMvp: s.isMvp || input.mvpProfileId === s.profileId,
      };
    }
    if (input.mvpProfileId && !playerStatsMap[input.mvpProfileId]) {
      playerStatsMap[input.mvpProfileId] = { isMvp: true };
    }

    let processedPlayers = 0;

    if (match.match_mode === "battle_royale_lobby" && input.lobbyResults?.length) {
      const regIds = input.lobbyResults.map((l) => l.registrationId);
      const { data: regs } = await admin
        .from("tournament_registrations")
        .select("id, participant_profile_id, entry_type, roster_player_ids")
        .in("id", regIds);

      const regMap = new Map<string, any>((regs || []).map((r: any) => [r.id, r]));
      const entries = input.lobbyResults
        .map((lr) => {
          const r = regMap.get(lr.registrationId);
          if (!r) return null;
          const players: string[] =
            r.entry_type === "solo"
              ? [r.participant_profile_id]
              : Array.isArray(r.roster_player_ids) && r.roster_player_ids.length > 0
              ? r.roster_player_ids
              : [];
          return {
            registrationId: lr.registrationId,
            teamProfileId: r.entry_type === "team" ? r.participant_profile_id : null,
            playerProfileIds: players,
            placement: lr.placement,
            teamKills: lr.kills,
          };
        })
        .filter(Boolean) as any[];

      const res = await processBattleRoyaleLobbyRatings({
        tournamentId: tourn.id,
        matchId: match.id,
        tier: effectiveTier,
        entries,
        playerStatsMap,
      });
      processedPlayers = res.processedPlayers;
    } else if (match.side_a_registration_id && match.side_b_registration_id) {
      const { data: regs } = await admin
        .from("tournament_registrations")
        .select("id, participant_profile_id, entry_type, roster_player_ids")
        .in("id", [match.side_a_registration_id, match.side_b_registration_id]);

      const regA = (regs || []).find((r: any) => r.id === match.side_a_registration_id);
      const regB = (regs || []).find((r: any) => r.id === match.side_b_registration_id);

      if (regA && regB) {
        const playersA: string[] =
          regA.entry_type === "solo"
            ? [regA.participant_profile_id]
            : Array.isArray(regA.roster_player_ids)
            ? regA.roster_player_ids
            : [];
        const playersB: string[] =
          regB.entry_type === "solo"
            ? [regB.participant_profile_id]
            : Array.isArray(regB.roster_player_ids)
            ? regB.roster_player_ids
            : [];

        const res = await processHeadToHeadMatchRatings({
          tournamentId: tourn.id,
          matchId: match.id,
          tier: effectiveTier,
          sideA: {
            registrationId: regA.id,
            teamProfileId: regA.entry_type === "team" ? regA.participant_profile_id : null,
            playerProfileIds: playersA,
            score: input.scoreA,
          },
          sideB: {
            registrationId: regB.id,
            teamProfileId: regB.entry_type === "team" ? regB.participant_profile_id : null,
            playerProfileIds: playersB,
            score: input.scoreB,
          },
          winnerSide: input.winnerSide,
          playerStatsMap,
        });
        processedPlayers = res.processedPlayers;
      }
    }

    await admin
      .from("tournament_matches")
      .update({
        score_a: input.scoreA,
        score_b: input.scoreB,
        winner_registration_id: winnerRegId,
        is_draw: input.winnerSide === "draw",
        lobby_results_jsonb: input.lobbyResults || [],
        mvp_profile_id: input.mvpProfileId || null,
        status: "completed",
        played_at: nowIso,
        rating_processed_at: nowIso,
        updated_at: nowIso,
      })
      .eq("id", match.id);

    revalidatePath(`/tournaments/${tourn.slug}`);
    revalidatePath(`/me/organizer/tournaments/${tourn.id}`);
    revalidatePath("/leaderboard");
    revalidatePath("/explore");
    revalidatePath("/");

    return {
      success: true,
      processedPlayers,
      isOfficiallyRated,
      message: isOfficiallyRated
        ? `Skor disimpan & Rating ESBR untuk ${processedPlayers} pemain (serta Tim & Pelatih terkait) berhasil diperbarui otomatis.`
        : "Skor pertandingan berhasil disimpan (Turnamen Non-Rated: riwayat tercatat tanpa perubahan OVR resmi).",
    };
  } catch (err: any) {
    return { success: false, error: err?.message || "Gagal menyimpan hasil pertandingan." };
  }
}

export async function finalizeTournamentPodiumAction(input: {
  tournamentId: string;
  firstRegistrationId?: string | null;
  secondRegistrationId?: string | null;
  thirdRegistrationId?: string | null;
  mvpProfileId?: string | null;
}) {
  try {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth?.user) return { success: false, error: "Sesi tidak ditemukan." };

    const admin = createAdminClient() as any;
    const { data: tourn } = await admin
      .from("tournaments")
      .select("*")
      .eq("id", input.tournamentId)
      .maybeSingle();

    if (!tourn) return { success: false, error: "Turnamen tidak ditemukan." };
    const check = await verifyOrganizerAuthority(auth.user.id, tourn.organizer_profile_id);
    if (!check.allowed) return { success: false, error: check.error };
    if (tourn.podium_finalized_at) {
      return { success: false, error: "Podium juara turnamen ini sudah difinalisasi sebelumnya." };
    }

    const podiumRegIds = [
      { id: input.firstRegistrationId, placement: 1 },
      { id: input.secondRegistrationId, placement: 2 },
      { id: input.thirdRegistrationId, placement: 3 },
    ].filter((x) => Boolean(x.id)) as Array<{ id: string; placement: number }>;

    if (podiumRegIds.length === 0) {
      return { success: false, error: "Pilih minimal Juara 1 untuk memfinalisasi podium." };
    }

    const { data: regs } = await admin
      .from("tournament_registrations")
      .select("id, participant_profile_id, entry_type, roster_player_ids")
      .in(
        "id",
        podiumRegIds.map((p) => p.id)
      );

    const placementsForRating: Array<{
      placement: number;
      teamProfileId?: string | null;
      playerProfileIds: string[];
    }> = [];

    for (const p of podiumRegIds) {
      const reg = (regs || []).find((r: any) => r.id === p.id);
      if (!reg) continue;
      await admin
        .from("tournament_registrations")
        .update({ final_placement: p.placement })
        .eq("id", reg.id);

      const players: string[] =
        reg.entry_type === "solo"
          ? [reg.participant_profile_id]
          : Array.isArray(reg.roster_player_ids)
          ? reg.roster_player_ids
          : [];

      placementsForRating.push({
        placement: p.placement,
        teamProfileId: reg.entry_type === "team" ? reg.participant_profile_id : null,
        playerProfileIds: players,
      });
    }

    const isOfficiallyRated =
      Boolean(tourn.is_rated) && tourn.rating_approval_status === "approved";
    if (isOfficiallyRated) {
      await applyTournamentPodiumBonuses({
        tournamentId: tourn.id,
        tier: tourn.tier as TournamentTier,
        placements: placementsForRating,
        mvpProfileId: input.mvpProfileId,
      });
    }

    const nowIso = new Date().toISOString();
    await admin
      .from("tournaments")
      .update({
        status: "completed",
        mvp_profile_id: input.mvpProfileId || null,
        podium_finalized_at: nowIso,
        updated_at: nowIso,
      })
      .eq("id", tourn.id);

    await recalculateOrganizerReputation(tourn.organizer_profile_id);

    revalidatePath("/tournaments");
    revalidatePath(`/tournaments/${tourn.slug}`);
    revalidatePath(`/me/organizer/tournaments/${tourn.id}`);
    revalidatePath("/leaderboard");

    return {
      success: true,
      message: isOfficiallyRated
        ? "Podium juara difinalisasi & Bonus Rating Juara + MVP berhasil diterapkan ke seluruh pemain, tim, dan pelatih."
        : "Podium juara turnamen berhasil difinalisasi.",
    };
  } catch (err: any) {
    return { success: false, error: err?.message || "Gagal memfinalisasi podium turnamen." };
  }
}
