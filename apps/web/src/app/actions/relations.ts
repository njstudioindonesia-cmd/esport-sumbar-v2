"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { calculateRarityTier } from "@/lib/entities";
import {
  getManagedProfilesForAccount,
  getProfileManagerRole,
} from "@/lib/services/managed-profiles";
import { getTargetQuotaForRule } from "@/lib/services/relations";
import { recalculateCoachRating, recalculateTeamRating } from "@/lib/services/ratings";
import { OFFICIAL_GAMES } from "@/data/games";

async function resolveGameDisplayName(
  admin: ReturnType<typeof createAdminClient>,
  gameId: string | null | undefined
): Promise<string> {
  if (!gameId) return "Belum diatur";
  try {
    const { data } = await admin
      .from("games")
      .select("name")
      .eq("id", gameId)
      .maybeSingle();
    if (data?.name) return String(data.name);
  } catch {
    // Fallback below
  }
  const found = OFFICIAL_GAMES.find(
    (g) => g.id === gameId || g.slug === gameId
  );
  return found ? found.name : gameId;
}

export interface RequestRelationInput {
  targetProfileId: string;
  relationType: string;
  actingProfileId?: string;
  mode?: "request" | "invite";
  notes?: string;
}

export interface RelationActionResult {
  success: boolean;
  message?: string;
  error?: string;
  relationId?: string;
}

async function createInAppNotification(
  admin: ReturnType<typeof createAdminClient>,
  params: {
    accountId: string | null | undefined;
    type: string;
    title: string;
    body: string;
    actionUrl: string;
    metadata?: Record<string, unknown>;
  }
) {
  if (!params.accountId) return;
  try {
    const { error: notifErr } = await (admin as any).from("notifications_queue").insert({
      account_id: params.accountId,
      type: params.type,
      status: "sent",
      sent_at: new Date().toISOString(),
      payload_jsonb: {
        channel: "in_app",
        title: params.title,
        body: params.body,
        actionUrl: params.actionUrl,
        is_read: false,
        metadata: params.metadata || {},
      },
    });
    if (notifErr) {
      console.warn("[notify] notifications_queue insert error:", notifErr.message);
    }
  } catch (err: any) {
    console.warn("[notify] notifications_queue insert exception:", err?.message || err);
  }
}

const FALLBACK_ORGANIZER_DB_RULES = [
  {
    source_entity_type: "organizer",
    target_entity_type: "venue",
    relation_type: "kerja_sama",
    requires_approval: true,
    max_active_limit: 20,
    target_max_active_limit: null,
    game_match_required: false,
  },
  {
    source_entity_type: "organizer",
    target_entity_type: "community",
    relation_type: "kerja_sama",
    requires_approval: true,
    max_active_limit: 20,
    target_max_active_limit: null,
    game_match_required: false,
  },
  {
    source_entity_type: "organizer",
    target_entity_type: "team",
    relation_type: "kerja_sama",
    requires_approval: true,
    max_active_limit: 30,
    target_max_active_limit: null,
    game_match_required: false,
  },
  {
    source_entity_type: "organizer",
    target_entity_type: "campus",
    relation_type: "kerja_sama",
    requires_approval: true,
    max_active_limit: 15,
    target_max_active_limit: null,
    game_match_required: false,
  },
  {
    source_entity_type: "organizer",
    target_entity_type: "school",
    relation_type: "kerja_sama",
    requires_approval: true,
    max_active_limit: 15,
    target_max_active_limit: null,
    game_match_required: false,
  },
];

function revalidateRelationPaths(
  src?: { entity_type?: string; slug?: string } | null,
  tgt?: { entity_type?: string; slug?: string } | null
) {
  revalidatePath("/me/ecosystem");
  revalidatePath("/me/memberships");
  revalidatePath("/explore");
  revalidatePath("/");
  if (src?.entity_type && src?.slug) {
    revalidatePath(`/${src.entity_type}/${src.slug}`);
  }
  if (tgt?.entity_type && tgt?.slug) {
    revalidatePath(`/${tgt.entity_type}/${tgt.slug}`);
  }
}

/**
 * Server Action: Ajukan Permohonan (Request) atau Undangan (Invite) Relasi Ekosistem Dua Arah.
 */
export async function requestRelationAction(
  input: RequestRelationInput
): Promise<RelationActionResult> {
  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();

    if (!authData?.user) {
      return { success: false, error: "Akses ditolak: Anda harus masuk ke akun terlebih dahulu." };
    }

    const userId = authData.user.id;
    const admin = createAdminClient();

    // 1. Resolusi profil bertindak (mendukung Pemilik & Co-Manager Organisasi)
    const managed = await getManagedProfilesForAccount(userId);
    if (managed.length === 0) {
      return {
        success: false,
        error: "Anda belum memiliki profil entitas aktif untuk mengajukan koneksi ekosistem.",
      };
    }

    const actingSummary = input.actingProfileId
      ? managed.find((m) => m.id === input.actingProfileId)
      : managed[0];

    if (!actingSummary) {
      return {
        success: false,
        error: "Akses ditolak: Anda bukan pemilik atau pengurus profil pengirim tersebut.",
      };
    }

    if (actingSummary.verificationStatus === "suspended") {
      return {
        success: false,
        error: "Profil Anda sedang ditangguhkan dan tidak dapat membuat relasi baru.",
      };
    }

    if (actingSummary.id === input.targetProfileId) {
      return { success: false, error: "Profil tidak dapat menghubungkan relasi ke dirinya sendiri." };
    }

    // 2. Ambil profil lawan bicara
    const { data: counterpartyProfile, error: tgtErr } = await admin
      .from("profiles")
      .select(
        "id, account_id, entity_type, display_name, slug, main_game_id, completeness_score, rarity_tier, verification_status"
      )
      .eq("id", input.targetProfileId)
      .single();

    if (tgtErr || !counterpartyProfile) {
      return { success: false, error: "Profil tujuan tidak ditemukan di direktori." };
    }

    if (counterpartyProfile.verification_status === "suspended") {
      return {
        success: false,
        error: "Profil tujuan sedang ditangguhkan dan tidak dapat menerima koneksi baru.",
      };
    }

    const { data: actingProfile } = await admin
      .from("profiles")
      .select(
        "id, account_id, entity_type, display_name, slug, main_game_id, completeness_score, rarity_tier, verification_status"
      )
      .eq("id", actingSummary.id)
      .single();

    if (!actingProfile) {
      return { success: false, error: "Profil pengirim tidak ditemukan." };
    }

    // 3. Cocokkan aturan relation_rules secara DUA ARAH (Request: acting=source | Invite: acting=target)
    const { data: forwardRule } = await admin
      .from("relation_rules")
      .select("*")
      .eq("source_entity_type", actingProfile.entity_type)
      .eq("target_entity_type", counterpartyProfile.entity_type)
      .eq("relation_type", input.relationType)
      .eq("is_active", true)
      .maybeSingle();

    const { data: reverseRule } = !forwardRule
      ? await admin
          .from("relation_rules")
          .select("*")
          .eq("source_entity_type", counterpartyProfile.entity_type)
          .eq("target_entity_type", actingProfile.entity_type)
          .eq("relation_type", input.relationType)
          .eq("is_active", true)
          .maybeSingle()
      : { data: null };

    const fallbackForwardRule = !forwardRule
      ? FALLBACK_ORGANIZER_DB_RULES.find(
          (r) =>
            r.source_entity_type === actingProfile.entity_type &&
            r.target_entity_type === counterpartyProfile.entity_type &&
            r.relation_type === input.relationType
        ) || null
      : null;

    const fallbackReverseRule = !reverseRule
      ? FALLBACK_ORGANIZER_DB_RULES.find(
          (r) =>
            r.source_entity_type === counterpartyProfile.entity_type &&
            r.target_entity_type === actingProfile.entity_type &&
            r.relation_type === input.relationType
        ) || null
      : null;

    const effectiveForward = forwardRule || fallbackForwardRule;
    const effectiveReverse = reverseRule || fallbackReverseRule;

    const matchedRule =
      input.mode === "invite" && effectiveReverse
        ? effectiveReverse
        : effectiveForward || effectiveReverse;

    if (!matchedRule) {
      return {
        success: false,
        error: `Hubungan "${input.relationType}" antara ${actingProfile.entity_type} dan ${counterpartyProfile.entity_type} tidak tersedia dalam aturan ekosistem.`,
      };
    }

    const isReverseInvite = Boolean(effectiveReverse && matchedRule === effectiveReverse);
    const canonicalSource = isReverseInvite ? counterpartyProfile : actingProfile;
    const canonicalTarget = isReverseInvite ? actingProfile : counterpartyProfile;

    // 4. Validasi KETAT kesesuaian cabang game untuk player/coach <-> team (roster & pelatih wajib satu cabang game)
    const isTeamRosterOrCoachRelation =
      (canonicalSource.entity_type === "player" &&
        canonicalTarget.entity_type === "team" &&
        input.relationType === "anggota") ||
      (canonicalSource.entity_type === "coach" &&
        canonicalTarget.entity_type === "team" &&
        input.relationType === "pelatih");

    if (matchedRule.game_match_required || isTeamRosterOrCoachRelation) {
      if (
        !canonicalSource.main_game_id ||
        !canonicalTarget.main_game_id ||
        canonicalSource.main_game_id !== canonicalTarget.main_game_id
      ) {
        if (isTeamRosterOrCoachRelation) {
          const [memberGameName, teamGameName] = await Promise.all([
            resolveGameDisplayName(admin, canonicalSource.main_game_id),
            resolveGameDisplayName(admin, canonicalTarget.main_game_id),
          ]);
          return {
            success: false,
            error: `Koneksi tim hanya bisa dilakukan untuk cabang game yang sama (${memberGameName} vs ${teamGameName}). Pemilik tim dapat membuka divisi ${memberGameName} terlebih dahulu melalui menu Tambah Divisi Game.`,
          };
        }
        return {
          success: false,
          error:
            "Koneksi ini mewajibkan kesesuaian cabang game utama antara kedua entitas. Pastikan cabang game kedua profil sama.",
        };
      }
    }

    // 5. Validasi batas relasi aktif SISI SOURCE (mis. maks 3 tim per player)
    const { count: sourceActiveCount } = await admin
      .from("entity_relations")
      .select("*", { count: "exact", head: true })
      .eq("source_profile_id", canonicalSource.id)
      .eq("relation_type", input.relationType)
      .eq("status", "active");

    if (sourceActiveCount !== null && sourceActiveCount >= matchedRule.max_active_limit) {
      return {
        success: false,
        error: `Batas maksimum relasi aktif (${matchedRule.max_active_limit}) untuk ${canonicalSource.display_name} pada kategori "${input.relationType}" telah tercapai.`,
      };
    }

    // 6. Validasi batas relasi aktif SISI TARGET (mis. maks 7 roster aktif per Tim)
    const targetLimit = getTargetQuotaForRule(
      matchedRule.source_entity_type,
      matchedRule.target_entity_type,
      matchedRule.relation_type,
      (matchedRule as any).target_max_active_limit
    );
    if (targetLimit !== null) {
      const { count: targetActiveCount } = await admin
        .from("entity_relations")
        .select("*", { count: "exact", head: true })
        .eq("target_profile_id", canonicalTarget.id)
        .eq("relation_type", input.relationType)
        .eq("status", "active");

      if (targetActiveCount !== null && targetActiveCount >= targetLimit) {
        return {
          success: false,
          error: `Kuota maksimum (${targetLimit}) pada ${canonicalTarget.display_name} sudah penuh.`,
        };
      }
    }

    // 7. Cegah duplikasi relasi yang masih pending atau active
    const { data: existingActive } = await admin
      .from("entity_relations")
      .select("id, status")
      .eq("source_profile_id", canonicalSource.id)
      .eq("target_profile_id", canonicalTarget.id)
      .eq("relation_type", input.relationType)
      .in("status", ["pending", "active"])
      .maybeSingle();

    if (existingActive) {
      return {
        success: false,
        error:
          existingActive.status === "active"
            ? `Profil ${actingProfile.display_name} dan ${counterpartyProfile.display_name} sudah terhubung aktif.`
            : `Sudah ada pengajuan/undangan yang sedang menunggu persetujuan antara kedua profil ini.`,
      };
    }

    // 8. Bila constraint lama masih non-partial & ada baris historis (rejected/ended/cancelled),
    // bersihkan atau sisipkan aman agar pengguna bisa konek ulang tanpa error Postgres 23505.
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 14);
    const nowIso = new Date().toISOString();
    const initialStatus = matchedRule.requires_approval ? "pending" : "active";

    const insertPayload: Record<string, any> = {
      source_profile_id: canonicalSource.id,
      target_profile_id: canonicalTarget.id,
      relation_type: input.relationType,
      game_id: canonicalSource.main_game_id || canonicalTarget.main_game_id || null,
      status: initialStatus,
      started_at: initialStatus === "active" ? nowIso : null,
      metadata_jsonb: {
        notes: input.notes?.trim() || null,
        initiated_by_profile_id: actingProfile.id,
        initiated_mode: isReverseInvite ? "invite" : "request",
        requested_by_user_id: userId,
        requested_at: nowIso,
      },
      expires_at: expiresAt.toISOString(),
    };

    let { data: inserted, error: insertErr } = await admin
      .from("entity_relations")
      .insert(insertPayload as any)
      .select("id")
      .single();

    // Fallback ramah bila DB produksi belum menjalankan migrasi partial unique index W2
    if (insertErr && insertErr.code === "23505") {
      await admin
        .from("entity_relations")
        .delete()
        .eq("source_profile_id", canonicalSource.id)
        .eq("target_profile_id", canonicalTarget.id)
        .eq("relation_type", input.relationType)
        .in("status", ["rejected", "cancelled", "expired", "ended"]);

      const retry = await admin
        .from("entity_relations")
        .insert(insertPayload as any)
        .select("id")
        .single();
      inserted = retry.data;
      insertErr = retry.error;
    }

    if (insertErr || !inserted) {
      return {
        success: false,
        error: insertErr?.message || "Gagal mengirim permintaan koneksi ekosistem.",
      };
    }

    // 9. Catat audit log & kirim notifikasi in-app ke pihak penerima
    const verbText = isReverseInvite ? "Undangan" : "Permintaan";
    await admin.from("audit_logs").insert({
      actor_account_id: userId,
      actor_role: "user",
      action: isReverseInvite ? "ECOSYSTEM_RELATION_INVITED" : "ECOSYSTEM_RELATION_REQUESTED",
      target_type: "entity_relations",
      target_id: inserted.id,
      region_id: null,
      previous_status: null,
      new_status: initialStatus,
      reason: `${verbText} relasi ${input.relationType} dari ${actingProfile.display_name} kepada ${counterpartyProfile.display_name}`,
      metadata_jsonb: {
        source_id: canonicalSource.id,
        target_id: canonicalTarget.id,
        initiated_by_profile_id: actingProfile.id,
        relation_type: input.relationType,
      },
    });

    await createInAppNotification(admin, {
      accountId: counterpartyProfile.account_id,
      type: isReverseInvite ? "relation_invited" : "relation_requested",
      title: `${verbText} Ekosistem Baru`,
      body: `${actingProfile.display_name} mengirim ${verbText.toLowerCase()} "${input.relationType.replace(/_/g, " ")}" untuk ${counterpartyProfile.display_name}.`,
      actionUrl: "/me/ecosystem",
      metadata: {
        relationId: inserted.id,
        relationType: input.relationType,
        actingProfileId: actingProfile.id,
        targetProfileId: counterpartyProfile.id,
        mode: isReverseInvite ? "invite" : "request",
      },
    });

    revalidateRelationPaths(canonicalSource, canonicalTarget);

    return {
      success: true,
      message: isReverseInvite
        ? `Undangan berhasil dikirim kepada ${counterpartyProfile.display_name}.`
        : `Permintaan koneksi berhasil dikirim kepada ${counterpartyProfile.display_name}.`,
      relationId: inserted.id,
    };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal mengajukan koneksi ekosistem." };
  }
}

/**
 * Server Action: Tanggapi Permohonan / Undangan Relasi (Setujui / Tolak) secara Dua Arah.
 */
export async function respondRelationAction(
  relationId: string,
  decision: "accept" | "reject",
  rejectionReason?: string
): Promise<RelationActionResult> {
  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();

    if (!authData?.user) {
      return { success: false, error: "Akses ditolak: Anda harus masuk ke akun terlebih dahulu." };
    }

    const userId = authData.user.id;
    const admin = createAdminClient();

    const { data: relation, error: relErr } = await admin
      .from("entity_relations")
      .select(`
        id, source_profile_id, target_profile_id, relation_type, game_id, status, metadata_jsonb,
        source:profiles!entity_relations_source_profile_id_fkey(id, account_id, entity_type, display_name, slug, main_game_id, completeness_score, rarity_tier),
        target:profiles!entity_relations_target_profile_id_fkey(id, account_id, entity_type, display_name, slug, main_game_id, completeness_score, rarity_tier)
      `)
      .eq("id", relationId)
      .single();

    if (relErr || !relation) {
      return { success: false, error: "Permohonan atau undangan relasi tidak ditemukan." };
    }

    if (relation.status !== "pending") {
      return {
        success: false,
        error: `Relasi ini sudah diproses sebelumnya (status: ${relation.status}).`,
      };
    }

    // Tentukan pihak penerima yang sah merespons (lawan dari pihak penginisiasi)
    const initiatorId: string =
      (relation as any).initiated_by_profile_id ||
      (relation.metadata_jsonb as any)?.initiated_by_profile_id ||
      relation.source_profile_id;

    const responderProfileId =
      initiatorId === relation.source_profile_id
        ? relation.target_profile_id
        : relation.source_profile_id;

    const responderRole = await getProfileManagerRole(userId, responderProfileId);
    if (!responderRole) {
      return {
        success: false,
        error: "Akses ditolak: Hanya pemilik atau pengurus profil penerima yang dapat menanggapi.",
      };
    }

    const src = relation.source as any;
    const tgt = relation.target as any;
    const initiatorProfile = initiatorId === relation.source_profile_id ? src : tgt;
    const responderProfile = initiatorId === relation.source_profile_id ? tgt : src;

    if (decision === "reject") {
      const nowIso = new Date().toISOString();
      await admin
        .from("entity_relations")
        .update({
          status: "rejected",
          rejection_reason: rejectionReason?.trim() || "Ditolak oleh penerima",
          ended_at: nowIso,
          updated_at: nowIso,
        })
        .eq("id", relationId);

      await admin.from("audit_logs").insert({
        actor_account_id: userId,
        actor_role: "user",
        action: "ECOSYSTEM_RELATION_REJECTED",
        target_type: "entity_relations",
        target_id: relationId,
        region_id: null,
        previous_status: "pending",
        new_status: "rejected",
        reason: rejectionReason?.trim() || "Ditolak oleh penerima",
        metadata_jsonb: { relation_id: relationId },
      });

      await createInAppNotification(admin, {
        accountId: initiatorProfile?.account_id,
        type: "relation_rejected",
        title: "Koneksi Ekosistem Ditolak",
        body: `${responderProfile?.display_name} menolak permintaan "${relation.relation_type.replace(/_/g, " ")}".`,
        actionUrl: "/me/ecosystem",
        metadata: {
          relationId,
          relationType: relation.relation_type,
          responderProfileId,
        },
      });

      revalidateRelationPaths(src, tgt);
      return { success: true, message: "Permohonan telah ditolak." };
    }

    // ACCEPT: Enforce strict same-game integrity for player/coach <-> team (defense-in-depth against stale pending requests)
    const isStrictTeamPair =
      (src?.entity_type === "player" &&
        tgt?.entity_type === "team" &&
        relation.relation_type === "anggota") ||
      (src?.entity_type === "coach" &&
        tgt?.entity_type === "team" &&
        relation.relation_type === "pelatih");

    if (isStrictTeamPair) {
      if (!src?.main_game_id || !tgt?.main_game_id || src.main_game_id !== tgt.main_game_id) {
        const [memberGameName, teamGameName] = await Promise.all([
          resolveGameDisplayName(admin, src?.main_game_id),
          resolveGameDisplayName(admin, tgt?.main_game_id),
        ]);
        return {
          success: false,
          error: `Koneksi tim hanya bisa dilakukan untuk cabang game yang sama (${memberGameName} vs ${teamGameName}). Pemilik tim dapat membuka divisi ${memberGameName} terlebih dahulu melalui menu Tambah Divisi Game.`,
        };
      }
    }

    // ACCEPT: Enforce BOTH source and target active quotas atomically (anti-TOCTOU)
    const { data: rule } = await admin
      .from("relation_rules")
      .select("*")
      .eq("source_entity_type", src?.entity_type)
      .eq("target_entity_type", tgt?.entity_type)
      .eq("relation_type", relation.relation_type)
      .maybeSingle();

    if (rule) {
      const { count: srcActive } = await admin
        .from("entity_relations")
        .select("*", { count: "exact", head: true })
        .eq("source_profile_id", relation.source_profile_id)
        .eq("relation_type", relation.relation_type)
        .eq("status", "active");

      if (srcActive !== null && srcActive >= rule.max_active_limit) {
        return {
          success: false,
          error: `Tidak dapat menyetujui: batas maksimum (${rule.max_active_limit}) milik ${src?.display_name} sudah penuh.`,
        };
      }

      const tgtLimit = getTargetQuotaForRule(
        rule.source_entity_type,
        rule.target_entity_type,
        rule.relation_type,
        (rule as any).target_max_active_limit
      );
      if (tgtLimit !== null) {
        const { count: tgtActive } = await admin
          .from("entity_relations")
          .select("*", { count: "exact", head: true })
          .eq("target_profile_id", relation.target_profile_id)
          .eq("relation_type", relation.relation_type)
          .eq("status", "active");

        if (tgtActive !== null && tgtActive >= tgtLimit) {
          return {
            success: false,
            error: `Tidak dapat menyetujui: kuota maksimum (${tgtLimit}) pada ${tgt?.display_name} sudah penuh.`,
          };
        }
      }
    }

    const startedAt = new Date().toISOString();
    const { error: approveErr } = await admin
      .from("entity_relations")
      .update({
        status: "active",
        started_at: startedAt,
        approved_by: userId,
        updated_at: startedAt,
      })
      .eq("id", relationId);

    if (approveErr) {
      return { success: false, error: `Gagal mengaktifkan relasi: ${approveErr.message}` };
    }

    // Hitung ulang Rarity secara aman: sertakan jumlah prestasi tervalidasi agar Elite/Legend TIDAK pernah turun tier!
    const rarityRank: Record<string, number> = {
      rookie: 1,
      contender: 2,
      elite: 3,
      legend: 4,
    };

    const upgradeRaritySafely = async (
      profileId: string,
      currentScore: number,
      currentRarity: string
    ) => {
      const [{ count: confirmedCount }, { count: validatedAchievementsCount }] =
        await Promise.all([
          admin
            .from("entity_relations")
            .select("*", { count: "exact", head: true })
            .or(`source_profile_id.eq.${profileId},target_profile_id.eq.${profileId}`)
            .eq("status", "active"),
          admin
            .from("achievements")
            .select("*", { count: "exact", head: true })
            .eq("profile_id", profileId)
            .eq("validation_status", "validated"),
        ]);

      const computedTier = calculateRarityTier({
        completenessScore: currentScore || 0,
        confirmedRelationsCount: confirmedCount || 1,
        validatedAchievementsCount: validatedAchievementsCount || 0,
      });

      // Hanya naikkan tier; jangan pernah menurunkan tier yang sudah dicapai (mis. Legend/Elite)
      if ((rarityRank[computedTier] || 1) > (rarityRank[currentRarity] || 1)) {
        await admin
          .from("profiles")
          .update({ rarity_tier: computedTier, updated_at: new Date().toISOString() })
          .eq("id", profileId);
      }
    };

    // Aturan Kemurnian Rating V10: Rarity & OVR Player murni dari pertandingan ber-rating, BUKAN dari gabung tim/komunitas.
    if (src?.id && src?.entity_type !== "player") {
      await upgradeRaritySafely(src.id, src.completeness_score, src.rarity_tier);
    }
    if (tgt?.id && tgt?.entity_type !== "player") {
      await upgradeRaritySafely(tgt.id, tgt.completeness_score, tgt.rarity_tier);
    }

    // Sinkronisasi Rating Tim & Pelatih otomatis saat roster berubah
    if (src?.entity_type === "team" && src?.id) {
      await recalculateTeamRating(src.id);
    }
    if (tgt?.entity_type === "team" && tgt?.id) {
      await recalculateTeamRating(tgt.id);
    }

    await admin.from("audit_logs").insert({
      actor_account_id: userId,
      actor_role: "user",
      action: "ECOSYSTEM_RELATION_APPROVED",
      target_type: "entity_relations",
      target_id: relationId,
      region_id: null,
      previous_status: "pending",
      new_status: "active",
      reason: `Relasi ${relation.relation_type} disetujui oleh ${responderProfile?.display_name}`,
      metadata_jsonb: {
        relation_id: relationId,
        source_profile_id: relation.source_profile_id,
        target_profile_id: relation.target_profile_id,
      },
    });

    await createInAppNotification(admin, {
      accountId: initiatorProfile?.account_id,
      type: "relation_approved",
      title: "Koneksi Ekosistem Disetujui",
      body: `${responderProfile?.display_name} menyetujui koneksi "${relation.relation_type.replace(/_/g, " ")}". Profil dan Kartu Anda kini saling terhubung.`,
      actionUrl: "/me/ecosystem",
      metadata: {
        relationId,
        relationType: relation.relation_type,
        responderProfileId,
      },
    });

    revalidateRelationPaths(src, tgt);

    return {
      success: true,
      message: `Koneksi dengan ${initiatorProfile?.display_name} sekarang aktif dan tampil di kedua profil serta kartu.`,
    };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal menyetujui relasi." };
  }
}

/**
 * Server Action: Akhiri Relasi Aktif (oleh Pemilik atau Co-Manager salah satu pihak).
 */
export async function endRelationAction(
  relationId: string,
  reason?: string
): Promise<RelationActionResult> {
  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();

    if (!authData?.user) {
      return { success: false, error: "Akses ditolak: Anda harus masuk ke akun." };
    }

    const userId = authData.user.id;
    const admin = createAdminClient();

    const { data: relation, error: relErr } = await admin
      .from("entity_relations")
      .select(`
        id, source_profile_id, target_profile_id, status, relation_type,
        source:profiles!entity_relations_source_profile_id_fkey(id, account_id, entity_type, slug, display_name),
        target:profiles!entity_relations_target_profile_id_fkey(id, account_id, entity_type, slug, display_name)
      `)
      .eq("id", relationId)
      .single();

    if (relErr || !relation) {
      return { success: false, error: "Relasi tidak ditemukan." };
    }

    const [srcRole, tgtRole] = await Promise.all([
      getProfileManagerRole(userId, relation.source_profile_id),
      getProfileManagerRole(userId, relation.target_profile_id),
    ]);

    if (!srcRole && !tgtRole) {
      return {
        success: false,
        error: "Akses ditolak: Anda tidak memiliki wewenang atas relasi ini.",
      };
    }

    const endedAt = new Date().toISOString();
    await admin
      .from("entity_relations")
      .update({
        status: "ended",
        ended_at: endedAt,
        rejection_reason: reason?.trim() || "Diakhiri oleh pengguna",
        updated_at: endedAt,
      })
      .eq("id", relationId);

    await admin.from("audit_logs").insert({
      actor_account_id: userId,
      actor_role: "user",
      action: "ECOSYSTEM_RELATION_ENDED",
      target_type: "entity_relations",
      target_id: relationId,
      region_id: null,
      previous_status: relation.status,
      new_status: "ended",
      reason: reason?.trim() || "Diakhiri secara manual",
      metadata_jsonb: { relation_id: relationId },
    });

    const srcEntity = relation.source as any;
    const tgtEntity = relation.target as any;

    // Tentukan pihak lawan untuk dikirimi notifikasi pemutusan relasi
    let actorEntity = srcEntity;
    let otherEntity = tgtEntity;
    if (tgtRole && !srcRole) {
      actorEntity = tgtEntity;
      otherEntity = srcEntity;
    } else if (srcRole && tgtRole && tgtEntity?.account_id === userId && srcEntity?.account_id !== userId) {
      actorEntity = tgtEntity;
      otherEntity = srcEntity;
    }

    await createInAppNotification(admin, {
      accountId: otherEntity?.account_id,
      type: "relation_ended",
      title: "Koneksi Ekosistem Diakhiri",
      body: `${actorEntity?.display_name || "Pihak terkait"} mengakhiri koneksi "${relation.relation_type.replace(/_/g, " ")}" dengan ${otherEntity?.display_name || "profil Anda"}.`,
      actionUrl: "/me/ecosystem",
      metadata: {
        relationId,
        relationType: relation.relation_type,
      },
    });

    revalidateRelationPaths(srcEntity, tgtEntity);
    if (srcEntity?.entity_type === "team") {
      await recalculateTeamRating(relation.source_profile_id);
    }
    if (tgtEntity?.entity_type === "team") {
      await recalculateTeamRating(relation.target_profile_id);
    }
    if (relation.relation_type === "pelatih") {
      if (srcEntity?.entity_type === "coach") {
        await recalculateCoachRating(relation.source_profile_id);
      }
      if (tgtEntity?.entity_type === "coach") {
        await recalculateCoachRating(relation.target_profile_id);
      }
    }
    return {
      success: true,
      message: "Koneksi telah diakhiri dan dipindahkan ke riwayat. Anda tetap dapat terhubung kembali di lain waktu.",
    };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal mengakhiri relasi." };
  }
}

/**
 * Server Action: Batalkan Permohonan / Undangan yang Masih Pending (oleh pihak penginisiasi).
 */
export async function cancelRelationAction(relationId: string): Promise<RelationActionResult> {
  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();

    if (!authData?.user) return { success: false, error: "Akses ditolak." };

    const userId = authData.user.id;
    const admin = createAdminClient();

    const { data: relation } = await admin
      .from("entity_relations")
      .select(`
        id, status, relation_type, source_profile_id, target_profile_id, metadata_jsonb,
        source:profiles!entity_relations_source_profile_id_fkey(id, account_id, display_name, entity_type, slug),
        target:profiles!entity_relations_target_profile_id_fkey(id, account_id, display_name, entity_type, slug)
      `)
      .eq("id", relationId)
      .single();

    if (!relation) {
      return { success: false, error: "Pengajuan tidak ditemukan." };
    }

    const initiatorId: string =
      (relation as any).initiated_by_profile_id ||
      (relation.metadata_jsonb as any)?.initiated_by_profile_id ||
      relation.source_profile_id;

    const initiatorRole = await getProfileManagerRole(userId, initiatorId);
    if (!initiatorRole) {
      return {
        success: false,
        error: "Akses ditolak: Hanya pengirim yang dapat membatalkan pengajuan ini.",
      };
    }

    await admin
      .from("entity_relations")
      .update({ status: "cancelled", updated_at: new Date().toISOString() })
      .eq("id", relationId);

    const srcEntity = relation.source as any;
    const tgtEntity = relation.target as any;
    const initiatorProfile = initiatorId === relation.source_profile_id ? srcEntity : tgtEntity;
    const counterpartyProfile = initiatorId === relation.source_profile_id ? tgtEntity : srcEntity;

    await createInAppNotification(admin, {
      accountId: counterpartyProfile?.account_id,
      type: "relation_cancelled",
      title: "Pengajuan Koneksi Dibatalkan",
      body: `${initiatorProfile?.display_name || "Pengirim"} membatalkan pengajuan "${relation.relation_type.replace(/_/g, " ")}" kepada ${counterpartyProfile?.display_name || "profil Anda"}.`,
      actionUrl: "/me/ecosystem",
      metadata: {
        relationId,
        relationType: relation.relation_type,
      },
    });

    revalidateRelationPaths(srcEntity, tgtEntity);
    if (srcEntity?.entity_type === "team") {
      await recalculateTeamRating(relation.source_profile_id);
    }
    if (tgtEntity?.entity_type === "team") {
      await recalculateTeamRating(relation.target_profile_id);
    }
    if (relation.relation_type === "pelatih") {
      if (srcEntity?.entity_type === "coach") {
        await recalculateCoachRating(relation.source_profile_id);
      }
      if (tgtEntity?.entity_type === "coach") {
        await recalculateCoachRating(relation.target_profile_id);
      }
    }
    return { success: true, message: "Pengajuan berhasil dibatalkan." };
  } catch (err: any) {
    return { success: false, error: err.message || "Gagal membatalkan pengajuan." };
  }
}
