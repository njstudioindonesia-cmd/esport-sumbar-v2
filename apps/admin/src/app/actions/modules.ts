"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePlatformAdmin } from "@/lib/auth/admin-guard";
import { REGIONS } from "@esport-sumbar/contracts";
import { recordAuditLog, triggerTagRevalidation } from "@esport-sumbar/domain";
import {
  detectSafeImageMime,
  isValidUuid,
  sanitizeSafeUrl,
} from "@/lib/security/hardening";
import { sendAdminInAppNotification } from "@/lib/in-app-notify";

const VALID_GAME_GENRES = [
  "moba",
  "battle_royale",
  "fps",
  "sports",
  "fighting",
  "racing",
  "strategy",
  "other",
] as const;
type ValidGameGenre = (typeof VALID_GAME_GENRES)[number];

const VALID_GAME_PLATFORMS = [
  "mobile",
  "pc",
  "console",
  "cross_platform",
] as const;
type ValidGamePlatform = (typeof VALID_GAME_PLATFORMS)[number];

const VALID_ACHIEVEMENT_LEVELS = [
  "kota",
  "provinsi",
  "nasional",
  "internasional",
  "lainnya",
] as const;
export type ValidAchievementLevel = (typeof VALID_ACHIEVEMENT_LEVELS)[number];

function normalizeGameGenre(raw: string | null | undefined): ValidGameGenre {
  const cleaned = (raw || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if ((VALID_GAME_GENRES as readonly string[]).includes(cleaned)) {
    return cleaned as ValidGameGenre;
  }
  if (cleaned.includes("moba")) return "moba";
  if (cleaned.includes("battle") || cleaned.includes("royale") || cleaned === "br") {
    return "battle_royale";
  }
  if (cleaned.includes("fps") || cleaned.includes("shooter") || cleaned.includes("tactical")) {
    return "fps";
  }
  if (cleaned.includes("sport") || cleaned.includes("football") || cleaned.includes("soccer")) {
    return "sports";
  }
  if (cleaned.includes("fight")) return "fighting";
  if (cleaned.includes("rac")) return "racing";
  if (cleaned.includes("strat") || cleaned.includes("chess") || cleaned.includes("card")) {
    return "strategy";
  }
  return "other";
}

function normalizeGamePlatform(raw: string | null | undefined): ValidGamePlatform {
  const cleaned = (raw || "").trim().toLowerCase().replace(/[\s/-]+/g, "_");
  if ((VALID_GAME_PLATFORMS as readonly string[]).includes(cleaned)) {
    return cleaned as ValidGamePlatform;
  }
  if (
    cleaned.includes("cross") ||
    (cleaned.includes("mobile") && cleaned.includes("pc"))
  ) {
    return "cross_platform";
  }
  if (cleaned.includes("console") || cleaned.includes("ps") || cleaned.includes("xbox")) {
    return "console";
  }
  if (cleaned === "pc" || cleaned.includes("desktop") || cleaned.includes("windows")) {
    return "pc";
  }
  return "mobile";
}

function normalizeAchievementLevel(raw: string | null | undefined): ValidAchievementLevel {
  const cleaned = (raw || "").trim().toLowerCase();
  if ((VALID_ACHIEVEMENT_LEVELS as readonly string[]).includes(cleaned)) {
    return cleaned as ValidAchievementLevel;
  }
  if (cleaned === "district" || cleaned === "city" || cleaned === "kabupaten") return "kota";
  if (cleaned === "province" || cleaned === "regional") return "provinsi";
  if (cleaned === "national") return "nasional";
  if (cleaned === "international" || cleaned === "global") return "internasional";
  return "lainnya";
}

// ============================================================================
// 1. RELATION RULES (public.relation_rules)
// ============================================================================
export async function getRelationRulesAdminAction() {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) return { success: false, rules: [], error: auth.error };

  const admin = createAdminClient();
  const { data, error } = await (admin as any)
    .from("relation_rules")
    .select("*")
    .order("source_entity_type", { ascending: true });

  if (error) return { success: false, rules: [], error: error.message };
  return { success: true, rules: data || [] };
}

export async function updateRelationRuleAdminAction(input: {
  id: string;
  is_active?: boolean;
  max_active_limit?: number;
  target_max_active_limit?: number | null;
  game_match_required?: boolean;
}) {
  const auth = await requirePlatformAdmin({ fresh: true });
  if (!auth.ok) return { success: false, error: auth.error };

  const admin = createAdminClient();
  const updates: Record<string, any> = {};
  if (typeof input.is_active === "boolean") updates.is_active = input.is_active;
  if (typeof input.max_active_limit === "number") updates.max_active_limit = input.max_active_limit;
  if (typeof input.game_match_required === "boolean") {
    updates.game_match_required = input.game_match_required;
  }
  if (input.target_max_active_limit !== undefined) {
    updates.target_max_active_limit = input.target_max_active_limit;
  }

  let { error } = await (admin as any)
    .from("relation_rules")
    .update(updates)
    .eq("id", input.id);

  if (error && updates.target_max_active_limit !== undefined) {
    delete updates.target_max_active_limit;
    const retry = await (admin as any).from("relation_rules").update(updates).eq("id", input.id);
    error = retry.error;
  }

  if (error) return { success: false, error: error.message };
  revalidatePath("/relation-rules");
  return { success: true };
}

// ============================================================================
// 2. GAMES CATALOG (public.games)
// ============================================================================
export async function getGamesAdminAction() {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) return { success: false, games: [], error: auth.error };

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("games")
    .select("id, slug, name, short_name, genre, platform, is_active, created_at")
    .order("name", { ascending: true });

  if (error) return { success: false, games: [], error: error.message };
  return { success: true, games: data || [] };
}

export async function createGameAdminAction(input: {
  name: string;
  shortName: string;
  genre: string;
  platform: string;
}) {
  const auth = await requirePlatformAdmin({ fresh: true });
  if (!auth.ok) return { success: false, error: auth.error };

  const cleanName = input.name.trim();
  const cleanShort = input.shortName.trim().toUpperCase();
  if (!cleanName || !cleanShort) {
    return { success: false, error: "Nama game dan singkatan wajib diisi." };
  }

  const slug = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!slug) {
    return { success: false, error: "Nama game harus mengandung huruf atau angka." };
  }

  const normalizedGenre = normalizeGameGenre(input.genre);
  const normalizedPlatform = normalizeGamePlatform(input.platform);
  const nowIso = new Date().toISOString();

  const admin = createAdminClient();

  // Look up existing row by slug first so we NEVER collide on PK/FK when updating
  const { data: existingBySlug } = await (admin as any)
    .from("games")
    .select("id, slug")
    .eq("slug", slug)
    .maybeSingle();

  let resolvedId = `game-${slug}`;

  if (existingBySlug?.id) {
    resolvedId = existingBySlug.id;
    const { error } = await (admin as any)
      .from("games")
      .update({
        name: cleanName,
        short_name: cleanShort,
        genre: normalizedGenre,
        platform: normalizedPlatform,
        is_active: true,
        updated_at: nowIso,
      })
      .eq("id", existingBySlug.id);

    if (error) return { success: false, error: error.message };
  } else {
    const { data: existingById } = await (admin as any)
      .from("games")
      .select("id")
      .eq("id", resolvedId)
      .maybeSingle();

    if (existingById?.id) {
      const { error } = await (admin as any)
        .from("games")
        .update({
          slug,
          name: cleanName,
          short_name: cleanShort,
          genre: normalizedGenre,
          platform: normalizedPlatform,
          is_active: true,
          updated_at: nowIso,
        })
        .eq("id", resolvedId);

      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await (admin as any).from("games").insert({
        id: resolvedId,
        slug,
        name: cleanName,
        short_name: cleanShort,
        genre: normalizedGenre,
        platform: normalizedPlatform,
        is_active: true,
        created_at: nowIso,
        updated_at: nowIso,
      });

      if (error) return { success: false, error: error.message };
    }
  }

  await recordAuditLog(admin as any, {
    actorId: auth.adminId,
    actorRole: "platform_admin",
    action: existingBySlug?.id ? "game_updated" : "game_created",
    entityType: "game",
    entityId: resolvedId,
    newStatus: "active",
    details: {
      slug,
      name: cleanName,
      shortName: cleanShort,
      genre: normalizedGenre,
      platform: normalizedPlatform,
    },
  });

  try {
    await triggerTagRevalidation({ tags: ["games", "profiles"] });
  } catch {
    // Best-effort cross-app cache invalidation
  }

  revalidatePath("/games");
  revalidatePath("/tournaments");
  return { success: true };
}

export async function toggleGameAdminAction(id: string, isActive: boolean) {
  const auth = await requirePlatformAdmin({ fresh: true });
  if (!auth.ok) return { success: false, error: auth.error };

  const admin = createAdminClient();
  const { error } = await (admin as any)
    .from("games")
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return { success: false, error: error.message };

  await recordAuditLog(admin as any, {
    actorId: auth.adminId,
    actorRole: "platform_admin",
    action: isActive ? "game_activated" : "game_deactivated",
    entityType: "game",
    entityId: id,
    newStatus: isActive ? "active" : "inactive",
    reason: isActive ? `Game ${id} diaktifkan kembali oleh admin.` : `Game ${id} dinonaktifkan oleh admin.`,
    details: { gameId: id, isActive },
  });

  try {
    await triggerTagRevalidation({ tags: ["games", "profiles"] });
  } catch {
    // Best-effort cross-app cache invalidation
  }

  revalidatePath("/games");
  revalidatePath("/tournaments");
  return { success: true };
}

// ============================================================================
// 3. REGIONS WITH LIVE PROFILE COUNTS (public.regions + public.profiles)
// ============================================================================
export async function getRegionsAdminAction() {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) return { success: false, regions: [], error: auth.error };

  const admin = createAdminClient();
  const [{ data: dbRegions }, { data: profiles }] = await Promise.all([
    admin.from("regions").select("id, code, name, type").order("name", { ascending: true }),
    admin.from("profiles").select("region_id, entity_type, verification_status"),
  ]);

  const countsByRegion = new Map<string, { total: number; verified: number; teams: number }>();
  (profiles || []).forEach((p: any) => {
    const cur = countsByRegion.get(p.region_id) || { total: 0, verified: 0, teams: 0 };
    cur.total += 1;
    if (p.verification_status === "verified") cur.verified += 1;
    if (p.entity_type === "team") cur.teams += 1;
    countsByRegion.set(p.region_id, cur);
  });

  const rows =
    dbRegions && dbRegions.length > 0
      ? dbRegions.map((r: any) => {
          const stats = countsByRegion.get(r.id) || { total: 0, verified: 0, teams: 0 };
          return {
            id: r.id,
            code: r.code,
            name: r.name,
            type: r.type,
            totalProfiles: stats.total,
            verifiedProfiles: stats.verified,
            totalTeams: stats.teams,
          };
        })
      : REGIONS.map((r) => ({
          id: r.id,
          code: r.code,
          name: r.name,
          type: r.type,
          totalProfiles: 0,
          verifiedProfiles: 0,
          totalTeams: 0,
        }));

  return { success: true, regions: rows };
}

// ============================================================================
// 4. ACHIEVEMENTS VALIDATION (public.achievements)
// ============================================================================
export async function getAchievementsAdminAction() {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) return { success: false, achievements: [], profiles: [], error: auth.error };

  const admin = createAdminClient();
  const [{ data: achData, error }, { data: profData }] = await Promise.all([
    (admin as any)
      .from("achievements")
      .select("*, profiles(id, display_name, esport_id, entity_type)")
      .order("created_at", { ascending: false })
      .limit(100),
    admin
      .from("profiles")
      .select("id, display_name, esport_id, entity_type")
      .order("display_name", { ascending: true })
      .limit(200),
  ]);

  if (error) return { success: false, achievements: [], profiles: profData || [], error: error.message };
  return { success: true, achievements: achData || [], profiles: profData || [] };
}

export async function createAchievementAdminAction(input: {
  profileId: string;
  title: string;
  eventName: string;
  placement: string;
  level: ValidAchievementLevel;
  eventDate: string;
}) {
  const auth = await requirePlatformAdmin({ fresh: true });
  if (!auth.ok) return { success: false, error: auth.error };

  if (!isValidUuid(input.profileId)) {
    return { success: false, error: "ID profil penerima tidak valid." };
  }

  const normalizedLevel = normalizeAchievementLevel(input.level);
  const cleanTitle = input.title.trim();
  const cleanEvent = (input.eventName || cleanTitle).trim();
  if (!cleanTitle) {
    return { success: false, error: "Judul prestasi wajib diisi." };
  }

  const admin = createAdminClient();
  const { error } = await (admin as any).from("achievements").insert({
    profile_id: input.profileId,
    title: cleanTitle,
    event_name: cleanEvent,
    placement: input.placement.trim() || "Juara 1",
    level: normalizedLevel,
    event_date: input.eventDate || new Date().toISOString().slice(0, 10),
    validation_status: "validated",
    validated_by: auth.adminId,
  });

  if (error) return { success: false, error: error.message };

  const { count } = await (admin as any)
    .from("achievements")
    .select("*", { count: "exact", head: true })
    .eq("profile_id", input.profileId)
    .eq("validation_status", "validated");

  const nextRarity =
    (count || 0) >= 3 || normalizedLevel === "nasional" || normalizedLevel === "internasional"
      ? "legend"
      : "elite";
  await admin.from("profiles").update({ rarity_tier: nextRarity } as any).eq("id", input.profileId);

  await recordAuditLog(admin as any, {
    actorId: auth.adminId,
    actorRole: "platform_admin",
    action: "achievement_created_and_validated",
    entityType: "achievement",
    entityId: input.profileId,
    details: { title: cleanTitle, level: normalizedLevel, nextRarity },
  });

  const { data: targetProf } = await admin
    .from("profiles")
    .select("id, account_id, display_name, ign")
    .eq("id", input.profileId)
    .maybeSingle();

  if (targetProf?.account_id) {
    const ownerName = targetProf.ign || targetProf.display_name || "Profil Anda";
    const placementLabel = input.placement.trim() || "Juara 1";
    await sendAdminInAppNotification(admin, {
      accountId: targetProf.account_id,
      type: "achievement_validated",
      title: "Prestasi Baru Divalidasi Admin!",
      body: `Prestasi "${cleanTitle}" (${placementLabel} pada ${cleanEvent}) telah dicatat dan divalidasi untuk profil ${ownerName}.`,
      actionUrl: `/me/card?profile=${input.profileId}`,
      metadata: {
        profileId: input.profileId,
        title: cleanTitle,
        eventName: cleanEvent,
        placement: placementLabel,
        level: normalizedLevel,
      },
    });
  }

  try {
    await triggerTagRevalidation({ tags: ["profiles", "cards"] });
  } catch {
    // Best-effort cross-app revalidation
  }

  revalidatePath("/achievements");
  return { success: true };
}

export async function validateAchievementAdminAction(
  id: string,
  profileId: string,
  decision: "validated" | "rejected"
) {
  const auth = await requirePlatformAdmin({ fresh: true });
  if (!auth.ok) return { success: false, error: auth.error };

  if (!isValidUuid(id)) {
    return { success: false, error: "ID prestasi tidak valid." };
  }

  const admin = createAdminClient();
  const { data: achRow } = await (admin as any)
    .from("achievements")
    .select("id, title, event_name, placement, level, profile_id")
    .eq("id", id)
    .maybeSingle();

  const { error } = await (admin as any)
    .from("achievements")
    .update({ validation_status: decision, validated_by: auth.adminId })
    .eq("id", id);

  if (error) return { success: false, error: error.message };

  const targetProfileId = profileId || achRow?.profile_id;
  if (decision === "validated" && targetProfileId && isValidUuid(targetProfileId)) {
    const { data: validatedList } = await (admin as any)
      .from("achievements")
      .select("level")
      .eq("profile_id", targetProfileId)
      .eq("validation_status", "validated");

    const list = Array.isArray(validatedList) ? validatedList : [];
    const hasHighLevel = list.some(
      (a: any) => a.level === "nasional" || a.level === "internasional"
    );
    const nextRarity = list.length >= 3 || hasHighLevel ? "legend" : "elite";
    await admin.from("profiles").update({ rarity_tier: nextRarity } as any).eq("id", targetProfileId);
  }

  if (targetProfileId && isValidUuid(targetProfileId)) {
    const { data: targetProf } = await admin
      .from("profiles")
      .select("id, account_id, display_name, ign")
      .eq("id", targetProfileId)
      .maybeSingle();

    if (targetProf?.account_id) {
      const ownerName = targetProf.ign || targetProf.display_name || "Profil Anda";
      const achTitle = achRow?.title || "Prestasi Turnamen";
      await sendAdminInAppNotification(admin, {
        accountId: targetProf.account_id,
        type: decision === "validated" ? "achievement_validated" : "achievement_rejected",
        title:
          decision === "validated"
            ? "Prestasi Anda Divalidasi Admin!"
            : "Pengajuan Prestasi Ditolak",
        body:
          decision === "validated"
            ? `Prestasi "${achTitle}" untuk profil ${ownerName} telah resmi divalidasi dan tampil pada kartu digital Anda.`
            : `Pengajuan prestasi "${achTitle}" untuk profil ${ownerName} belum dapat divalidasi oleh Admin.`,
        actionUrl: `/me/card?profile=${targetProfileId}`,
        metadata: {
          achievementId: id,
          profileId: targetProfileId,
          title: achTitle,
          decision,
        },
      });
    }
  }

  await recordAuditLog(admin as any, {
    actorId: auth.adminId,
    actorRole: "platform_admin",
    action: decision === "validated" ? "achievement_validated" : "achievement_rejected",
    entityType: "achievement",
    entityId: id,
    newStatus: decision,
    details: { profileId: targetProfileId || null, title: achRow?.title || null },
  });

  try {
    await triggerTagRevalidation({ tags: ["profiles", "cards"] });
  } catch {
    // Best-effort cross-app revalidation
  }

  revalidatePath("/achievements");
  return { success: true };
}

// ============================================================================
// 5. UGC REPORTS & MODERATION (public.reports + public.user_reports)
// ============================================================================
export interface AdminReportItem {
  id: string;
  source: "reports" | "user_reports";
  targetType: string;
  targetProfileId: string | null;
  targetDisplayName: string | null;
  targetEsportId: string | null;
  targetVerificationStatus: string | null;
  category: string;
  reason: string;
  status: string;
  normalizedStatus: "pending" | "under_review" | "resolved" | "dismissed";
  resolutionNotes: string | null;
  createdAt: string;
}

function normalizeReportStatus(
  raw: string | null | undefined
): "pending" | "under_review" | "resolved" | "dismissed" {
  const s = (raw || "").toLowerCase();
  if (s === "resolved" || s === "action_taken") return "resolved";
  if (s === "dismissed") return "dismissed";
  if (s === "under_review" || s === "reviewed" || s === "forwarded_to_esi") return "under_review";
  return "pending";
}

export async function getReportsAdminAction(): Promise<{
  success: boolean;
  reports: AdminReportItem[];
  error?: string;
}> {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) return { success: false, reports: [], error: auth.error };

  const admin = createAdminClient();
  const [reportsRes, userReportsRes] = await Promise.all([
    (admin as any)
      .from("reports")
      .select(
        "id, reporter_account_id, target_profile_id, category, reason, status, resolution_notes, created_at, profiles:target_profile_id(id, display_name, esport_id, entity_type, verification_status)"
      )
      .order("created_at", { ascending: false })
      .limit(100)
      .then((res: any) => res, () => ({ data: [], error: null })),
    (admin as any)
      .from("user_reports")
      .select("id, reporter_id, target_type, target_id, category, reason, status, admin_notes, created_at")
      .order("created_at", { ascending: false })
      .limit(100)
      .then((res: any) => res, () => ({ data: [], error: null })),
  ]);

  if (reportsRes.error && userReportsRes.error) {
    return {
      success: false,
      reports: [],
      error: reportsRes.error.message || userReportsRes.error.message,
    };
  }

  const userReportRows: any[] = Array.isArray(userReportsRes.data) ? userReportsRes.data : [];
  const profileTargetIds = Array.from(
    new Set(
      userReportRows
        .filter((r) => (r.target_type === "profile" || r.target_type === "card") && isValidUuid(r.target_id))
        .map((r) => r.target_id as string)
    )
  );

  const profileMap = new Map<string, any>();
  if (profileTargetIds.length > 0) {
    const { data: targetProfiles } = await admin
      .from("profiles")
      .select("id, display_name, esport_id, entity_type, verification_status")
      .in("id", profileTargetIds);
    (targetProfiles || []).forEach((p: any) => profileMap.set(p.id, p));
  }

  const normalized: AdminReportItem[] = [];

  (reportsRes.data || []).forEach((r: any) => {
    const prof = r.profiles || null;
    normalized.push({
      id: r.id,
      source: "reports",
      targetType: prof?.entity_type || "profile",
      targetProfileId: r.target_profile_id || null,
      targetDisplayName: prof?.display_name || null,
      targetEsportId: prof?.esport_id || null,
      targetVerificationStatus: prof?.verification_status || null,
      category: r.category || "umum",
      reason: r.reason || "-",
      status: r.status || "pending",
      normalizedStatus: normalizeReportStatus(r.status),
      resolutionNotes: r.resolution_notes || null,
      createdAt: r.created_at || new Date().toISOString(),
    });
  });

  userReportRows.forEach((r: any) => {
    const isProfileTarget = r.target_type === "profile" || r.target_type === "card";
    const prof = isProfileTarget ? profileMap.get(r.target_id) : null;
    normalized.push({
      id: r.id,
      source: "user_reports",
      targetType: r.target_type || "profile",
      targetProfileId: isProfileTarget && isValidUuid(r.target_id) ? r.target_id : null,
      targetDisplayName: prof?.display_name || null,
      targetEsportId: prof?.esport_id || null,
      targetVerificationStatus: prof?.verification_status || null,
      category: r.category || "other",
      reason: r.reason || "-",
      status: r.status || "PENDING",
      normalizedStatus: normalizeReportStatus(r.status),
      resolutionNotes: r.admin_notes || null,
      createdAt: r.created_at || new Date().toISOString(),
    });
  });

  normalized.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return { success: true, reports: normalized };
}

export async function resolveReportAdminAction(input: {
  id: string;
  source?: "reports" | "user_reports";
  status: "under_review" | "resolved" | "dismissed";
  suspendProfileId?: string | null;
  notes?: string;
}) {
  const auth = await requirePlatformAdmin({ fresh: true });
  if (!auth.ok) return { success: false, error: auth.error };

  if (!isValidUuid(input.id)) {
    return { success: false, error: "ID laporan tidak valid." };
  }

  const admin = createAdminClient();
  const now = new Date().toISOString();
  const source = input.source || "reports";
  const cleanNotes = input.notes?.trim() || "";

  let reporterAccountId: string | null = null;
  let reportCategory = "moderasi";

  if (source === "user_reports") {
    const { data: existingReport } = await (admin as any)
      .from("user_reports")
      .select("reporter_id, category")
      .eq("id", input.id)
      .maybeSingle();
    reporterAccountId = existingReport?.reporter_id || null;
    reportCategory = existingReport?.category || "moderasi";

    const dbStatus =
      input.status === "resolved"
        ? "ACTION_TAKEN"
        : input.status === "dismissed"
        ? "DISMISSED"
        : "REVIEWED";

    const { error } = await (admin as any)
      .from("user_reports")
      .update({
        status: dbStatus,
        resolved_at: input.status === "under_review" ? null : now,
        admin_notes:
          cleanNotes ||
          (input.suspendProfileId
            ? `Profil ${input.suspendProfileId} ditangguhkan oleh admin.`
            : `Diproses oleh admin (${dbStatus}).`),
      })
      .eq("id", input.id);

    if (error) return { success: false, error: error.message };
  } else {
    const { data: existingReport } = await (admin as any)
      .from("reports")
      .select("reporter_account_id, category")
      .eq("id", input.id)
      .maybeSingle();
    reporterAccountId = existingReport?.reporter_account_id || null;
    reportCategory = existingReport?.category || "moderasi";

    const { error } = await (admin as any)
      .from("reports")
      .update({
        status: input.status,
        resolved_by: auth.adminId,
        resolution_notes:
          cleanNotes ||
          (input.suspendProfileId
            ? `Laporan diselesaikan dan profil ${input.suspendProfileId} ditangguhkan.`
            : `Status laporan diperbarui menjadi ${input.status}.`),
        updated_at: now,
      })
      .eq("id", input.id);

    if (error) return { success: false, error: error.message };
  }

  if (input.suspendProfileId && isValidUuid(input.suspendProfileId)) {
    await admin
      .from("profiles")
      .update({ verification_status: "suspended", updated_at: now } as any)
      .eq("id", input.suspendProfileId);

    // Tutup seluruh pengajuan verifikasi aktif agar tidak ada antrean hantu pada profil yang ditangguhkan
    try {
      await admin
        .from("verification_requests")
        .update({
          status: "rejected",
          decided_at: now,
          current_reviewer_id: auth.adminId,
          notes: cleanNotes || "Ditutup otomatis karena profil ditangguhkan melalui moderasi laporan.",
          updated_at: now,
        } as any)
        .eq("profile_id", input.suspendProfileId)
        .in("status", ["submitted", "under_review"]);
    } catch {
      // Non-blocking cleanup
    }

    const { data: suspendedProf } = await admin
      .from("profiles")
      .select("id, account_id, display_name, ign")
      .eq("id", input.suspendProfileId)
      .maybeSingle();

    if (suspendedProf?.account_id) {
      const targetName = suspendedProf.ign || suspendedProf.display_name || "Profil Anda";
      await sendAdminInAppNotification(admin, {
        accountId: suspendedProf.account_id,
        type: "verification_suspended",
        title: "Profil Anda Ditangguhkan Sementara oleh Admin",
        body: `Profil ${targetName} telah ditangguhkan berdasarkan hasil moderasi laporan (${reportCategory}).${
          cleanNotes ? ` Catatan Admin: ${cleanNotes}` : ""
        }`,
        actionUrl: `/me/verification?profile=${input.suspendProfileId}`,
        metadata: {
          reportId: input.id,
          profileId: input.suspendProfileId,
          source,
          notes: cleanNotes || null,
        },
      });
    }

    try {
      await triggerTagRevalidation({ tags: ["profiles", "directory"] });
    } catch {
      // Best-effort cross-app revalidation
    }
  }

  if (reporterAccountId && (input.status === "resolved" || input.status === "dismissed")) {
    await sendAdminInAppNotification(admin, {
      accountId: reporterAccountId,
      type: "report_resolved",
      title:
        input.status === "resolved"
          ? "Laporan Moderasi Anda Telah Ditindaklanjuti"
          : "Laporan Moderasi Anda Telah Ditinjau",
      body:
        input.status === "resolved"
          ? `Terima kasih telah menjaga ekosistem ESPORT SUMBAR. Laporan Anda terkait "${reportCategory}" telah diselesaikan oleh Admin.${
              cleanNotes ? ` Catatan: ${cleanNotes}` : ""
            }`
          : `Laporan Anda terkait "${reportCategory}" telah selesai ditinjau oleh Admin.${
              cleanNotes ? ` Catatan: ${cleanNotes}` : ""
            }`,
      actionUrl: "/me/notifications",
      metadata: {
        reportId: input.id,
        source,
        status: input.status,
      },
    });
  }

  await recordAuditLog(admin as any, {
    actorId: auth.adminId,
    actorRole: "platform_admin",
    action: input.suspendProfileId ? "REPORT_RESOLVED_AND_SUSPENDED" : "REPORT_MODERATED",
    entityType: source,
    entityId: input.id,
    newStatus: input.status,
    reason: input.suspendProfileId
      ? `Laporan diselesaikan dan profil ${input.suspendProfileId} ditangguhkan.`
      : `Laporan diubah menjadi ${input.status}.`,
    details: {
      source,
      suspendProfileId: input.suspendProfileId || null,
      notes: input.notes || null,
    },
  });

  revalidatePath("/reports");
  revalidatePath("/users");
  return { success: true };
}

// ============================================================================
// 6. SITE SETTINGS PERSISTENCE (public.site_settings id = 'default')
// ============================================================================
export interface AdminSiteSettingsForm {
  brandName: string;
  legalEntityName: string;
  tagline: string;
  mission: string;
  contactEmail: string;
  whatsappNumber?: string;
  address: string;
  foundingYear: string;
  instagramUrl: string;
  youtubeUrl?: string;
  announcementBanner: string;
  announcementActive: boolean;
  maintenanceMode: boolean;
  registrationOpen: boolean;
}

const DEFAULT_WHATSAPP_NUMBER = "089514236189";

const DEFAULT_SETTINGS: AdminSiteSettingsForm = {
  brandName: "ESPORT SUMBAR",
  legalEntityName: "ESPORT SUMBAR",
  tagline: "Pusat Data & Identitas Esport Sumatera Barat",
  mission:
    "Membangun ekosistem kartu identitas digital 8 entitas yang mandiri, transparan, dan terverifikasi untuk 19 kota/kabupaten Sumatera Barat.",
  contactEmail: "esportssumbar@gmail.com",
  whatsappNumber: DEFAULT_WHATSAPP_NUMBER,
  address: "Padang, Sumatera Barat, Indonesia",
  foundingYear: "2026",
  instagramUrl: "https://instagram.com/esport.sumbar",
  announcementBanner: "ESPORT SUMBAR: Identitas Resmi & Ekosistem 8 Entitas Sumatera Barat.",
  announcementActive: false,
  maintenanceMode: false,
  registrationOpen: true,
};

function formatWhatsAppUrl(rawNumber: string): string | null {
  const digits = rawNumber.replace(/\D/g, "");
  if (digits.length < 9 || digits.length > 15) return null;
  const intl = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}`;
}

function extractWhatsAppDisplay(rawUrl?: string | null): string {
  if (!rawUrl) return DEFAULT_WHATSAPP_NUMBER;
  const match = rawUrl.match(/wa\.me\/(\d{9,15})/i);
  if (!match?.[1]) return DEFAULT_WHATSAPP_NUMBER;
  const num = match[1];
  return num.startsWith("62") ? `0${num.slice(2)}` : num;
}

export async function getSiteSettingsAdminAction(): Promise<{
  success: boolean;
  settings: AdminSiteSettingsForm;
  error?: string;
}> {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) return { success: false, settings: DEFAULT_SETTINGS, error: auth.error };

  const admin = createAdminClient();
  try {
    const { data, error } = await (admin as any)
      .from("site_settings")
      .select(
        "id, site_name, tagline, contact_email, contact_address, legal_entity_name, copyright_year, maintenance_mode, registration_open, announcement_banner, social_links, metadata_defaults"
      )
      .eq("id", "default")
      .maybeSingle();

    if (error) {
      return { success: false, settings: DEFAULT_SETTINGS, error: error.message };
    }

    if (data) {
      const socials: Array<{ platform?: string; url?: string; label?: string }> = Array.isArray(
        data.social_links
      )
        ? data.social_links
        : [];
      const igLink = socials.find((s) => s.platform === "instagram")?.url || DEFAULT_SETTINGS.instagramUrl;
      const waEntry = socials.find((s) => s.platform === "whatsapp");
      const whatsappNumber = extractWhatsAppDisplay(waEntry?.url);

      const bannerObj =
        data.announcement_banner && typeof data.announcement_banner === "object"
          ? data.announcement_banner
          : null;
      const metaObj =
        data.metadata_defaults && typeof data.metadata_defaults === "object"
          ? data.metadata_defaults
          : null;

      return {
        success: true,
        settings: {
          brandName: data.site_name || DEFAULT_SETTINGS.brandName,
          legalEntityName: data.legal_entity_name || DEFAULT_SETTINGS.legalEntityName,
          tagline: data.tagline || DEFAULT_SETTINGS.tagline,
          mission: metaObj?.description || DEFAULT_SETTINGS.mission,
          contactEmail: data.contact_email || DEFAULT_SETTINGS.contactEmail,
          whatsappNumber,
          address: data.contact_address || DEFAULT_SETTINGS.address,
          foundingYear: String(data.copyright_year || DEFAULT_SETTINGS.foundingYear),
          instagramUrl: igLink,
          announcementBanner:
            typeof bannerObj?.text === "string"
              ? bannerObj.text
              : typeof data.announcement_banner === "string"
              ? data.announcement_banner
              : DEFAULT_SETTINGS.announcementBanner,
          announcementActive: Boolean(bannerObj?.is_active),
          maintenanceMode: Boolean(data.maintenance_mode),
          registrationOpen: data.registration_open !== false,
        },
      };
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memuat konfigurasi situs.";
    return { success: false, settings: DEFAULT_SETTINGS, error: msg };
  }

  return { success: true, settings: DEFAULT_SETTINGS };
}

export async function saveSiteSettingsAdminAction(settings: AdminSiteSettingsForm) {
  const auth = await requirePlatformAdmin({ fresh: true });
  if (!auth.ok) return { success: false, error: auth.error };

  const cleanBrand = settings.brandName.trim() || DEFAULT_SETTINGS.brandName;
  const cleanTagline = settings.tagline.trim() || DEFAULT_SETTINGS.tagline;
  const cleanLegal = settings.legalEntityName.trim() || cleanBrand;
  const cleanEmail = settings.contactEmail.trim() || DEFAULT_SETTINGS.contactEmail;
  const cleanAddress = settings.address.trim() || DEFAULT_SETTINGS.address;
  const cleanMission = settings.mission.trim() || DEFAULT_SETTINGS.mission;
  const cleanWhatsapp = (settings.whatsappNumber || DEFAULT_WHATSAPP_NUMBER).trim();
  const parsedYear = Number.parseInt(settings.foundingYear, 10);
  const copyrightYear = Number.isFinite(parsedYear) && parsedYear >= 2020 ? parsedYear : 2026;

  const socialLinks: Array<{ platform: string; url: string; label: string }> = [];
  const safeIg = sanitizeSafeUrl(settings.instagramUrl, { requireHttps: true });
  const safeWaUrl = formatWhatsAppUrl(cleanWhatsapp);
  if (safeIg) {
    socialLinks.push({ platform: "instagram", url: safeIg, label: "Instagram Resmi" });
  }
  if (safeWaUrl) {
    socialLinks.push({ platform: "whatsapp", url: safeWaUrl, label: `WhatsApp ${cleanWhatsapp}` });
  }

  const admin = createAdminClient();
  const payload = {
    id: "default",
    site_name: cleanBrand,
    tagline: cleanTagline,
    contact_email: cleanEmail,
    contact_address: cleanAddress,
    legal_entity_name: cleanLegal,
    copyright_year: copyrightYear,
    maintenance_mode: Boolean(settings.maintenanceMode),
    registration_open: settings.registrationOpen !== false,
    announcement_banner: {
      text: settings.announcementBanner.trim(),
      level: "info",
      is_active: Boolean(settings.announcementActive && settings.announcementBanner.trim()),
    },
    social_links: socialLinks,
    metadata_defaults: {
      title: `${cleanBrand} | ${cleanTagline}`,
      description: cleanMission,
      ogImage: "/brand/og-image.png",
    },
    updated_at: new Date().toISOString(),
    updated_by: auth.adminId,
  };

  const { error } = await (admin as any)
    .from("site_settings")
    .upsert(payload, { onConflict: "id" });

  if (error) return { success: false, error: error.message };

  await recordAuditLog(admin as any, {
    actorId: auth.adminId,
    actorRole: "platform_admin",
    action: "site_settings_updated",
    entityType: "site_settings",
    entityId: "default",
    details: {
      site_name: cleanBrand,
      contact_email: cleanEmail,
      maintenance_mode: payload.maintenance_mode,
      registration_open: payload.registration_open,
    },
  });

  try {
    await triggerTagRevalidation({ tags: ["cms:site_settings"] });
  } catch {
    // Best-effort cross-app cache invalidation
  }

  revalidatePath("/settings");
  return { success: true };
}

// ============================================================================
// 7. NEWS COVER UPLOAD TO SUPABASE STORAGE (MAGIC-BYTE VALIDATED)
// ============================================================================
export async function uploadNewsCoverAdminAction(formData: FormData): Promise<{
  success: boolean;
  url?: string;
  error?: string;
}> {
  const auth = await requirePlatformAdmin({ fresh: true });
  if (!auth.ok) return { success: false, error: auth.error };

  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) {
    return { success: false, error: "File gambar tidak ditemukan." };
  }
  if (file.size > 4 * 1024 * 1024) {
    return { success: false, error: "Ukuran gambar maksimal 4 MB." };
  }

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const detectedMime = detectSafeImageMime(bytes);
  if (!detectedMime) {
    return {
      success: false,
      error: "Format berkas tidak valid. Unggah gambar JPEG, PNG, atau WebP asli.",
    };
  }

  const ext =
    detectedMime === "image/png" ? "png" : detectedMime === "image/webp" ? "webp" : "jpg";
  const path = `news-covers/${crypto.randomUUID()}.${ext}`;
  const buffer = Buffer.from(arrayBuffer);

  const admin = createAdminClient();
  let targetBucket = "public-media";

  let uploadRes = await admin.storage.from(targetBucket).upload(path, buffer, {
    contentType: detectedMime,
    upsert: false,
  });

  if (uploadRes.error) {
    targetBucket = "avatars";
    uploadRes = await admin.storage.from(targetBucket).upload(path, buffer, {
      contentType: detectedMime,
      upsert: false,
    });
  }

  if (uploadRes.error) {
    return { success: false, error: `Gagal mengunggah gambar: ${uploadRes.error.message}` };
  }

  const { data: pub } = admin.storage.from(targetBucket).getPublicUrl(path);
  const safePublicUrl = sanitizeSafeUrl(pub.publicUrl, { requireHttps: true });
  if (!safePublicUrl) {
    return { success: false, error: "URL publik hasil unggahan tidak valid." };
  }

  return { success: true, url: safePublicUrl };
}
