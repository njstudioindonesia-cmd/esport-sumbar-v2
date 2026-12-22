"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePlatformAdmin } from "@/lib/auth/admin-guard";
import { REGIONS, OFFICIAL_GAMES } from "@esport-sumbar/contracts";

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
  const auth = await requirePlatformAdmin();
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

  // Graceful fallback if target_max_active_limit column not yet migrated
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
  const auth = await requirePlatformAdmin();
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
  const id = `game-${slug}`;

  const admin = createAdminClient();
  const { error } = await (admin as any).from("games").upsert(
    {
      id,
      slug,
      name: cleanName,
      short_name: cleanShort,
      genre: input.genre.trim() || "Esport",
      platform: input.platform.trim() || "Mobile / PC",
      is_active: true,
    },
    { onConflict: "slug" }
  );

  if (error) return { success: false, error: error.message };
  revalidatePath("/games");
  return { success: true };
}

export async function toggleGameAdminAction(id: string, isActive: boolean) {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) return { success: false, error: auth.error };

  const admin = createAdminClient();
  const { error } = await (admin as any)
    .from("games")
    .update({ is_active: isActive })
    .eq("id", id);

  if (error) return { success: false, error: error.message };
  revalidatePath("/games");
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
          id: r.code,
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
  level: "district" | "province" | "national" | "international";
  eventDate: string;
}) {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) return { success: false, error: auth.error };

  const admin = createAdminClient();
  const { error } = await (admin as any).from("achievements").insert({
    profile_id: input.profileId,
    title: input.title.trim(),
    event_name: input.eventName.trim(),
    placement: input.placement.trim() || "Juara 1",
    level: input.level,
    event_date: input.eventDate || new Date().toISOString().slice(0, 10),
    validation_status: "validated",
  });

  if (error) return { success: false, error: error.message };

  // Upgrade profile rarity tier when official achievement is validated
  const { count } = await (admin as any)
    .from("achievements")
    .select("*", { count: "exact", head: true })
    .eq("profile_id", input.profileId)
    .eq("validation_status", "validated");

  const nextRarity = (count || 0) >= 3 || input.level === "national" || input.level === "international"
    ? "legend"
    : "elite";
  await admin.from("profiles").update({ rarity_tier: nextRarity } as any).eq("id", input.profileId);

  revalidatePath("/achievements");
  return { success: true };
}

export async function validateAchievementAdminAction(
  id: string,
  profileId: string,
  decision: "validated" | "rejected"
) {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) return { success: false, error: auth.error };

  const admin = createAdminClient();
  const { error } = await (admin as any)
    .from("achievements")
    .update({ validation_status: decision })
    .eq("id", id);

  if (error) return { success: false, error: error.message };

  if (decision === "validated" && profileId) {
    const { count } = await (admin as any)
      .from("achievements")
      .select("*", { count: "exact", head: true })
      .eq("profile_id", profileId)
      .eq("validation_status", "validated");
    const nextRarity = (count || 0) >= 3 ? "legend" : "elite";
    await admin.from("profiles").update({ rarity_tier: nextRarity } as any).eq("id", profileId);
  }

  revalidatePath("/achievements");
  return { success: true };
}

// ============================================================================
// 5. UGC REPORTS & CONTACT INQUIRIES MODERATION (public.reports)
// ============================================================================
export async function getReportsAdminAction() {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) return { success: false, reports: [], error: auth.error };

  const admin = createAdminClient();
  const { data, error } = await (admin as any)
    .from("reports")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return { success: false, reports: [], error: error.message };
  return { success: true, reports: data || [] };
}

export async function resolveReportAdminAction(input: {
  id: string;
  status: "resolved" | "dismissed";
  suspendProfileId?: string | null;
}) {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) return { success: false, error: auth.error };

  const admin = createAdminClient();
  const { error } = await (admin as any)
    .from("reports")
    .update({ status: input.status, updated_at: new Date().toISOString() })
    .eq("id", input.id);

  if (error) return { success: false, error: error.message };

  if (input.suspendProfileId) {
    await admin
      .from("profiles")
      .update({ verification_status: "suspended", updated_at: new Date().toISOString() } as any)
      .eq("id", input.suspendProfileId);
  }

  await (admin as any).from("audit_logs").insert({
    actor_account_id: auth.adminId,
    actor_role: "platform_admin",
    action: input.suspendProfileId ? "REPORT_RESOLVED_AND_SUSPENDED" : "REPORT_MODERATED",
    target_type: "reports",
    target_id: input.id,
    new_status: input.status,
    reason: input.suspendProfileId
      ? `Laporan diselesaikan & profil ${input.suspendProfileId} ditangguhkan.`
      : `Laporan diubah menjadi ${input.status}.`,
  });

  revalidatePath("/reports");
  return { success: true };
}

// ============================================================================
// 6. SITE SETTINGS PERSISTENCE (public.site_settings)
// ============================================================================
const DEFAULT_SETTINGS = {
  brandName: "ESPORT SUMBAR",
  legalEntityName: "ESPORT SUMBAR",
  tagline: "Pusat Data & Identitas Esport Sumatera Barat",
  mission:
    "Membangun ekosistem kartu identitas digital 7 entitas yang mandiri, transparan, dan terverifikasi untuk 19 kota/kabupaten Sumatera Barat.",
  contactEmail: "halo@esportsumbar.id",
  address: "Sumatera Barat, Indonesia",
  foundingYear: "2026",
  instagramUrl: "https://instagram.com/esportsumbar",
  youtubeUrl: "https://youtube.com/@esportsumbar",
  announcementBanner: "ESPORT SUMBAR: Identitas Resmi & Ekosistem 7 Entitas Sumatera Barat.",
  announcementActive: false,
};

export async function getSiteSettingsAdminAction() {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) return { success: false, settings: DEFAULT_SETTINGS, error: auth.error };

  const admin = createAdminClient();
  try {
    const { data } = await (admin as any)
      .from("site_settings")
      .select("key, value_jsonb")
      .eq("key", "platform_config")
      .maybeSingle();

    if (data?.value_jsonb && typeof data.value_jsonb === "object") {
      return { success: true, settings: { ...DEFAULT_SETTINGS, ...data.value_jsonb } };
    }
  } catch {
    // fallback defaults
  }
  return { success: true, settings: DEFAULT_SETTINGS };
}

export async function saveSiteSettingsAdminAction(settings: typeof DEFAULT_SETTINGS) {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) return { success: false, error: auth.error };

  const admin = createAdminClient();
  const { error } = await (admin as any).from("site_settings").upsert(
    {
      key: "platform_config",
      value_jsonb: settings,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );

  if (error) return { success: false, error: error.message };
  revalidatePath("/settings");
  return { success: true };
}

// ============================================================================
// 7. NEWS COVER UPLOAD TO SUPABASE STORAGE (ZERO UNSPLASH CSP VIOLATION)
// ============================================================================
export async function uploadNewsCoverAdminAction(formData: FormData): Promise<{
  success: boolean;
  url?: string;
  error?: string;
}> {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) return { success: false, error: auth.error };

  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) {
    return { success: false, error: "File gambar tidak ditemukan." };
  }
  if (file.size > 4 * 1024 * 1024) {
    return { success: false, error: "Ukuran gambar maksimal 4 MB." };
  }
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) {
    return { success: false, error: "Format gambar harus JPG, PNG, atau WEBP." };
  }

  const admin = createAdminClient();
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `news-covers/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error } = await admin.storage.from("avatars").upload(path, buffer, {
    contentType: file.type,
    upsert: true,
  });

  if (error) {
    return { success: false, error: `Gagal mengunggah gambar: ${error.message}` };
  }

  const { data: pub } = admin.storage.from("avatars").getPublicUrl(path);
  return { success: true, url: pub.publicUrl };
}
