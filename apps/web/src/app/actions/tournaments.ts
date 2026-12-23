"use server";

import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { getProfileManagerRole } from "@/lib/services/managed-profiles";
import { isValidUuid, sanitizeSafeUrl } from "@/lib/security/hardening";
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
  if (!isValidUuid(organizerProfileId)) {
    return { allowed: false, error: "ID profil Event Organizer tidak valid." };
  }

  const admin = createAdminClient() as any;
  let orgProfile: any = null;

  const primary = await admin
    .from("profiles")
    .select("id, account_id, entity_type, verification_status, approval_status, display_name")
    .eq("id", organizerProfileId)
    .maybeSingle();

  if (!primary.error) {
    orgProfile = primary.data;
  } else if (
    primary.error.code === "42703" ||
    String(primary.error.message || "").toLowerCase().includes("approval_status")
  ) {
    const legacy = await admin
      .from("profiles")
      .select("id, account_id, entity_type, verification_status, display_name")
      .eq("id", organizerProfileId)
      .maybeSingle();
    orgProfile = legacy.data ? { ...legacy.data, approval_status: "approved" } : null;
  }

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

interface InAppNotificationInput {
  accountId: string | null | undefined;
  type: string;
  title: string;
  body: string;
  actionUrl: string;
  metadata?: Record<string, unknown>;
}

async function sendInAppNotifications(admin: any, items: InAppNotificationInput[]) {
  const nowIso = new Date().toISOString();
  const rows = items
    .filter((item) => Boolean(item.accountId))
    .map((item) => ({
      account_id: item.accountId,
      type: item.type,
      status: "sent",
      sent_at: nowIso,
      payload_jsonb: {
        channel: "in_app",
        title: item.title,
        body: item.body,
        actionUrl: item.actionUrl,
        is_read: false,
        metadata: item.metadata || {},
      },
    }));

  if (rows.length === 0) return;

  try {
    const { error: notifErr } = await admin.from("notifications_queue").insert(rows);
    if (notifErr) {
      console.warn("[notify] notifications_queue insert error:", notifErr.message);
    }
  } catch (err: any) {
    console.warn("[notify] notifications_queue insert exception:", err?.message || err);
  }
}

async function revalidateProfilePaths(admin: any, profileIds: string[]) {
  const uniqueIds = Array.from(new Set(profileIds.filter((id) => isValidUuid(id))));
  if (uniqueIds.length === 0) return;

  try {
    const { data: rows } = await admin
      .from("profiles")
      .select("entity_type, slug")
      .in("id", uniqueIds);

    for (const row of rows || []) {
      if (row?.entity_type && row?.slug) {
        revalidatePath(`/${row.entity_type}/${row.slug}`);
      }
    }
  } catch {
    // Non-blocking cache revalidation
  }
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

    // Enforce EO Admin Approval Gate
    const approvalStatus = org.approval_status || "approved";
    if (approvalStatus === "pending_approval") {
      return {
        success: false,
        error:
          "Profil Event Organizer Anda sedang menunggu persetujuan Admin ESPORT SUMBAR sebelum dapat membuat turnamen.",
      };
    }
    if (approvalStatus !== "approved") {
      return {
        success: false,
        error:
          "Profil Event Organizer Anda belum berstatus disetujui oleh Admin ESPORT SUMBAR.",
      };
    }

    // H-02: Strict URL sanitization for bannerUrl and contactLink
    let safeBannerUrl: string | null = null;
    if (input.bannerUrl && input.bannerUrl.trim()) {
      safeBannerUrl = sanitizeSafeUrl(input.bannerUrl, {
        allowRelative: true,
        requireHttps: true,
      });
      if (!safeBannerUrl) {
        return {
          success: false,
          error: "URL poster/banner turnamen tidak valid. Gunakan tautan https:// atau unggah berkas gambar.",
        };
      }
    }

    let safeContactLink: string | null = null;
    if (input.contactLink && input.contactLink.trim()) {
      safeContactLink = sanitizeSafeUrl(input.contactLink, {
        allowRelative: false,
        requireHttps: true,
      });
      if (!safeContactLink) {
        return {
          success: false,
          error: "Tautan grup koordinasi harus berupa URL https:// yang valid.",
        };
      }
    }

    const isVerifiedEo = org.verification_status === "verified";
    const requestedTier = input.tier || "tier_4_community";
    const tierSpec = TOURNAMENT_TIER_CONFIG[requestedTier] || TOURNAMENT_TIER_CONFIG.unrated;

    let effectiveTier: TournamentTier = requestedTier;
    let isRated = false;
    let ratingApprovalStatus: "not_applicable" | "pending_admin" | "approved" = "not_applicable";

    if (requestedTier === "unrated") {
      effectiveTier = "unrated";
      isRated = false;
      ratingApprovalStatus = "not_applicable";
    } else if (!isVerifiedEo || tierSpec.requiresAdminApproval) {
      // Connect EVERY rated tournament submission (including Open EO requesting Tier 1-4
      // or Verified EO requesting Tier 1-2) directly to Admin /tournaments approval queue!
      effectiveTier = requestedTier;
      isRated = false;
      ratingApprovalStatus = "pending_admin";
    } else {
      effectiveTier = requestedTier;
      isRated = true;
      ratingApprovalStatus = "approved";
    }

    const safeMinRoster =
      input.entryType === "solo" ? 1 : Math.max(1, Math.min(10, Number(input.minRosterSize) || 5));
    const safeMaxRoster =
      input.entryType === "solo"
        ? 1
        : Math.max(safeMinRoster, Math.min(12, Number(input.maxRosterSize) || safeMinRoster));
    const safeMaxSubs =
      input.entryType === "solo" ? 0 : Math.max(0, Math.min(5, Number(input.maxSubs) || 0));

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
        banner_url: safeBannerUrl,
        game_id: input.gameId,
        region_id: input.regionId || null,
        venue_name: input.venueName?.trim() || null,
        mode: input.mode || "online",
        tier: effectiveTier,
        entry_type: input.entryType || "team",
        format: input.format || "single_elimination",
        series_format: input.seriesFormat || "bo3",
        max_participants: Math.max(2, Math.min(512, Number(input.maxParticipants) || 16)),
        min_roster_size: safeMinRoster,
        max_roster_size: safeMaxRoster,
        max_subs: safeMaxSubs,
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
        contact_link: safeContactLink,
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
          "Gagal membuat turnamen. Pastikan migrasi SQL sudah dijalankan di Supabase.",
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
          ? "Turnamen diterbitkan dan pengajuan bobot Rating ESBR telah dikirim ke Admin ESPORT SUMBAR untuk pengesahan resmi."
          : isRated
          ? "Turnamen Resmi Ber-Rating berhasil diterbitkan dan pendaftaran telah dibuka."
          : "Turnamen Komunitas Terbuka (Non-Rated) berhasil diterbitkan dan pendaftaran telah dibuka.",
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

    if (!isValidUuid(input.tournamentId) || !isValidUuid(input.participantProfileId)) {
      return { success: false, error: "Identitas turnamen atau profil pendaftar tidak valid." };
    }

    const admin = createAdminClient() as any;

    // 0. Verifikasi akun pemanggil aktif (bukan akun yang dinonaktifkan/diblokir)
    const { data: callerAccount } = await admin
      .from("accounts")
      .select("is_active")
      .eq("id", auth.user.id)
      .maybeSingle();
    if (callerAccount && callerAccount.is_active === false) {
      return {
        success: false,
        error: "Akun Anda sedang dinonaktifkan dan tidak dapat mendaftar turnamen.",
      };
    }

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
    let participant: any = null;
    const partPrimary = await admin
      .from("profiles")
      .select(
        "id, account_id, entity_type, main_game_id, region_id, verification_status, approval_status, display_name"
      )
      .eq("id", input.participantProfileId)
      .maybeSingle();
    if (!partPrimary.error) {
      participant = partPrimary.data;
    } else if (
      partPrimary.error.code === "42703" ||
      String(partPrimary.error.message || "").toLowerCase().includes("approval_status")
    ) {
      const partLegacy = await admin
        .from("profiles")
        .select("id, account_id, entity_type, main_game_id, region_id, verification_status, display_name")
        .eq("id", input.participantProfileId)
        .maybeSingle();
      participant = partLegacy.data ? { ...partLegacy.data, approval_status: "approved" } : null;
    }

    if (!participant) return { success: false, error: "Profil pendaftar tidak ditemukan." };

    if (
      participant.verification_status === "suspended" ||
      participant.verification_status === "rejected" ||
      participant.approval_status === "rejected" ||
      participant.approval_status === "suspended"
    ) {
      return {
        success: false,
        error: "Profil pendaftar sedang ditangguhkan atau ditolak sehingga tidak dapat mendaftar turnamen.",
      };
    }

    let canRegister = participant.account_id === auth.user.id;
    if (!canRegister) {
      const mgr = await getProfileManagerRole(auth.user.id, participant.id);
      canRegister = Boolean(mgr);
    }
    if (!canRegister) {
      return { success: false, error: "Anda tidak memiliki izin mendaftarkan profil ini." };
    }

    // 4. Validate Entry Type (Solo vs Team/Duo) & Same-Game Match
    if (tourn.entry_type === "solo" && participant.entity_type !== "player") {
      return { success: false, error: "Turnamen Solo hanya dapat diikuti oleh profil Atlet (Player)." };
    }
    if (tourn.entry_type !== "solo" && participant.entity_type !== "team") {
      return { success: false, error: "Turnamen Tim/Duo hanya dapat diikuti oleh profil Tim/Klub." };
    }
    if (tourn.game_id && participant.main_game_id !== tourn.game_id) {
      return {
        success: false,
        error:
          "Cabang game utama profil pendaftar tidak cocok dengan cabang game turnamen ini. Gunakan profil atau divisi tim untuk cabang game yang sama.",
      };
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

    // 6. Strict Roster, Sub, Coach & Active Ecosystem Membership Validation (H-05)
    let finalRoster: string[] = [];
    let finalSubs: string[] = [];
    let finalCoachId: string | null = null;

    if (tourn.entry_type === "solo") {
      finalRoster = [participant.id];
      finalSubs = [];
      finalCoachId = null;
    } else {
      const rawRoster = input.rosterPlayerIds || [];
      if (rawRoster.some((id) => !isValidUuid(id))) {
        return { success: false, error: "Daftar ID pemain roster tidak valid." };
      }
      finalRoster = Array.from(new Set(rawRoster.map((id) => id.trim())));

      const rawSubs = input.subPlayerIds || [];
      if (rawSubs.some((id) => !isValidUuid(id))) {
        return { success: false, error: "Daftar ID pemain cadangan tidak valid." };
      }
      finalSubs = Array.from(
        new Set(rawSubs.map((id) => id.trim()).filter((id) => !finalRoster.includes(id)))
      );

      const minRoster = Number(tourn.min_roster_size) || 1;
      const maxRoster = Number(tourn.max_roster_size) || minRoster;
      const maxSubs = Number(tourn.max_subs) || 0;

      if (finalRoster.length < minRoster) {
        return {
          success: false,
          error: `Minimal pilih ${minRoster} pemain roster aktif untuk mendaftarkan tim.`,
        };
      }
      if (finalRoster.length > maxRoster) {
        return {
          success: false,
          error: `Jumlah pemain inti (${finalRoster.length}) melebihi batas maksimal ${maxRoster} pemain.`,
        };
      }
      if (finalSubs.length > maxSubs) {
        return {
          success: false,
          error: `Jumlah pemain cadangan (${finalSubs.length}) melebihi batas maksimal ${maxSubs} pemain.`,
        };
      }

      if (input.coachProfileId && input.coachProfileId.trim()) {
        if (!tourn.allow_coach_slot) {
          return {
            success: false,
            error: "Turnamen ini tidak mengizinkan pendaftaran slot Pelatih.",
          };
        }
        if (!isValidUuid(input.coachProfileId)) {
          return { success: false, error: "ID profil Pelatih tidak valid." };
        }
        finalCoachId = input.coachProfileId.trim();
      }

      // Verify every roster player, sub player, and coach has an ACTIVE relation with this team
      const { data: teamRels } = await admin
        .from("entity_relations")
        .select("source_profile_id, target_profile_id, relation_type")
        .eq("status", "active")
        .or(`source_profile_id.eq.${participant.id},target_profile_id.eq.${participant.id}`);

      const activeMemberIds = new Set<string>();
      const activeCoachIds = new Set<string>();
      for (const rel of teamRels || []) {
        const otherId =
          rel.source_profile_id === participant.id
            ? rel.target_profile_id
            : rel.source_profile_id;
        if (rel.relation_type === "anggota") activeMemberIds.add(otherId);
        if (rel.relation_type === "pelatih") activeCoachIds.add(otherId);
      }

      const unlinkedRoster = finalRoster.filter((pid) => !activeMemberIds.has(pid));
      if (unlinkedRoster.length > 0) {
        return {
          success: false,
          error:
            "Seluruh pemain inti yang didaftarkan harus berstatus anggota aktif tim Anda di Hub Ekosistem.",
        };
      }

      const unlinkedSubs = finalSubs.filter((pid) => !activeMemberIds.has(pid));
      if (unlinkedSubs.length > 0) {
        return {
          success: false,
          error:
            "Seluruh pemain cadangan yang didaftarkan harus berstatus anggota aktif tim Anda di Hub Ekosistem.",
        };
      }

      if (finalCoachId && !activeCoachIds.has(finalCoachId)) {
        return {
          success: false,
          error:
            "Pelatih yang dipilih harus terhubung aktif sebagai pelatih tim Anda di Hub Ekosistem.",
        };
      }
    }

    // Sanitize custom answers cleanly (guard against javascript:/data: on url fields)
    const sanitizedAnswers: Record<string, string> = {};
    const customFields: CustomRegistrationField[] = Array.isArray(tourn.custom_fields_jsonb)
      ? tourn.custom_fields_jsonb
      : [];
    const urlFieldIds = new Set(
      customFields.filter((f) => f.type === "url").map((f) => f.id)
    );

    for (const [k, rawVal] of Object.entries(input.customAnswers || {})) {
      const val = typeof rawVal === "string" ? rawVal.trim().slice(0, 1000) : "";
      if (!val) continue;
      if (urlFieldIds.has(k)) {
        const safe = sanitizeSafeUrl(val, { allowRelative: false, requireHttps: true });
        if (!safe) {
          return {
            success: false,
            error: "Jawaban bertipe tautan harus menggunakan alamat URL https:// yang valid.",
          };
        }
        sanitizedAnswers[k] = safe;
      } else {
        sanitizedAnswers[k] = val;
      }
    }

    const { error } = await admin.from("tournament_registrations").insert({
      tournament_id: tourn.id,
      participant_profile_id: participant.id,
      registered_by_account_id: auth.user.id,
      entry_type: tourn.entry_type,
      roster_player_ids: finalRoster,
      sub_player_ids: finalSubs,
      coach_profile_id: finalCoachId,
      custom_answers_jsonb: sanitizedAnswers,
      status: "pending",
    });

    if (error) {
      if (error.code === "23505") {
        return { success: false, error: "Profil ini sudah terdaftar di turnamen tersebut." };
      }
      return { success: false, error: error.message || "Gagal memproses pendaftaran." };
    }

    // Kirim notifikasi ke EO penyelenggara + seluruh pemain/pelatih roster (selain pengirim)
    const notificationsToSend: InAppNotificationInput[] = [];
    const { data: eoProfile } = await admin
      .from("profiles")
      .select("account_id")
      .eq("id", tourn.organizer_profile_id)
      .maybeSingle();

    if (eoProfile?.account_id) {
      notificationsToSend.push({
        accountId: eoProfile.account_id,
        type: "tournament_registered",
        title: "Pendaftar Turnamen Baru",
        body: `${participant.display_name} mendaftar ke turnamen "${tourn.title}".`,
        actionUrl: `/me/organizer/tournaments/${tourn.id}`,
        metadata: {
          tournamentId: tourn.id,
          tournamentSlug: tourn.slug,
          participantProfileId: participant.id,
          participantName: participant.display_name,
        },
      });
    }

    const memberProfileIds = Array.from(
      new Set([
        ...finalRoster,
        ...finalSubs,
        ...(finalCoachId ? [finalCoachId] : []),
      ])
    ).filter((pid) => isValidUuid(pid));

    if (memberProfileIds.length > 0) {
      const { data: memberProfiles } = await admin
        .from("profiles")
        .select("id, account_id")
        .in("id", memberProfileIds);

      const notifiedMemberAccounts = new Set<string>();
      for (const mp of memberProfiles || []) {
        const accId = mp?.account_id as string | null;
        if (!accId || accId === auth.user.id || notifiedMemberAccounts.has(accId)) continue;
        notifiedMemberAccounts.add(accId);
        notificationsToSend.push({
          accountId: accId,
          type: "tournament_registered",
          title: "Terdaftar dalam Roster Turnamen",
          body: `Anda didaftarkan bersama ${participant.display_name} untuk mengikuti turnamen "${tourn.title}".`,
          actionUrl: `/tournaments/${tourn.slug}`,
          metadata: {
            tournamentId: tourn.id,
            tournamentSlug: tourn.slug,
            participantProfileId: participant.id,
          },
        });
      }
    }

    await sendInAppNotifications(admin, notificationsToSend);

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
    if (!isValidUuid(tournamentId) || !isValidUuid(registrationId)) {
      return { success: false, error: "ID turnamen atau registrasi tidak valid." };
    }

    const admin = createAdminClient() as any;
    const { data: tourn } = await admin
      .from("tournaments")
      .select("id, slug, title, organizer_profile_id")
      .eq("id", tournamentId)
      .maybeSingle();

    if (!tourn) return { success: false, error: "Turnamen tidak ditemukan." };
    const check = await verifyOrganizerAuthority(auth.user.id, tourn.organizer_profile_id);
    if (!check.allowed) return { success: false, error: check.error };

    const { data: regRow } = await admin
      .from("tournament_registrations")
      .select("id, participant_profile_id, registered_by_account_id")
      .eq("id", registrationId)
      .eq("tournament_id", tournamentId)
      .maybeSingle();

    const { error } = await admin
      .from("tournament_registrations")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", registrationId)
      .eq("tournament_id", tournamentId);

    if (error) return { success: false, error: error.message };

    if (regRow) {
      const targetAccountIds = new Set<string>();
      if (regRow.registered_by_account_id) {
        targetAccountIds.add(String(regRow.registered_by_account_id));
      }
      if (regRow.participant_profile_id) {
        const { data: pRow } = await admin
          .from("profiles")
          .select("account_id")
          .eq("id", regRow.participant_profile_id)
          .maybeSingle();
        if (pRow?.account_id) {
          targetAccountIds.add(String(pRow.account_id));
        }
      }

      const statusCopy: Record<
        "approved" | "rejected" | "checked_in" | "disqualified",
        { title: string; body: string }
      > = {
        approved: {
          title: "Pendaftaran Turnamen Disetujui",
          body: `Pendaftaran Anda pada turnamen "${tourn.title}" telah disetujui panitia.`,
        },
        rejected: {
          title: "Pendaftaran Turnamen Ditolak",
          body: `Pendaftaran Anda pada turnamen "${tourn.title}" tidak disetujui panitia.`,
        },
        checked_in: {
          title: "Check-In Turnamen Terkonfirmasi",
          body: `Status Check-In Anda pada turnamen "${tourn.title}" telah dikonfirmasi panitia.`,
        },
        disqualified: {
          title: "Status Diskualifikasi Turnamen",
          body: `Kepesertaan Anda pada turnamen "${tourn.title}" ditandai diskualifikasi oleh panitia.`,
        },
      };

      const copy = statusCopy[status];
      await sendInAppNotifications(
        admin,
        Array.from(targetAccountIds).map((accId) => ({
          accountId: accId,
          type: "tournament_registration_updated",
          title: copy.title,
          body: copy.body,
          actionUrl: `/tournaments/${tourn.slug}`,
          metadata: {
            tournamentId: tourn.id,
            registrationId,
            status,
          },
        }))
      );
    }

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
    if (!isValidUuid(tournamentId)) {
      return { success: false, error: "ID turnamen tidak valid." };
    }

    const admin = createAdminClient() as any;
    const { data: tourn } = await admin
      .from("tournaments")
      .select("id, slug, organizer_profile_id")
      .eq("id", tournamentId)
      .maybeSingle();

    if (!tourn) return { success: false, error: "Turnamen tidak ditemukan." };
    const check = await verifyOrganizerAuthority(auth.user.id, tourn.organizer_profile_id);
    if (!check.allowed) return { success: false, error: check.error };

    const { error } = await admin
      .from("tournaments")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", tournamentId);

    if (error) return { success: false, error: error.message };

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
    if (!isValidUuid(input.tournamentId)) {
      return { success: false, error: "ID turnamen tidak valid." };
    }

    const admin = createAdminClient() as any;
    const { data: tourn } = await admin
      .from("tournaments")
      .select("id, slug, organizer_profile_id")
      .eq("id", input.tournamentId)
      .maybeSingle();

    if (!tourn) return { success: false, error: "Turnamen tidak ditemukan." };
    const check = await verifyOrganizerAuthority(auth.user.id, tourn.organizer_profile_id);
    if (!check.allowed) return { success: false, error: check.error };

    const matchMode = input.matchMode === "battle_royale_lobby" ? "battle_royale_lobby" : "head_to_head";
    let sideAId: string | null = null;
    let sideBId: string | null = null;

    if (matchMode === "head_to_head") {
      if (!isValidUuid(input.sideARegistrationId) || !isValidUuid(input.sideBRegistrationId)) {
        return { success: false, error: "Pilih Peserta A dan Peserta B yang valid." };
      }
      sideAId = input.sideARegistrationId.trim();
      sideBId = input.sideBRegistrationId.trim();

      if (sideAId === sideBId) {
        return {
          success: false,
          error: "Peserta A dan Peserta B tidak boleh merupakan tim atau atlet yang sama.",
        };
      }

      // H-05: Verify BOTH registrations belong strictly to this tournament
      const { data: validRegs } = await admin
        .from("tournament_registrations")
        .select("id, status")
        .eq("tournament_id", tourn.id)
        .in("id", [sideAId, sideBId]);

      if (!validRegs || validRegs.length !== 2) {
        return {
          success: false,
          error: "Kedua peserta pertandingan harus terdaftar pada turnamen ini.",
        };
      }

      const unapproved = validRegs.filter(
        (r: any) => !["approved", "checked_in"].includes(r.status)
      );
      if (unapproved.length > 0) {
        return {
          success: false,
          error: "Pastikan kedua peserta sudah berstatus Disetujui atau Check-In sebelum dijadwalkan.",
        };
      }
    }

    const safeRoundNumber = Math.max(1, Math.min(99, Number(input.roundNumber) || 1));
    const safeMatchNumber = Math.max(1, Math.min(999, Number(input.matchNumber) || 1));

    const { data: match, error } = await admin
      .from("tournament_matches")
      .insert({
        tournament_id: tourn.id,
        round_name: input.roundName?.trim() || `Babak ${safeRoundNumber}`,
        round_number: safeRoundNumber,
        match_number: safeMatchNumber,
        match_mode: matchMode,
        side_a_registration_id: sideAId,
        side_b_registration_id: sideBId,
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
    if (!isValidUuid(input.tournamentId) || !isValidUuid(input.matchId)) {
      return { success: false, error: "ID turnamen atau pertandingan tidak valid." };
    }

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
      .eq("tournament_id", tourn.id)
      .maybeSingle();

    if (!match) return { success: false, error: "Pertandingan tidak ditemukan." };
    if (match.rating_processed_at) {
      return {
        success: false,
        error: "Hasil pertandingan ini sudah dikunci dan dihitung ke dalam sistem rating.",
      };
    }

    // Effective tier: only rated if is_rated === true AND rating_approval_status === 'approved'
    const isOfficiallyRated =
      Boolean(tourn.is_rated) && tourn.rating_approval_status === "approved";
    const effectiveTier: TournamentTier = isOfficiallyRated
      ? (tourn.tier as TournamentTier)
      : "unrated";

    // Pre-load & strictly validate match registrations scoped to tourn.id BEFORE acquiring atomic lock
    const participantPlayerIds = new Set<string>();
    const involvedProfileIds = new Set<string>();

    let preparedBrEntries: Array<{
      registrationId: string;
      teamProfileId?: string | null;
      playerProfileIds: string[];
      placement: number;
      teamKills: number;
    }> = [];

    let preparedH2H: {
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
    } | null = null;

    if (match.match_mode === "battle_royale_lobby") {
      const lobbyList = input.lobbyResults || [];
      if (lobbyList.length < 2) {
        return {
          success: false,
          error: "Masukkan hasil minimal 2 tim atau peserta untuk match Battle Royale Lobby.",
        };
      }

      const regIds = lobbyList.map((l) => l.registrationId);
      if (regIds.some((id) => !isValidUuid(id)) || new Set(regIds).size !== regIds.length) {
        return {
          success: false,
          error: "Daftar peserta lobby tidak valid atau terdapat duplikasi peserta.",
        };
      }

      const { data: regs } = await admin
        .from("tournament_registrations")
        .select("id, participant_profile_id, entry_type, roster_player_ids, coach_profile_id")
        .eq("tournament_id", tourn.id)
        .in("id", regIds);

      if (!regs || regs.length !== regIds.length) {
        return {
          success: false,
          error: "Sebagian peserta lobby tidak terdaftar pada turnamen ini.",
        };
      }

      const regMap = new Map<string, any>(regs.map((r: any) => [r.id, r]));
      preparedBrEntries = lobbyList.map((lr) => {
        const r = regMap.get(lr.registrationId);
        const players: string[] =
          r.entry_type === "solo"
            ? [r.participant_profile_id]
            : Array.isArray(r.roster_player_ids) && r.roster_player_ids.length > 0
            ? r.roster_player_ids
            : [];
        players.forEach((pid) => {
          participantPlayerIds.add(pid);
          involvedProfileIds.add(pid);
        });
        involvedProfileIds.add(r.participant_profile_id);
        if (r.coach_profile_id) involvedProfileIds.add(r.coach_profile_id);

        return {
          registrationId: lr.registrationId,
          teamProfileId: r.entry_type === "team" ? r.participant_profile_id : null,
          playerProfileIds: players,
          placement: Math.max(1, Math.round(Number(lr.placement) || 1)),
          teamKills: Math.max(0, Math.round(Number(lr.kills) || 0)),
        };
      });
    } else {
      if (
        !match.side_a_registration_id ||
        !match.side_b_registration_id ||
        match.side_a_registration_id === match.side_b_registration_id
      ) {
        return { success: false, error: "Konfigurasi peserta pada pertandingan ini tidak valid." };
      }

      const { data: regs } = await admin
        .from("tournament_registrations")
        .select("id, participant_profile_id, entry_type, roster_player_ids, coach_profile_id")
        .eq("tournament_id", tourn.id)
        .in("id", [match.side_a_registration_id, match.side_b_registration_id]);

      const regA = (regs || []).find((r: any) => r.id === match.side_a_registration_id);
      const regB = (regs || []).find((r: any) => r.id === match.side_b_registration_id);

      if (!regA || !regB) {
        return {
          success: false,
          error: "Peserta pertandingan tidak ditemukan pada turnamen ini.",
        };
      }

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

      [...playersA, ...playersB].forEach((pid) => {
        participantPlayerIds.add(pid);
        involvedProfileIds.add(pid);
      });
      involvedProfileIds.add(regA.participant_profile_id);
      involvedProfileIds.add(regB.participant_profile_id);
      if (regA.coach_profile_id) involvedProfileIds.add(regA.coach_profile_id);
      if (regB.coach_profile_id) involvedProfileIds.add(regB.coach_profile_id);

      preparedH2H = {
        sideA: {
          registrationId: regA.id,
          teamProfileId: regA.entry_type === "team" ? regA.participant_profile_id : null,
          playerProfileIds: playersA,
          score: Math.max(0, Number(input.scoreA) || 0),
        },
        sideB: {
          registrationId: regB.id,
          teamProfileId: regB.entry_type === "team" ? regB.participant_profile_id : null,
          playerProfileIds: playersB,
          score: Math.max(0, Number(input.scoreB) || 0),
        },
      };
    }

    // Validate mvpProfileId strictly belongs to participating players in this match
    let safeMvpProfileId: string | null = null;
    if (input.mvpProfileId && input.mvpProfileId.trim()) {
      if (!isValidUuid(input.mvpProfileId) || !participantPlayerIds.has(input.mvpProfileId.trim())) {
        return {
          success: false,
          error: "MVP pertandingan harus merupakan salah satu pemain yang bertanding pada match ini.",
        };
      }
      safeMvpProfileId = input.mvpProfileId.trim();
    }

    const playerStatsMap: Record<string, OptionalPlayerMatchStats> = {};
    for (const s of input.playerStats || []) {
      if (!participantPlayerIds.has(s.profileId)) continue;
      playerStatsMap[s.profileId] = {
        kills: s.kills,
        deaths: s.deaths,
        assists: s.assists,
        objectiveScore: s.objectiveScore,
        performanceScore: s.performanceScore,
        isMvp: Boolean(s.isMvp) || safeMvpProfileId === s.profileId,
      };
    }
    if (safeMvpProfileId && !playerStatsMap[safeMvpProfileId]) {
      playerStatsMap[safeMvpProfileId] = { isMvp: true };
    }

    // ATOMIC LOCK: claim rating_processed_at BEFORE computing ratings to eliminate double-rating race conditions
    const nowIso = new Date().toISOString();
    const { data: claimedMatch, error: lockErr } = await admin
      .from("tournament_matches")
      .update({
        rating_processed_at: nowIso,
        updated_at: nowIso,
      })
      .eq("id", match.id)
      .eq("tournament_id", tourn.id)
      .is("rating_processed_at", null)
      .select("id")
      .maybeSingle();

    if (lockErr || !claimedMatch) {
      return {
        success: false,
        error: "Hasil pertandingan ini sudah dikunci atau sedang diproses oleh permintaan lain.",
      };
    }

    let processedPlayers = 0;

    try {
      if (match.match_mode === "battle_royale_lobby") {
        const res = await processBattleRoyaleLobbyRatings({
          tournamentId: tourn.id,
          matchId: match.id,
          tier: effectiveTier,
          entries: preparedBrEntries,
          playerStatsMap,
        });
        processedPlayers = res.processedPlayers;
      } else if (preparedH2H) {
        const res = await processHeadToHeadMatchRatings({
          tournamentId: tourn.id,
          matchId: match.id,
          tier: effectiveTier,
          sideA: preparedH2H.sideA,
          sideB: preparedH2H.sideB,
          winnerSide: input.winnerSide,
          playerStatsMap,
        });
        processedPlayers = res.processedPlayers;
      }
    } catch (ratingErr: any) {
      // Release lock if calculation aborted before commit completion
      await admin
        .from("tournament_matches")
        .update({ rating_processed_at: null, updated_at: new Date().toISOString() })
        .eq("id", match.id)
        .eq("tournament_id", tourn.id);
      throw ratingErr;
    }

    const winnerRegId =
      match.match_mode === "battle_royale_lobby"
        ? preparedBrEntries.find((e) => e.placement === 1)?.registrationId || null
        : input.winnerSide === "A"
        ? match.side_a_registration_id
        : input.winnerSide === "B"
        ? match.side_b_registration_id
        : null;

    const { error: matchUpdateErr } = await admin
      .from("tournament_matches")
      .update({
        score_a: match.match_mode === "battle_royale_lobby" ? 0 : Math.max(0, Number(input.scoreA) || 0),
        score_b: match.match_mode === "battle_royale_lobby" ? 0 : Math.max(0, Number(input.scoreB) || 0),
        winner_registration_id: winnerRegId,
        is_draw: match.match_mode !== "battle_royale_lobby" && input.winnerSide === "draw",
        lobby_results_jsonb: match.match_mode === "battle_royale_lobby" ? input.lobbyResults || [] : [],
        mvp_profile_id: safeMvpProfileId,
        status: "completed",
        played_at: nowIso,
        updated_at: nowIso,
      })
      .eq("id", match.id)
      .eq("tournament_id", tourn.id);

    if (matchUpdateErr) {
      return { success: false, error: matchUpdateErr.message || "Gagal memperbarui status match." };
    }

    // Notifikasi hasil pertandingan dan pembaruan Rating ESBR kepada seluruh peserta terkait
    const matchProfileIds = Array.from(involvedProfileIds).filter((pid) => isValidUuid(pid));
    if (matchProfileIds.length > 0) {
      const { data: involvedProfiles } = await admin
        .from("profiles")
        .select("id, account_id")
        .in("id", matchProfileIds);

      const notifiedAccounts = new Set<string>();
      const matchNotifs: InAppNotificationInput[] = [];
      for (const p of involvedProfiles || []) {
        const accId = p?.account_id as string | null;
        if (!accId || notifiedAccounts.has(accId)) continue;
        notifiedAccounts.add(accId);
        matchNotifs.push({
          accountId: accId,
          type: isOfficiallyRated ? "rating_updated" : "tournament_result",
          title: isOfficiallyRated
            ? "Hasil Match & Rating ESBR Diperbarui"
            : "Hasil Pertandingan Turnamen Tercatat",
          body: isOfficiallyRated
            ? `Hasil ${match.round_name || "pertandingan"} pada "${tourn.title}" telah diproses. Rating OVR dan peringkat ESBR Anda telah diperbarui.`
            : `Hasil ${match.round_name || "pertandingan"} pada "${tourn.title}" telah disimpan oleh panitia.`,
          actionUrl: isOfficiallyRated ? "/leaderboard" : `/tournaments/${tourn.slug}`,
          metadata: {
            tournamentId: tourn.id,
            matchId: match.id,
            isOfficiallyRated,
          },
        });
      }
      await sendInAppNotifications(admin, matchNotifs);
    }

    // Revalidate leaderboard, tournament, and all participant profile pages
    revalidatePath(`/tournaments/${tourn.slug}`);
    revalidatePath(`/me/organizer/tournaments/${tourn.id}`);
    revalidatePath("/leaderboard");
    revalidatePath("/explore");
    revalidatePath("/");
    await revalidateProfilePaths(admin, Array.from(involvedProfileIds));

    return {
      success: true,
      processedPlayers,
      isOfficiallyRated,
      message: isOfficiallyRated
        ? `Skor disimpan dan Rating ESBR untuk ${processedPlayers} pemain (serta Tim dan Pelatih terkait) berhasil diperbarui otomatis.`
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
    if (!isValidUuid(input.tournamentId)) {
      return { success: false, error: "ID turnamen tidak valid." };
    }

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
      { id: input.firstRegistrationId?.trim() || null, placement: 1 },
      { id: input.secondRegistrationId?.trim() || null, placement: 2 },
      { id: input.thirdRegistrationId?.trim() || null, placement: 3 },
    ].filter((x) => Boolean(x.id)) as Array<{ id: string; placement: number }>;

    if (podiumRegIds.length === 0 || !podiumRegIds.some((p) => p.placement === 1)) {
      return { success: false, error: "Pilih minimal Juara 1 untuk memfinalisasi podium." };
    }

    if (podiumRegIds.some((p) => !isValidUuid(p.id))) {
      return { success: false, error: "ID peserta podium tidak valid." };
    }

    // H-05: Reject duplicate 1st/2nd/3rd registration IDs
    const uniquePodiumIds = new Set(podiumRegIds.map((p) => p.id));
    if (uniquePodiumIds.size !== podiumRegIds.length) {
      return {
        success: false,
        error: "Peserta untuk Juara 1, Juara 2, dan Juara 3 tidak boleh sama.",
      };
    }

    // Load podium registrations strictly scoped to tourn.id
    const { data: regs } = await admin
      .from("tournament_registrations")
      .select("id, participant_profile_id, entry_type, roster_player_ids, coach_profile_id")
      .eq("tournament_id", tourn.id)
      .in(
        "id",
        podiumRegIds.map((p) => p.id)
      );

    if (!regs || regs.length !== podiumRegIds.length) {
      return {
        success: false,
        error: "Peserta podium yang dipilih harus terdaftar pada turnamen ini.",
      };
    }

    // Validate mvpProfileId belongs to an approved/checked_in participant in this tournament
    let safeMvpProfileId: string | null = null;
    if (input.mvpProfileId && input.mvpProfileId.trim()) {
      if (!isValidUuid(input.mvpProfileId)) {
        return { success: false, error: "ID profil MVP turnamen tidak valid." };
      }
      const candidateMvpId = input.mvpProfileId.trim();
      const { data: allApprovedRegs } = await admin
        .from("tournament_registrations")
        .select("participant_profile_id, entry_type, roster_player_ids")
        .eq("tournament_id", tourn.id)
        .in("status", ["approved", "checked_in"]);

      const validTournPlayerIds = new Set<string>();
      for (const ar of allApprovedRegs || []) {
        if (ar.entry_type === "solo") {
          validTournPlayerIds.add(ar.participant_profile_id);
        } else if (Array.isArray(ar.roster_player_ids)) {
          ar.roster_player_ids.forEach((pid: string) => validTournPlayerIds.add(pid));
        }
      }

      if (!validTournPlayerIds.has(candidateMvpId)) {
        return {
          success: false,
          error: "MVP turnamen harus berasal dari daftar peserta aktif pada turnamen ini.",
        };
      }
      safeMvpProfileId = candidateMvpId;
    }

    // ATOMIC LOCK on podium_finalized_at IS NULL BEFORE applying bonuses
    const nowIso = new Date().toISOString();
    const { data: claimedPodium, error: podiumLockErr } = await admin
      .from("tournaments")
      .update({
        podium_finalized_at: nowIso,
        updated_at: nowIso,
      })
      .eq("id", tourn.id)
      .is("podium_finalized_at", null)
      .select("id")
      .maybeSingle();

    if (podiumLockErr || !claimedPodium) {
      return {
        success: false,
        error: "Podium juara turnamen ini sudah difinalisasi atau sedang diproses.",
      };
    }

    const placementsForRating: Array<{
      placement: number;
      teamProfileId?: string | null;
      playerProfileIds: string[];
    }> = [];
    const involvedProfileIds = new Set<string>();
    const profilePlacementMap = new Map<string, number>();

    for (const p of podiumRegIds) {
      const reg = regs.find((r: any) => r.id === p.id);
      if (!reg) continue;

      await admin
        .from("tournament_registrations")
        .update({ final_placement: p.placement, updated_at: nowIso })
        .eq("id", reg.id)
        .eq("tournament_id", tourn.id);

      const players: string[] =
        reg.entry_type === "solo"
          ? [reg.participant_profile_id]
          : Array.isArray(reg.roster_player_ids)
          ? reg.roster_player_ids
          : [];

      const recordPlacement = (pid: string) => {
        involvedProfileIds.add(pid);
        const existing = profilePlacementMap.get(pid);
        if (!existing || p.placement < existing) {
          profilePlacementMap.set(pid, p.placement);
        }
      };

      players.forEach(recordPlacement);
      recordPlacement(reg.participant_profile_id);
      if (reg.coach_profile_id) recordPlacement(reg.coach_profile_id);

      placementsForRating.push({
        placement: p.placement,
        teamProfileId: reg.entry_type === "team" ? reg.participant_profile_id : null,
        playerProfileIds: players,
      });
    }

    if (safeMvpProfileId) involvedProfileIds.add(safeMvpProfileId);

    const isOfficiallyRated =
      Boolean(tourn.is_rated) && tourn.rating_approval_status === "approved";

    try {
      if (isOfficiallyRated) {
        await applyTournamentPodiumBonuses({
          tournamentId: tourn.id,
          tier: tourn.tier as TournamentTier,
          placements: placementsForRating,
          mvpProfileId: safeMvpProfileId,
        });
      }
    } catch (bonusErr: any) {
      await admin
        .from("tournaments")
        .update({ podium_finalized_at: null, updated_at: new Date().toISOString() })
        .eq("id", tourn.id);
      throw bonusErr;
    }

    await admin
      .from("tournaments")
      .update({
        status: "completed",
        mvp_profile_id: safeMvpProfileId,
        updated_at: nowIso,
      })
      .eq("id", tourn.id);

    await recalculateOrganizerReputation(tourn.organizer_profile_id);

    // Notifikasi hasil podium & bonus Rating ESBR ke peserta pemenang dan MVP
    const podiumProfileIds = Array.from(involvedProfileIds).filter((pid) => isValidUuid(pid));
    if (podiumProfileIds.length > 0) {
      const { data: podiumProfiles } = await admin
        .from("profiles")
        .select("id, account_id")
        .in("id", podiumProfileIds);

      const accountResultMap = new Map<string, { placement?: number; isMvp: boolean }>();
      for (const p of podiumProfiles || []) {
        const accId = p?.account_id as string | null;
        if (!accId) continue;
        const placement = profilePlacementMap.get(p.id);
        const isMvp = safeMvpProfileId === p.id;
        const prev = accountResultMap.get(accId);
        accountResultMap.set(accId, {
          placement:
            placement && (!prev?.placement || placement < prev.placement)
              ? placement
              : prev?.placement,
          isMvp: Boolean(prev?.isMvp || isMvp),
        });
      }

      const podiumNotifs: InAppNotificationInput[] = Array.from(accountResultMap.entries()).map(
        ([accId, info]) => {
          const rankText = info.placement ? `Juara ${info.placement}` : "Podium Resmi";
          const mvpSuffix = info.isMvp ? " Anda juga terpilih sebagai MVP Turnamen." : "";
          const ratingSuffix = isOfficiallyRated
            ? " Bonus Rating ESBR resmi telah diterapkan ke profil Anda."
            : "";
          return {
            accountId: accId,
            type: isOfficiallyRated ? "rating_updated" : "tournament_result",
            title: isOfficiallyRated
              ? "Podium Turnamen & Bonus ESBR Resmi"
              : "Hasil Podium Turnamen Resmi",
            body: `Selamat! Anda meraih ${rankText} pada turnamen "${tourn.title}".${mvpSuffix}${ratingSuffix}`,
            actionUrl: `/tournaments/${tourn.slug}`,
            metadata: {
              tournamentId: tourn.id,
              placement: info.placement || null,
              isMvp: info.isMvp,
              isOfficiallyRated,
            },
          };
        }
      );

      await sendInAppNotifications(admin, podiumNotifs);
    }

    revalidatePath("/tournaments");
    revalidatePath(`/tournaments/${tourn.slug}`);
    revalidatePath(`/me/organizer/tournaments/${tourn.id}`);
    revalidatePath("/leaderboard");
    revalidatePath("/");
    await revalidateProfilePaths(admin, Array.from(involvedProfileIds));

    return {
      success: true,
      message: isOfficiallyRated
        ? "Podium juara difinalisasi dan Bonus Rating Juara + MVP berhasil diterapkan ke seluruh pemain, tim, dan pelatih."
        : "Podium juara turnamen berhasil difinalisasi.",
    };
  } catch (err: any) {
    return { success: false, error: err?.message || "Gagal memfinalisasi podium turnamen." };
  }
}
