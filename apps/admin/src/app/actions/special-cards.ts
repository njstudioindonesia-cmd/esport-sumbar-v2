"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePlatformAdmin } from "@/lib/auth/admin-guard";
import { isValidUuid } from "@/lib/security/hardening";
import {
  ESBR_CONSTANTS,
  getSpecialCardMeta,
  isValidSpecialCardType,
  sanitizeSpecialCardLabel,
  triggerTagRevalidation,
  type SpecialCardType,
} from "@esport-sumbar/domain";

export interface SpecialCardCandidateItem {
  id: string;
  accountId: string;
  entityType: "player" | "coach" | "team";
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

export async function listSpecialCardCandidatesAction(): Promise<{
  success: boolean;
  items: SpecialCardCandidateItem[];
  migrationRequired: boolean;
  error?: string;
}> {
  const guard = await requirePlatformAdmin();
  if (!guard.ok) {
    return { success: false, items: [], migrationRequired: false, error: guard.error };
  }

  try {
    const admin = createAdminClient() as any;
    let migrationRequired = false;

    let profRes = await admin
      .from("profiles")
      .select(
        "id, account_id, entity_type, esport_id, slug, display_name, ign, role_name, avatar_url, verification_status, rarity_tier, special_card_type, special_card_label, special_card_granted_at, regions(name, code), games(name, short_name)"
      )
      .in("entity_type", ["player", "coach", "team"])
      .eq("is_demo", false)
      .order("created_at", { ascending: false })
      .limit(200);

    if (
      profRes.error &&
      (profRes.error.code === "42703" ||
        String(profRes.error.message || "").toLowerCase().includes("special_card_type"))
    ) {
      migrationRequired = true;
      profRes = await admin
        .from("profiles")
        .select(
          "id, account_id, entity_type, esport_id, slug, display_name, ign, role_name, avatar_url, verification_status, rarity_tier, regions(name, code), games(name, short_name)"
        )
        .in("entity_type", ["player", "coach", "team"])
        .eq("is_demo", false)
        .order("created_at", { ascending: false })
        .limit(200);
    }

    if (profRes.error) {
      return {
        success: false,
        items: [],
        migrationRequired,
        error: profRes.error.message,
      };
    }

    const rows: any[] = profRes.data || [];
    const ids = rows.map((r) => r.id).filter(Boolean);
    const ratingMap = new Map<string, { ovr: number; matchesPlayed: number }>();

    if (ids.length > 0) {
      const { data: ratings } = await admin
        .from("profile_ratings")
        .select("profile_id, ovr, matches_played")
        .in("profile_id", ids);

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
        entityType: r.entity_type as "player" | "coach" | "team",
        esportId: r.esport_id || "ESB-SB-00000",
        slug: r.slug || "",
        displayName: r.display_name || "Profil",
        ign: r.ign || null,
        roleName: r.role_name || null,
        avatarUrl: r.avatar_url || null,
        regionName: r.regions?.name || "Sumatera Barat",
        regionCode: r.regions?.code || "SB",
        gameName: r.games?.name || "Esport",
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

    return { success: true, items, migrationRequired };
  } catch (err: any) {
    return {
      success: false,
      items: [],
      migrationRequired: false,
      error: err?.message || "Gagal memuat daftar pengguna untuk kartu khusus.",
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

    // Audit log
    await admin.from("audit_logs").insert({
      actor_account_id: guard.adminId,
      actor_role: "platform_admin",
      action: input.specialCardType ? "SPECIAL_CARD_GRANTED" : "SPECIAL_CARD_REVOKED",
      target_type: "profiles",
      target_id: input.profileId,
      new_status: input.specialCardType || "standard",
      reason: cardMeta
        ? `Admin memberikan Kartu Khusus ${cardMeta.name} (${cardMeta.kastaLabel}) kepada ${targetName}`
        : `Admin mencabut Kartu Khusus dari ${targetName} (kembali ke kartu standar)`,
      metadata_jsonb: {
        specialCardType: input.specialCardType,
        specialCardLabel: cleanLabel,
        kastaRank: cardMeta?.kastaRank ?? null,
      },
    });

    // In-app notification to the recipient account
    if (targetProfile.account_id) {
      try {
        const notifTitle = cardMeta
          ? `Selamat! Anda Dianugerahi Kartu Khusus ${cardMeta.name}`
          : "Status Kartu Khusus Diperbarui";
        const notifBody = cardMeta
          ? `Admin ESPORT SUMBAR telah menganugerahkan kartu hologram eksklusif ${cardMeta.name} (${cardMeta.kastaLabel})${
              cleanLabel ? ` dengan label "${cleanLabel}"` : ""
            } untuk profil ${targetName}. Buka Kartu Digital Anda untuk melihat tampilan hologram barunya.`
          : `Kartu profil ${targetName} telah dikembalikan ke edisi standar Marawa Monolith oleh Admin ESPORT SUMBAR.`;

        await admin.from("notifications_queue").insert({
          id: crypto.randomUUID(),
          account_id: targetProfile.account_id,
          type: cardMeta ? "special_card_granted" : "special_card_revoked",
          payload_jsonb: {
            channel: "in_app",
            title: notifTitle,
            body: notifBody,
            actionUrl: `/me/card?profile=${targetProfile.id}`,
            is_read: false,
            metadata: {
              profileId: targetProfile.id,
              specialCardType: input.specialCardType,
              specialCardLabel: cleanLabel,
            },
          },
          status: "sent",
          sent_at: nowIso,
          created_at: nowIso,
        });
      } catch (notifErr) {
        console.warn("Special card notification notice:", notifErr);
      }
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
        ? `Kartu Khusus ${cardMeta.name} (${cardMeta.kastaLabel}) berhasil diberikan kepada ${targetName}!`
        : `Kartu Khusus pada ${targetName} berhasil dicabut ke kartu standar.`,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Gagal memperbarui kartu khusus pengguna.",
    };
  }
}
