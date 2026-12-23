"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePlatformAdmin } from "@/lib/auth/admin-guard";
import { isValidUuid } from "@/lib/security/hardening";
import { sendAdminInAppNotification } from "@/lib/in-app-notify";
import {
  ESBR_CONSTANTS,
  getSpecialCardMeta,
  isValidSpecialCardType,
  sanitizeSpecialCardLabel,
  triggerTagRevalidation,
  type SpecialCardType,
} from "@esport-sumbar/domain";

const ALL_CARD_ENTITIES = [
  "player",
  "team",
  "coach",
  "organizer",
  "community",
  "venue",
  "campus",
  "school",
] as const;

const ENTITY_LABEL_MAP: Record<string, string> = {
  player: "Atlet",
  team: "Tim",
  coach: "Pelatih",
  organizer: "Event Organizer",
  community: "Komunitas",
  venue: "Venue",
  campus: "Kampus",
  school: "Sekolah",
};

export interface SpecialCardCandidateItem {
  id: string;
  accountId: string;
  entityType: string;
  esportId: string;
  slug: string;
  displayName: string;
  ign: string | null;
  roleName: string | null;
  avatarUrl: string | null;
  regionName: string;
  regionCode: string;
  gameName: string;
  gameShort: string;
  verificationStatus: string;
  rarityTier: string;
  ovr: number;
  matchesPlayed: number;
  specialCardType: SpecialCardType | null;
  specialCardLabel: string | null;
  specialCardGrantedAt: string | null;
}

function createEmptyEntityCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const entity of ALL_CARD_ENTITIES) {
    counts[entity] = 0;
  }
  return counts;
}

function sanitizePostgrestSearch(raw: string): string {
  return raw
    .replace(/[%,()*'"\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

export async function listSpecialCardCandidatesAction(params?: {
  search?: string;
  entityType?: string;
}): Promise<{
  success: boolean;
  items: SpecialCardCandidateItem[];
  countsByEntity: Record<string, number>;
  totalCount: number;
  grantedCount: number;
  migrationRequired: boolean;
  error?: string;
}> {
  const guard = await requirePlatformAdmin();
  if (!guard.ok) {
    return {
      success: false,
      items: [],
      countsByEntity: createEmptyEntityCounts(),
      totalCount: 0,
      grantedCount: 0,
      migrationRequired: false,
      error: guard.error,
    };
  }

  try {
    const admin = createAdminClient() as any;
    let migrationRequired = false;

    const rawEntity = (params?.entityType || "all").trim().toLowerCase();
    const isSpecificEntity = (ALL_CARD_ENTITIES as readonly string[]).includes(rawEntity);
    const isGrantedFilter = rawEntity === "granted";
    const safeSearch = sanitizePostgrestSearch(params?.search || "");

    // 1. Exact counts across ALL 8 card-holding entity types (no 300-row blind spot)
    let countRes = await admin
      .from("profiles")
      .select("entity_type, special_card_type")
      .eq("is_demo", false)
      .in("entity_type", [...ALL_CARD_ENTITIES]);

    if (
      countRes.error &&
      (countRes.error.code === "42703" ||
        String(countRes.error.message || "").toLowerCase().includes("special_card_type"))
    ) {
      migrationRequired = true;
      countRes = await admin
        .from("profiles")
        .select("entity_type")
        .eq("is_demo", false)
        .in("entity_type", [...ALL_CARD_ENTITIES]);
    }

    const countsByEntity = createEmptyEntityCounts();
    let totalCount = 0;
    let grantedCount = 0;

    for (const row of countRes.data || []) {
      const et = String(row.entity_type || "");
      if (et in countsByEntity) {
        countsByEntity[et] += 1;
        totalCount += 1;
      }
      if (!migrationRequired && isValidSpecialCardType(row.special_card_type)) {
        grantedCount += 1;
      }
    }

    // 2. Fetch candidate list with server-side search & entity filtering
    const buildQuery = (includeSpecialColumns: boolean) => {
      const columns = includeSpecialColumns
        ? "id, account_id, entity_type, esport_id, slug, display_name, ign, role_name, avatar_url, verification_status, rarity_tier, special_card_type, special_card_label, special_card_granted_at, regions(name, code), games(name, short_name)"
        : "id, account_id, entity_type, esport_id, slug, display_name, ign, role_name, avatar_url, verification_status, rarity_tier, regions(name, code), games(name, short_name)";

      let q = admin
        .from("profiles")
        .select(columns)
        .eq("is_demo", false)
        .in("entity_type", [...ALL_CARD_ENTITIES]);

      if (isSpecificEntity) {
        q = q.eq("entity_type", rawEntity);
      } else if (isGrantedFilter && includeSpecialColumns) {
        q = q.not("special_card_type", "is", null);
      }

      if (safeSearch) {
        q = q.or(
          `display_name.ilike.%${safeSearch}%,ign.ilike.%${safeSearch}%,esport_id.ilike.%${safeSearch}%`
        );
      }

      return q.order("created_at", { ascending: false }).limit(safeSearch ? 250 : 1000);
    };

    let profRes = await buildQuery(!migrationRequired);

    if (
      !migrationRequired &&
      profRes.error &&
      (profRes.error.code === "42703" ||
        String(profRes.error.message || "").toLowerCase().includes("special_card_type"))
    ) {
      migrationRequired = true;
      profRes = await buildQuery(false);
    }

    if (profRes.error) {
      return {
        success: false,
        items: [],
        countsByEntity,
        totalCount,
        grantedCount,
        migrationRequired,
        error: profRes.error.message,
      };
    }

    const rows: any[] = profRes.data || [];
    const ids = rows.map((r) => r.id).filter(Boolean);
    const ratingMap = new Map<string, { ovr: number; matchesPlayed: number }>();

    // Chunk profile_ratings lookup in batches of 200 to prevent URL length limits
    for (let i = 0; i < ids.length; i += 200) {
      const chunk = ids.slice(i, i + 200);
      const { data: ratings } = await admin
        .from("profile_ratings")
        .select("profile_id, ovr, matches_played")
        .in("profile_id", chunk);

      for (const rt of ratings || []) {
        ratingMap.set(rt.profile_id, {
          ovr: Number(rt.ovr) || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR,
          matchesPlayed: Number(rt.matches_played) || 0,
        });
      }
    }

    const items: SpecialCardCandidateItem[] = rows.map((r) => {
      const rt = ratingMap.get(r.id);
      const matchesPlayed = rt?.matchesPlayed || 0;
      const isZeroMatchPlayer = r.entity_type === "player" && matchesPlayed === 0;
      const pureOvr = isZeroMatchPlayer
        ? ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR
        : rt?.ovr || ESBR_CONSTANTS.PROVISIONAL_BASELINE_OVR;

      const specialType = isValidSpecialCardType(r.special_card_type)
        ? (r.special_card_type as SpecialCardType)
        : null;

      return {
        id: r.id,
        accountId: r.account_id,
        entityType: String(r.entity_type || "player"),
        esportId: r.esport_id || "ESB-SB-00000",
        slug: r.slug || "",
        displayName: r.display_name || "Profil",
        ign: r.ign || null,
        roleName: r.role_name || null,
        avatarUrl: r.avatar_url || null,
        regionName: r.regions?.name || "Sumatera Barat",
        regionCode: r.regions?.code || "SB",
        gameName: r.games?.name || "Multi-Game",
        gameShort: r.games?.short_name || "ESP",
        verificationStatus: r.verification_status || "unverified",
        rarityTier: isZeroMatchPlayer ? "rookie" : r.rarity_tier || "rookie",
        ovr: pureOvr,
        matchesPlayed,
        specialCardType: specialType,
        specialCardLabel: r.special_card_label || null,
        specialCardGrantedAt: r.special_card_granted_at || null,
      };
    });

    return {
      success: true,
      items,
      countsByEntity,
      totalCount,
      grantedCount,
      migrationRequired,
    };
  } catch (err: any) {
    return {
      success: false,
      items: [],
      countsByEntity: createEmptyEntityCounts(),
      totalCount: 0,
      grantedCount: 0,
      migrationRequired: false,
      error: err?.message || "Gagal memuat daftar pemilik kartu untuk border khusus.",
    };
  }
}

export async function assignSpecialCardAction(input: {
  profileId: string;
  specialCardType: SpecialCardType | null;
  specialCardLabel?: string | null;
}): Promise<{ success: boolean; error?: string; message?: string }> {
  const guard = await requirePlatformAdmin({ fresh: true });
  if (!guard.ok) {
    return { success: false, error: guard.error };
  }

  if (!isValidUuid(input.profileId)) {
    return { success: false, error: "ID profil target tidak valid." };
  }

  if (input.specialCardType !== null && !isValidSpecialCardType(input.specialCardType)) {
    return {
      success: false,
      error: "Jenis kartu khusus tidak dikenali. Pilih salah satu dari 5 kasta resmi.",
    };
  }

  try {
    const admin = createAdminClient() as any;
    const nowIso = new Date().toISOString();

    const { data: targetProfile, error: fetchErr } = await admin
      .from("profiles")
      .select("id, account_id, display_name, ign, slug, entity_type")
      .eq("id", input.profileId)
      .maybeSingle();

    if (fetchErr || !targetProfile) {
      return { success: false, error: "Profil target tidak ditemukan di database." };
    }

    const cleanLabel =
      input.specialCardType !== null
        ? sanitizeSpecialCardLabel(input.specialCardLabel)
        : null;

    const updatePayload =
      input.specialCardType !== null
        ? {
            special_card_type: input.specialCardType,
            special_card_label: cleanLabel,
            special_card_granted_by: guard.adminId,
            special_card_granted_at: nowIso,
            updated_at: nowIso,
          }
        : {
            special_card_type: null,
            special_card_label: null,
            special_card_granted_by: null,
            special_card_granted_at: null,
            updated_at: nowIso,
          };

    const { error: updateErr } = await admin
      .from("profiles")
      .update(updatePayload)
      .eq("id", input.profileId);

    if (updateErr) {
      if (
        updateErr.code === "42703" ||
        String(updateErr.message || "").toLowerCase().includes("special_card_type")
      ) {
        return {
          success: false,
          error:
            "Kolom kartu khusus belum tersedia di database. Jalankan migrasi SQL V10 (20261223000003_v10_special_hologram_cards_and_rating_purity.sql) di Supabase SQL Editor terlebih dahulu.",
        };
      }
      return { success: false, error: updateErr.message };
    }

    const cardMeta = input.specialCardType ? getSpecialCardMeta(input.specialCardType) : null;
    const targetName = targetProfile.ign || targetProfile.display_name || "Pengguna";
    const entityLabel = ENTITY_LABEL_MAP[targetProfile.entity_type] || "Ekosistem";

    // Audit log
    await admin.from("audit_logs").insert({
      actor_account_id: guard.adminId,
      actor_role: "platform_admin",
      action: input.specialCardType ? "SPECIAL_CARD_GRANTED" : "SPECIAL_CARD_REVOKED",
      target_type: "profiles",
      target_id: input.profileId,
      new_status: input.specialCardType || "standard",
      reason: cardMeta
        ? `Admin memberikan Kartu Khusus ${cardMeta.name} (${cardMeta.kastaLabel}) kepada ${entityLabel} ${targetName}`
        : `Admin mencabut Kartu Khusus dari ${entityLabel} ${targetName} (kembali ke kartu standar)`,
      metadata_jsonb: {
        entityType: targetProfile.entity_type,
        specialCardType: input.specialCardType,
        specialCardLabel: cleanLabel,
        kastaRank: cardMeta?.kastaRank ?? null,
      },
    });

    // Live in-app notification to the recipient account across ALL 8 entities
    if (targetProfile.account_id) {
      const notifTitle = cardMeta
        ? `Selamat! Kartu Khusus ${cardMeta.name} Dianugerahkan`
        : "Status Border Kartu Khusus Diperbarui";
      const notifBody = cardMeta
        ? `Admin ESPORT SUMBAR telah menganugerahkan border hologram eksklusif ${cardMeta.name} (${cardMeta.kastaLabel})${
            cleanLabel ? ` dengan label "${cleanLabel}"` : ""
          } untuk kartu ${entityLabel} ${targetName}. Buka Kartu Digital Anda sekarang untuk melihat tampilan hologram barunya.`
        : `Kartu ${entityLabel} ${targetName} telah dikembalikan ke edisi standar Marawa Monolith oleh Admin ESPORT SUMBAR.`;

      await sendAdminInAppNotification(admin, {
        accountId: targetProfile.account_id,
        type: cardMeta ? "special_card_granted" : "special_card_revoked",
        title: notifTitle,
        body: notifBody,
        actionUrl: `/me/card?profile=${targetProfile.id}`,
        metadata: {
          profileId: targetProfile.id,
          entityType: targetProfile.entity_type,
          specialCardType: input.specialCardType,
          specialCardLabel: cleanLabel,
          kastaRank: cardMeta?.kastaRank ?? null,
        },
      });
    }

    try {
      await triggerTagRevalidation({ tags: ["profiles", "cards", "leaderboard"] });
    } catch {
      // Best-effort cross-app revalidation
    }

    revalidatePath("/cards");
    revalidatePath("/users");

    return {
      success: true,
      message: cardMeta
        ? `Kartu Khusus ${cardMeta.name} (${cardMeta.kastaLabel}) berhasil diberikan kepada ${entityLabel} ${targetName}!`
        : `Kartu Khusus pada ${entityLabel} ${targetName} berhasil dicabut ke kartu standar.`,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Gagal memperbarui kartu khusus pengguna.",
    };
  }
}
