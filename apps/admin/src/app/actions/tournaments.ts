"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePlatformAdmin } from "@/lib/auth/admin-guard";
import {
  detectSafeImageMime,
  isValidUuid,
  sanitizeSafeUrl,
} from "@/lib/security/hardening";
import { sendAdminInAppNotification } from "@/lib/in-app-notify";
import {
  OFFICIAL_GAMES,
  REGIONS,
  parseJakartaDateTimeToIso,
  triggerTagRevalidation,
  type SeriesFormat,
  type TournamentEntryType,
  type TournamentFormat,
  type TournamentMode,
  type TournamentTier,
} from "@esport-sumbar/domain";

export type AdminTournamentStatus =
  | "draft"
  | "registration_open"
  | "registration_closed"
  | "ongoing"
  | "completed"
  | "cancelled";

export interface AdminTournamentRow {
  id: string;
  slug: string;
  title: string;
  bannerUrl: string | null;
  gameId: string;
  tier: string;
  entryType: string;
  format: string;
  mode: string;
  prizePoolIdr: number;
  entryFeeIdr: number;
  maxParticipants: number;
  startAt: string;
  status: string;
  isRated: boolean;
  ratingApprovalStatus: string;
  organizerName: string;
  organizerSlug: string | null;
  organizerVerified: boolean;
  organizerApprovalStatus: string;
  isOfficialEsportSumbar: boolean;
}

export interface AdminTournamentStudioMeta {
  games: Array<{ id: string; name: string; shortName: string }>;
  regions: Array<{ id: string; name: string; code: string }>;
  organizers: Array<{
    id: string;
    displayName: string;
    slug: string;
    isVerified: boolean;
    isOfficial: boolean;
  }>;
}

export interface CreateAdminTournamentInput {
  organizerProfileId: string; // "official_esport_sumbar" or approved EO UUID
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
  ageCategory?: string;
  entryFeeIdr: number;
  prizePoolIdr: number;
  startAt: string;
  registrationCloseAt?: string | null;
  rulesMarkdown?: string;
  contactLink?: string;
  autoApproveRating?: boolean;
  publishStatus?: "registration_open" | "draft";
}

const ALLOWED_STATUSES = new Set<AdminTournamentStatus>([
  "draft",
  "registration_open",
  "registration_closed",
  "ongoing",
  "completed",
  "cancelled",
]);

const OFFICIAL_EO_SLUG = "esport-sumbar-official";
const OFFICIAL_EO_ESPORT_ID = "ESB-SB-EO-000001";

async function ensureOfficialOrganizerProfile(
  admin: any,
  adminAccountId: string
): Promise<{ id: string; displayName: string } | { error: string }> {
  const { data: existing } = await admin
    .from("profiles")
    .select("id, display_name")
    .or(`slug.eq.${OFFICIAL_EO_SLUG},esport_id.eq.${OFFICIAL_EO_ESPORT_ID}`)
    .limit(1)
    .maybeSingle();

  if (existing?.id) {
    return { id: existing.id, displayName: existing.display_name || "ESPORT SUMBAR Official" };
  }

  // Resolve a valid region_id from live DB
  const { data: pdgRegion } = await admin
    .from("regions")
    .select("id")
    .eq("id", "reg-pdg")
    .maybeSingle();

  let regionId: string = pdgRegion?.id || "reg-pdg";
  if (!pdgRegion?.id) {
    const { data: anyRegion } = await admin
      .from("regions")
      .select("id")
      .limit(1)
      .maybeSingle();
    if (anyRegion?.id) regionId = anyRegion.id;
  }

  const nowIso = new Date().toISOString();
  const basePayload: Record<string, any> = {
    account_id: adminAccountId,
    entity_type: "organizer",
    esport_id: OFFICIAL_EO_ESPORT_ID,
    slug: OFFICIAL_EO_SLUG,
    display_name: "ESPORT SUMBAR Official",
    region_id: regionId,
    role_name: "OFFICIAL EO",
    bio: "Penyelenggara Resmi Turnamen & Liga Provinsi ESPORT SUMBAR (Sumatera Barat).",
    attributes: {
      organization_type: "Pengurus Provinsi Resmi",
      focus_game: "Multi-Game Official",
      coverage_area: "19 Kota & Kabupaten Sumatera Barat",
    },
    metadata_jsonb: {
      organization_type: "Pengurus Provinsi Resmi",
    },
    visibility_jsonb: {
      email: false,
      phone: false,
      realName: true,
      history: true,
      achievements: true,
    },
    verification_status: "verified",
    verified_at: nowIso,
    verified_badge_no: "ESP-SB-OFF-0001",
    rarity_tier: "legend",
    completeness_score: 100,
    is_published: true,
    is_demo: false,
    created_at: nowIso,
    updated_at: nowIso,
  };

  let insertRes = await admin
    .from("profiles")
    .insert({
      ...basePayload,
      approval_status: "approved",
      approved_at: nowIso,
      approved_by: adminAccountId,
      terms_accepted_at: nowIso,
      terms_version: "v10-official-eo",
    })
    .select("id, display_name")
    .single();

  if (insertRes.error && insertRes.error.code === "42703") {
    insertRes = await admin
      .from("profiles")
      .insert(basePayload)
      .select("id, display_name")
      .single();
  }

  if (insertRes.error || !insertRes.data?.id) {
    return {
      error:
        insertRes.error?.message ||
        "Gagal menyiapkan profil penyelenggara resmi ESPORT SUMBAR Official.",
    };
  }

  // Register ownership in profile_managers (best-effort)
  try {
    await admin.from("profile_managers").upsert(
      {
        profile_id: insertRes.data.id,
        account_id: adminAccountId,
        role: "owner",
        created_at: nowIso,
      },
      { onConflict: "profile_id,account_id" }
    );
  } catch {
    // Non-fatal if profile_managers table or constraint differs
  }

  return {
    id: insertRes.data.id,
    displayName: insertRes.data.display_name || "ESPORT SUMBAR Official",
  };
}

export async function getAdminTournamentStudioMetaAction(): Promise<{
  success: boolean;
  meta: AdminTournamentStudioMeta;
  error?: string;
}> {
  const guard = await requirePlatformAdmin();
  if (!guard.ok) {
    return {
      success: false,
      meta: { games: [], regions: [], organizers: [] },
      error: guard.error,
    };
  }

  try {
    const admin = createAdminClient() as any;
    const [gamesRes, regionsRes, orgsPrimary] = await Promise.all([
      admin
        .from("games")
        .select("id, name, short_name")
        .eq("is_active", true)
        .order("name", { ascending: true }),
      admin.from("regions").select("id, name, code").order("name", { ascending: true }),
      admin
        .from("profiles")
        .select("id, display_name, slug, verification_status, approval_status")
        .eq("entity_type", "organizer")
        .order("created_at", { ascending: false })
        .limit(60),
    ]);

    let orgRows = orgsPrimary.data || [];
    if (orgsPrimary.error && orgsPrimary.error.code === "42703") {
      const legacyOrgs = await admin
        .from("profiles")
        .select("id, display_name, slug, verification_status")
        .eq("entity_type", "organizer")
        .order("created_at", { ascending: false })
        .limit(60);
      orgRows = legacyOrgs.data || [];
    }

    const games =
      Array.isArray(gamesRes.data) && gamesRes.data.length > 0
        ? gamesRes.data.map((g: any) => ({
            id: String(g.id),
            name: String(g.name),
            shortName: String(g.short_name || g.id).toUpperCase(),
          }))
        : OFFICIAL_GAMES.map((g) => ({
            id: g.id.startsWith("game-") ? g.id : `game-${g.id}`,
            name: g.name,
            shortName: g.shortName,
          }));

    const regions =
      Array.isArray(regionsRes.data) && regionsRes.data.length > 0
        ? regionsRes.data.map((r: any) => ({
            id: String(r.id),
            name: String(r.name),
            code: String(r.code || ""),
          }))
        : REGIONS.map((r) => ({ id: r.id, name: r.name, code: r.code }));

    const organizers = orgRows
      .filter((o: any) => !o.approval_status || o.approval_status === "approved")
      .map((o: any) => ({
        id: String(o.id),
        displayName: String(o.display_name || "Event Organizer"),
        slug: String(o.slug || ""),
        isVerified: o.verification_status === "verified",
        isOfficial: o.slug === OFFICIAL_EO_SLUG,
      }));

    return {
      success: true,
      meta: { games, regions, organizers },
    };
  } catch (err: any) {
    return {
      success: false,
      meta: {
        games: OFFICIAL_GAMES.map((g) => ({
          id: g.id.startsWith("game-") ? g.id : `game-${g.id}`,
          name: g.name,
          shortName: g.shortName,
        })),
        regions: REGIONS.map((r) => ({ id: r.id, name: r.name, code: r.code })),
        organizers: [],
      },
      error: err?.message,
    };
  }
}

export async function uploadAdminTournamentBannerAction(formData: FormData): Promise<{
  success: boolean;
  url?: string;
  error?: string;
}> {
  const guard = await requirePlatformAdmin();
  if (!guard.ok) return { success: false, error: guard.error };

  try {
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return { success: false, error: "Berkas poster event tidak ditemukan." };
    }
    if (file.size === 0) {
      return { success: false, error: "Berkas gambar kosong." };
    }
    if (file.size > 4 * 1024 * 1024) {
      return { success: false, error: "Ukuran poster maksimal 4 MB." };
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const detectedMime = detectSafeImageMime(bytes);
    if (!detectedMime) {
      return {
        success: false,
        error: "Format gambar tidak valid. Hanya JPEG, PNG, dan WebP asli yang diizinkan.",
      };
    }

    const ext =
      detectedMime === "image/png" ? "png" : detectedMime === "image/webp" ? "webp" : "jpg";
    const filePath = `tournaments/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const admin = createAdminClient();

    let targetBucket = "public-media";
    let uploadRes = await admin.storage.from(targetBucket).upload(filePath, bytes, {
      contentType: detectedMime,
      upsert: false,
    });

    if (uploadRes.error && String(uploadRes.error.message || "").toLowerCase().includes("bucket")) {
      await admin.storage
        .createBucket("public-media", { public: true, fileSizeLimit: 5242880 })
        .catch(() => {});
      uploadRes = await admin.storage.from(targetBucket).upload(filePath, bytes, {
        contentType: detectedMime,
        upsert: false,
      });
    }

    if (uploadRes.error) {
      targetBucket = "avatars";
      uploadRes = await admin.storage.from(targetBucket).upload(filePath, bytes, {
        contentType: detectedMime,
        upsert: false,
      });
    }

    if (uploadRes.error) {
      return { success: false, error: `Gagal mengunggah poster: ${uploadRes.error.message}` };
    }

    const { data: pub } = admin.storage.from(targetBucket).getPublicUrl(filePath);
    if (!pub?.publicUrl) {
      return { success: false, error: "Gagal mendapatkan tautan publik poster." };
    }

    return { success: true, url: pub.publicUrl };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal memproses unggahan poster event.",
    };
  }
}

export async function listAdminTournamentsAction(): Promise<{
  success: boolean;
  data: AdminTournamentRow[];
  error?: string;
}> {
  const guard = await requirePlatformAdmin();
  if (!guard.ok) {
    return { success: false, data: [], error: guard.error };
  }

  try {
    const admin = createAdminClient() as any;
    const { data: rows, error } = await admin
      .from("tournaments")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      return { success: true, data: [] };
    }

    const orgIds = Array.from(new Set((rows || []).map((r: any) => r.organizer_profile_id)));
    const orgMap = new Map<string, any>();
    if (orgIds.length > 0) {
      const { data: orgs } = await admin
        .from("profiles")
        .select("id, display_name, slug, verification_status, approval_status")
        .in("id", orgIds);
      for (const o of orgs || []) orgMap.set(o.id, o);
    }

    const mapped: AdminTournamentRow[] = (rows || []).map((r: any) => {
      const o = orgMap.get(r.organizer_profile_id);
      return {
        id: r.id,
        slug: r.slug,
        title: r.title,
        bannerUrl: r.banner_url || null,
        gameId: r.game_id,
        tier: r.tier,
        entryType: r.entry_type,
        format: r.format,
        mode: r.mode,
        prizePoolIdr: Number(r.prize_pool_idr) || 0,
        entryFeeIdr: Number(r.entry_fee_idr) || 0,
        maxParticipants: Number(r.max_participants) || 0,
        startAt: r.start_at,
        status: r.status,
        isRated: Boolean(r.is_rated),
        ratingApprovalStatus: r.rating_approval_status || "not_applicable",
        organizerName: o?.display_name || "Event Organizer",
        organizerSlug: o?.slug || null,
        organizerVerified: o?.verification_status === "verified",
        organizerApprovalStatus: o?.approval_status || "approved",
        isOfficialEsportSumbar: o?.slug === OFFICIAL_EO_SLUG,
      };
    });

    return { success: true, data: mapped };
  } catch (err: any) {
    return { success: false, data: [], error: err?.message };
  }
}

export async function createAdminTournamentAction(
  input: CreateAdminTournamentInput
): Promise<{
  success: boolean;
  tournamentId?: string;
  slug?: string;
  error?: string;
}> {
  const guard = await requirePlatformAdmin({ fresh: true });
  if (!guard.ok) {
    return { success: false, error: guard.error };
  }

  try {
    const title = (input.title || "").trim();
    if (title.length < 4 || title.length > 140) {
      return { success: false, error: "Judul event harus antara 4 hingga 140 karakter." };
    }
    if (!input.gameId || !input.gameId.trim()) {
      return { success: false, error: "Cabang game wajib dipilih." };
    }

    const startAtIso = parseJakartaDateTimeToIso(input.startAt);
    if (!startAtIso) {
      return { success: false, error: "Waktu mulai turnamen (WIB) wajib diisi dengan benar." };
    }

    const regCloseIso = parseJakartaDateTimeToIso(input.registrationCloseAt);
    if (regCloseIso && new Date(regCloseIso) > new Date(startAtIso)) {
      return {
        success: false,
        error: "Waktu penutupan pendaftaran tidak boleh melebihi jadwal mulai turnamen.",
      };
    }

    let safeBannerUrl: string | null = null;
    if (input.bannerUrl && input.bannerUrl.trim()) {
      safeBannerUrl = sanitizeSafeUrl(input.bannerUrl, {
        allowRelative: false,
        requireHttps: true,
      });
      if (!safeBannerUrl) {
        return {
          success: false,
          error: "URL poster event tidak valid. Gunakan URL HTTPS atau unggah gambar.",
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
          error: "Tautan kontak/grup koordinasi harus berupa URL HTTPS valid.",
        };
      }
    }

    const admin = createAdminClient() as any;

    // Resolve live game ID cleanly (never allow legacy bare "mlbb" to fail FK against "game-mlbb")
    const rawGameId = input.gameId.trim();
    const safeGameToken = rawGameId.replace(/[^a-zA-Z0-9_-]/g, "");
    let resolvedGameId =
      safeGameToken === "mlbb" || !safeGameToken ? "game-mlbb" : safeGameToken;

    if (safeGameToken) {
      const { data: matchedGame } = await admin
        .from("games")
        .select("id")
        .or(`id.eq.${safeGameToken},slug.eq.${safeGameToken},id.eq.game-${safeGameToken}`)
        .eq("is_active", true)
        .limit(1)
        .maybeSingle();

      if (matchedGame?.id) {
        resolvedGameId = String(matchedGame.id);
      } else if (!resolvedGameId.startsWith("game-")) {
        resolvedGameId = `game-${resolvedGameId}`;
      }
    }

    // Resolve organizer: default to ESPORT SUMBAR Official or chosen approved EO
    let resolvedOrganizerId: string;
    let resolvedOrganizerName: string;

    if (!input.organizerProfileId || input.organizerProfileId === "official_esport_sumbar") {
      const official = await ensureOfficialOrganizerProfile(admin, guard.adminId);
      if ("error" in official) {
        return { success: false, error: official.error };
      }
      resolvedOrganizerId = official.id;
      resolvedOrganizerName = official.displayName;
    } else {
      if (!isValidUuid(input.organizerProfileId)) {
        return { success: false, error: "ID Event Organizer tidak valid." };
      }
      const { data: eoRow } = await admin
        .from("profiles")
        .select("id, display_name, entity_type")
        .eq("id", input.organizerProfileId)
        .maybeSingle();
      if (!eoRow || eoRow.entity_type !== "organizer") {
        return { success: false, error: "Profil Event Organizer pilihan tidak ditemukan." };
      }
      resolvedOrganizerId = eoRow.id;
      resolvedOrganizerName = eoRow.display_name || "Event Organizer";
    }

    const tier: TournamentTier = input.tier || "tier_2_provincial";
    const entryType: TournamentEntryType = input.entryType || "team";
    const safeMinRoster =
      entryType === "solo" ? 1 : Math.max(1, Math.min(10, Number(input.minRosterSize) || 5));
    const safeMaxRoster =
      entryType === "solo"
        ? 1
        : Math.max(safeMinRoster, Math.min(12, Number(input.maxRosterSize) || safeMinRoster));
    const safeMaxSubs =
      entryType === "solo" ? 0 : Math.max(0, Math.min(5, Number(input.maxSubs) || 1));

    const shouldApproveRating = tier !== "unrated" && input.autoApproveRating !== false;
    const isRated = shouldApproveRating;
    const ratingApprovalStatus =
      tier === "unrated" ? "not_applicable" : shouldApproveRating ? "approved" : "pending_admin";

    const baseSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 70);
    const slug = `${baseSlug || "event-sumbar"}-${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();
    const status = input.publishStatus === "draft" ? "draft" : "registration_open";

    const { data: created, error } = await admin
      .from("tournaments")
      .insert({
        organizer_profile_id: resolvedOrganizerId,
        created_by_account_id: guard.adminId,
        slug,
        title,
        description: input.description?.trim() || null,
        banner_url: safeBannerUrl,
        game_id: resolvedGameId,
        region_id: input.regionId || null,
        venue_name: input.venueName?.trim() || null,
        mode: input.mode || "online",
        tier,
        entry_type: entryType,
        format: input.format || "single_elimination",
        series_format: input.seriesFormat || "bo3",
        max_participants: Math.max(2, Math.min(512, Number(input.maxParticipants) || 32)),
        min_roster_size: safeMinRoster,
        max_roster_size: safeMaxRoster,
        max_subs: safeMaxSubs,
        allow_coach_slot: entryType === "solo" ? false : Boolean(input.allowCoachSlot),
        require_verified_account: Boolean(input.requireVerifiedAccount),
        age_category: (input.ageCategory || "open").trim() || "open",
        entry_fee_idr: Math.max(0, Number(input.entryFeeIdr) || 0),
        prize_pool_idr: Math.max(0, Number(input.prizePoolIdr) || 0),
        prize_distribution_jsonb: [],
        registration_open_at: nowIso,
        registration_close_at: regCloseIso,
        start_at: startAtIso,
        rules_markdown: input.rulesMarkdown?.trim() || null,
        contact_link: safeContactLink,
        custom_fields_jsonb: [],
        is_rated: isRated,
        rating_approval_status: ratingApprovalStatus,
        approved_by_admin_id: shouldApproveRating ? guard.adminId : null,
        approved_at: shouldApproveRating ? nowIso : null,
        status,
      })
      .select("id, slug")
      .single();

    if (error || !created) {
      return {
        success: false,
        error: error?.message || "Gagal menerbitkan event resmi ke database.",
      };
    }

    await admin.from("audit_logs").insert({
      actor_account_id: guard.adminId,
      actor_role: "platform_admin",
      action: "ADMIN_TOURNAMENT_PUBLISHED",
      target_type: "tournaments",
      target_id: created.id,
      new_status: status,
      reason: `Admin menerbitkan event resmi "${title}" atas nama ${resolvedOrganizerName}`,
      metadata_jsonb: {
        slug: created.slug,
        tier,
        isRated,
        organizerProfileId: resolvedOrganizerId,
      },
    });

    try {
      await triggerTagRevalidation({ tags: ["tournaments"] });
    } catch {
      // Best-effort cross-app revalidation
    }

    revalidatePath("/tournaments");
    revalidatePath("/");
    return { success: true, tournamentId: created.id, slug: created.slug };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Terjadi kesalahan saat membuat event resmi.",
    };
  }
}

export async function updateAdminTournamentStatusAction(
  tournamentId: string,
  nextStatus: AdminTournamentStatus
): Promise<{ success: boolean; error?: string }> {
  const guard = await requirePlatformAdmin({ fresh: true });
  if (!guard.ok) return { success: false, error: guard.error };
  if (!isValidUuid(tournamentId)) return { success: false, error: "ID turnamen tidak valid." };
  if (!ALLOWED_STATUSES.has(nextStatus)) {
    return { success: false, error: "Status turnamen tidak valid." };
  }

  try {
    const admin = createAdminClient() as any;
    const { error } = await admin
      .from("tournaments")
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq("id", tournamentId);

    if (error) return { success: false, error: error.message };

    await admin.from("audit_logs").insert({
      actor_account_id: guard.adminId,
      actor_role: "platform_admin",
      action: "ADMIN_TOURNAMENT_STATUS_UPDATED",
      target_type: "tournaments",
      target_id: tournamentId,
      new_status: nextStatus,
      reason: `Admin mengubah status turnamen menjadi ${nextStatus}`,
    });

    try {
      await triggerTagRevalidation({ tags: ["tournaments"] });
    } catch {
      // Best-effort
    }

    revalidatePath("/tournaments");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Gagal memperbarui status turnamen." };
  }
}

export async function deleteAdminTournamentAction(
  tournamentId: string
): Promise<{ success: boolean; error?: string }> {
  const guard = await requirePlatformAdmin({ fresh: true });
  if (!guard.ok) return { success: false, error: guard.error };
  if (!isValidUuid(tournamentId)) return { success: false, error: "ID turnamen tidak valid." };

  try {
    const admin = createAdminClient() as any;
    const { error } = await admin.from("tournaments").delete().eq("id", tournamentId);
    if (error) return { success: false, error: error.message };

    await admin.from("audit_logs").insert({
      actor_account_id: guard.adminId,
      actor_role: "platform_admin",
      action: "ADMIN_TOURNAMENT_DELETED",
      target_type: "tournaments",
      target_id: tournamentId,
      new_status: "deleted",
      reason: "Admin menghapus turnamen dari katalog.",
    });

    try {
      await triggerTagRevalidation({ tags: ["tournaments"] });
    } catch {
      // Best-effort
    }

    revalidatePath("/tournaments");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Gagal menghapus turnamen." };
  }
}

export async function decideTournamentRatingApprovalAction(
  tournamentId: string,
  decision: "approved" | "rejected"
): Promise<{ success: boolean; error?: string }> {
  const guard = await requirePlatformAdmin({ fresh: true });
  if (!guard.ok) {
    return { success: false, error: guard.error };
  }

  try {
    const admin = createAdminClient() as any;
    const nowIso = new Date().toISOString();

    const { data: tournMeta } = await admin
      .from("tournaments")
      .select("id, title, slug, tier, organizer_profile_id, created_by_account_id")
      .eq("id", tournamentId)
      .maybeSingle();

    const { error } = await admin
      .from("tournaments")
      .update({
        is_rated: decision === "approved",
        rating_approval_status: decision,
        approved_by_admin_id: guard.adminId,
        approved_at: nowIso,
        updated_at: nowIso,
      })
      .eq("id", tournamentId);

    if (error) return { success: false, error: error.message };

    let targetAccountId: string | null = tournMeta?.created_by_account_id || null;
    if (!targetAccountId && tournMeta?.organizer_profile_id) {
      const { data: orgRow } = await admin
        .from("profiles")
        .select("account_id")
        .eq("id", tournMeta.organizer_profile_id)
        .maybeSingle();
      targetAccountId = orgRow?.account_id || null;
    }

    if (targetAccountId && tournMeta) {
      const notifTitle =
        decision === "approved"
          ? `Pengesahan Rating ESBR Disetujui: ${tournMeta.title}`
          : `Pengajuan Rating ESBR Ditolak: ${tournMeta.title}`;
      const notifBody =
        decision === "approved"
          ? `Admin ESPORT SUMBAR telah mengesahkan turnamen "${tournMeta.title}" sebagai turnamen Rated resmi. Input skor pertandingan dan podium sekarang otomatis memperbarui OVR pemain, tim, dan pelatih.`
          : `Pengajuan bobot Rating ESBR untuk "${tournMeta.title}" belum dapat disetujui Admin. Turnamen tetap aktif berjalan dalam mode Open / Non-Rated.`;

      await sendAdminInAppNotification(admin, {
        accountId: targetAccountId,
        type: decision === "approved" ? "tournament_approved" : "tournament_rejected",
        title: notifTitle,
        body: notifBody,
        actionUrl: `/me/organizer/tournaments/${tournamentId}`,
        metadata: {
          tournamentId,
          tournamentSlug: tournMeta.slug,
          organizerProfileId: tournMeta.organizer_profile_id,
          tier: tournMeta.tier,
          decision,
        },
      });
    }

    await admin.from("audit_logs").insert({
      actor_account_id: guard.adminId,
      actor_role: "platform_admin",
      action:
        decision === "approved"
          ? "TOURNAMENT_RATING_APPROVED"
          : "TOURNAMENT_RATING_REJECTED",
      target_type: "tournaments",
      target_id: tournamentId,
      new_status: decision,
      reason: `Keputusan pengesahan rating turnamen ESBR: ${decision}`,
    });

    try {
      await triggerTagRevalidation({ tags: ["tournaments"] });
    } catch {
      // Best-effort cross-app revalidation
    }

    revalidatePath("/tournaments");
    revalidatePath("/");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Gagal memperbarui pengesahan turnamen." };
  }
}
