"use server";

import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { getProfileManagerRole } from "@/lib/services/managed-profiles";
import { isValidUuid } from "@/lib/security/hardening";
import { calculateCompletenessScore } from "@/lib/entities";
import { OFFICIAL_GAMES } from "@/data/games";

export interface CreateTeamDivisionInput {
  sourceTeamProfileId: string;
  mainGameId: string;
  divisionLabel?: string;
}

export interface CreatedTeamDivisionSummary {
  id: string;
  slug: string;
  esportId: string;
  mainGameId: string;
  mainGameName: string;
  mainGameShort: string;
  divisionLabel: string;
}

export interface CreateTeamDivisionResult {
  ok: boolean;
  error?: string;
  profile?: CreatedTeamDivisionSummary;
}

export interface ClubDivisionBrief {
  id: string;
  slug: string;
  esportId: string;
  mainGameId: string | null;
  mainGameName: string;
  mainGameShort: string;
  divisionLabel: string;
}

const SENSITIVE_PII_KEYS = new Set([
  "whatsapp",
  "whatsapp_e164",
  "phone",
  "contact_email",
  "official_whatsapp",
  "official_contact",
  "official_email",
  "secretariat_address",
  "advisor_whatsapp",
  "team_email",
  "business_email",
  "guardian_name",
  "guardian_contact",
  "guardian_whatsapp",
  "manager_whatsapp",
  "birth_date",
  "email",
  "nik",
  "ktp",
  "kk",
  "full_name",
  "game_account_id",
  "game_server",
  "address_street",
]);

function stripSensitiveAttributes(source: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(source)) {
    if (!SENSITIVE_PII_KEYS.has(k.toLowerCase())) {
      clean[k] = v;
    }
  }
  return clean;
}

function slugifySegment(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

async function resolveActiveGameRow(
  admin: ReturnType<typeof createAdminClient>,
  mainGameId: string
): Promise<{ id: string; slug: string; name: string; short_name: string } | null> {
  const cleanId = mainGameId.trim();
  if (!cleanId) return null;

  const { data, error } = await admin
    .from("games")
    .select("id, slug, name, short_name, is_active")
    .eq("id", cleanId)
    .eq("is_active", true)
    .maybeSingle();

  if (!error && data) {
    return {
      id: String(data.id),
      slug: String(data.slug || data.id),
      name: String(data.name || data.id),
      short_name: String(data.short_name || data.name || data.id),
    };
  }

  const isPlaceholder =
    process.env.NODE_ENV === "test" ||
    (process.env.NEXT_PUBLIC_SUPABASE_URL || "").includes("placeholder");

  if (isPlaceholder) {
    const fallback = OFFICIAL_GAMES.find(
      (g) => g.id === cleanId || g.slug === cleanId
    );
    if (fallback) {
      return {
        id: fallback.id,
        slug: fallback.slug,
        name: fallback.name,
        short_name: fallback.shortName,
      };
    }
  }

  return null;
}

async function generateUniqueDivisionSlug(
  admin: ReturnType<typeof createAdminClient>,
  clubName: string,
  gameSlugOrShort: string
): Promise<string> {
  const baseClubSlug = slugifySegment(clubName) || "tim";
  const gameSlug = slugifySegment(gameSlugOrShort) || "divisi";
  const primaryCandidate = `${baseClubSlug}-${gameSlug}`.slice(0, 130);

  const { data: existingPrimary } = await admin
    .from("profiles")
    .select("id")
    .eq("slug", primaryCandidate)
    .maybeSingle();

  if (!existingPrimary) {
    return primaryCandidate;
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const suffix = Math.floor(1000 + Math.random() * 9000);
    const candidate = `${primaryCandidate.slice(0, 120)}-${suffix}`;
    const { data: existing } = await admin
      .from("profiles")
      .select("id")
      .eq("slug", candidate)
      .maybeSingle();
    if (!existing) return candidate;
  }

  return `${primaryCandidate.slice(0, 112)}-${Date.now().toString().slice(-6)}`;
}

async function generateTeamEsportId(
  admin: ReturnType<typeof createAdminClient>,
  regionId: string
): Promise<string> {
  try {
    const { data: rpcId } = await (admin as any).rpc("generate_esport_id", {
      p_region_id: regionId,
      p_entity_type: "team",
    });
    if (rpcId && typeof rpcId === "string") {
      return rpcId;
    }
  } catch {
    // Fallback generator below
  }

  let regionCode = "SB";
  try {
    const { data: regionRow } = await admin
      .from("regions")
      .select("code")
      .eq("id", regionId)
      .maybeSingle();
    if (regionRow?.code) {
      regionCode = String(regionRow.code).toUpperCase();
    }
  } catch {
    // Default SB
  }

  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  return `ESB-${regionCode}-TM-${randomDigits}`;
}

/**
 * Mengambil daftar divisi game aktif dalam satu klub untuk modal Tambah Divisi Game.
 */
export async function listClubDivisionsAction(
  sourceTeamProfileId: string
): Promise<{ ok: boolean; divisions: ClubDivisionBrief[]; error?: string }> {
  try {
    if (!isValidUuid(sourceTeamProfileId)) {
      return { ok: false, divisions: [], error: "Identitas tim tidak valid." };
    }

    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) {
      return { ok: false, divisions: [], error: "Anda harus masuk ke akun terlebih dahulu." };
    }

    const role = await getProfileManagerRole(authData.user.id, sourceTeamProfileId);
    if (!role) {
      return { ok: false, divisions: [], error: "Akses ditolak." };
    }

    const admin = createAdminClient() as any;

    let sourceTeam: any = null;
    const resV15 = await admin
      .from("profiles")
      .select("id, entity_type, team_group_id, main_game_id, division_label, slug, esport_id")
      .eq("id", sourceTeamProfileId)
      .maybeSingle();

    if (resV15.error && resV15.error.code === "42703") {
      const resLegacy = await admin
        .from("profiles")
        .select("id, entity_type, main_game_id, slug, esport_id")
        .eq("id", sourceTeamProfileId)
        .maybeSingle();
      sourceTeam = resLegacy.data;
    } else {
      sourceTeam = resV15.data;
    }

    if (!sourceTeam || sourceTeam.entity_type !== "team") {
      return { ok: false, divisions: [], error: "Profil bukan merupakan entitas Tim." };
    }

    const clubGroupId = sourceTeam.team_group_id || sourceTeam.id;
    let rows: any[] = [];

    if (!resV15.error) {
      const { data: siblingRows } = await admin
        .from("profiles")
        .select("id, slug, esport_id, main_game_id, division_label, verification_status")
        .eq("entity_type", "team")
        .eq("team_group_id", clubGroupId)
        .neq("verification_status", "suspended")
        .order("created_at", { ascending: true });
      rows = siblingRows || [];
    }

    if (rows.length === 0) {
      rows = [sourceTeam];
    }

    const gameIds = Array.from(
      new Set(rows.map((r: any) => r.main_game_id).filter(Boolean))
    ) as string[];
    const gameMap = new Map<string, { name: string; short_name: string }>();

    if (gameIds.length > 0) {
      const { data: games } = await admin
        .from("games")
        .select("id, name, short_name")
        .in("id", gameIds);
      (games || []).forEach((g: any) => {
        gameMap.set(String(g.id), {
          name: String(g.name || g.id),
          short_name: String(g.short_name || g.name || g.id),
        });
      });
    }

    const divisions: ClubDivisionBrief[] = rows.map((r: any) => {
      const g = r.main_game_id ? gameMap.get(String(r.main_game_id)) : undefined;
      return {
        id: r.id,
        slug: r.slug,
        esportId: r.esport_id || "",
        mainGameId: r.main_game_id || null,
        mainGameName: g?.name || "Esport",
        mainGameShort: g?.short_name || g?.name || "ESP",
        divisionLabel: r.division_label || g?.short_name || g?.name || "Divisi",
      };
    });

    return { ok: true, divisions };
  } catch (err: any) {
    return {
      ok: false,
      divisions: [],
      error: err?.message || "Gagal memuat daftar divisi klub.",
    };
  }
}

/**
 * Server Action: Membuka Divisi Game Baru untuk Klub Tim (Unlimited Different Games).
 * Setiap divisi mendapatkan Kartu Marawa, roster anggota, dan rating ESBR OVR terpisah 100% independen.
 */
export async function createTeamDivisionAction(
  input: CreateTeamDivisionInput
): Promise<CreateTeamDivisionResult> {
  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();

    if (!authData?.user) {
      return {
        ok: false,
        error: "Akses ditolak: Anda harus masuk ke akun terlebih dahulu.",
      };
    }

    const userId = authData.user.id;
    if (!isValidUuid(input.sourceTeamProfileId)) {
      return { ok: false, error: "Identitas profil tim sumber tidak valid." };
    }

    const cleanGameId = (input.mainGameId || "").trim();
    if (!cleanGameId || cleanGameId.length > 64) {
      return { ok: false, error: "Pilih cabang game aktif yang valid terlebih dahulu." };
    }

    const cleanDivisionLabel = input.divisionLabel
      ? input.divisionLabel.replace(/<[^>]*>?/gm, "").trim().slice(0, 80)
      : "";

    // 1. Verifikasi hak akses Pemilik / Co-Manager atas sourceTeamProfileId
    const managerRole = await getProfileManagerRole(userId, input.sourceTeamProfileId);
    if (!managerRole) {
      return {
        ok: false,
        error: "Akses ditolak: Hanya pemilik atau pengurus tim ini yang dapat menambah divisi game.",
      };
    }

    const admin = createAdminClient() as any;

    // 2. Ambil data tim sumber dengan fallback kolom aman
    let sourceTeam: any = null;
    let hasTeamGroupCol = true;

    const srcV15 = await admin
      .from("profiles")
      .select(
        "id, account_id, entity_type, display_name, slug, region_id, main_game_id, avatar_url, avatar_path, cover_url, cover_path, bio, attributes, metadata_jsonb, social_links_jsonb, visibility_jsonb, verification_status, approval_status, team_group_id, division_label"
      )
      .eq("id", input.sourceTeamProfileId)
      .maybeSingle();

    if (srcV15.error && srcV15.error.code === "42703") {
      hasTeamGroupCol = false;
      const srcLegacy = await admin
        .from("profiles")
        .select(
          "id, account_id, entity_type, display_name, slug, region_id, main_game_id, avatar_url, avatar_path, cover_path, bio, attributes, metadata_jsonb, visibility_jsonb, verification_status"
        )
        .eq("id", input.sourceTeamProfileId)
        .maybeSingle();
      sourceTeam = srcLegacy.data;
    } else {
      sourceTeam = srcV15.data;
    }

    if (!sourceTeam) {
      return { ok: false, error: "Profil tim sumber tidak ditemukan." };
    }

    if (sourceTeam.entity_type !== "team") {
      return {
        ok: false,
        error: "Fitur Tambah Divisi Game hanya berlaku untuk profil entitas Tim.",
      };
    }

    if (sourceTeam.verification_status === "suspended") {
      return {
        ok: false,
        error: "Profil tim sedang ditangguhkan sehingga belum dapat menambah divisi game baru.",
      };
    }

    // 3. Validasi cabang game aktif di public.games
    const targetGame = await resolveActiveGameRow(admin, cleanGameId);
    if (!targetGame) {
      return {
        ok: false,
        error: "Cabang game yang dipilih tidak ditemukan atau sedang nonaktif.",
      };
    }

    // 4. Tentukan clubGroupId & backfill sourceTeam.team_group_id bila masih NULL
    const clubGroupId: string = sourceTeam.team_group_id || sourceTeam.id;

    if (hasTeamGroupCol && !sourceTeam.team_group_id) {
      let sourceDivisionLabel = sourceTeam.division_label || null;
      if (!sourceDivisionLabel && sourceTeam.main_game_id) {
        const srcGame = await resolveActiveGameRow(admin, String(sourceTeam.main_game_id));
        if (srcGame) {
          sourceDivisionLabel = srcGame.short_name || srcGame.name;
        }
      }
      await admin
        .from("profiles")
        .update({
          team_group_id: clubGroupId,
          division_label: sourceDivisionLabel,
          updated_at: new Date().toISOString(),
        })
        .eq("id", sourceTeam.id);
    }

    // 5. Cegah duplikasi divisi aktif untuk cabang game yang SAMA persis di klub ini
    if (sourceTeam.main_game_id === targetGame.id) {
      return {
        ok: false,
        error: "Tim Anda sudah memiliki divisi untuk cabang game ini.",
      };
    }

    if (hasTeamGroupCol) {
      const { data: existingDup } = await admin
        .from("profiles")
        .select("id")
        .eq("entity_type", "team")
        .eq("team_group_id", clubGroupId)
        .eq("main_game_id", targetGame.id)
        .neq("verification_status", "suspended")
        .limit(1)
        .maybeSingle();

      if (existingDup) {
        return {
          ok: false,
          error: "Tim Anda sudah memiliki divisi untuk cabang game ini.",
        };
      }
    } else {
      const { data: legacyDup } = await admin
        .from("profiles")
        .select("id")
        .eq("entity_type", "team")
        .eq("account_id", sourceTeam.account_id)
        .eq("display_name", sourceTeam.display_name)
        .eq("main_game_id", targetGame.id)
        .neq("verification_status", "suspended")
        .limit(1)
        .maybeSingle();

      if (legacyDup) {
        return {
          ok: false,
          error: "Tim Anda sudah memiliki divisi untuk cabang game ini.",
        };
      }
    }

    // 6. Generate slug unik & ESPORT ID resmi
    const [newSlug, newEsportId] = await Promise.all([
      generateUniqueDivisionSlug(
        admin,
        sourceTeam.display_name,
        targetGame.short_name || targetGame.slug || targetGame.id
      ),
      generateTeamEsportId(admin, sourceTeam.region_id),
    ]);

    const resolvedDivisionLabel =
      cleanDivisionLabel || targetGame.short_name || targetGame.name;

    const existingAttrs = stripSensitiveAttributes(
      (sourceTeam.attributes || sourceTeam.metadata_jsonb || {}) as Record<string, unknown>
    );
    const clonedAttributes: Record<string, unknown> = {
      ...existingAttrs,
      game_id: targetGame.id,
      game_division: targetGame.name,
      division_label: resolvedDivisionLabel,
    };

    const resolvedAvatar = sourceTeam.avatar_url || sourceTeam.avatar_path || null;
    const resolvedCover =
      sourceTeam.cover_url ||
      sourceTeam.cover_path ||
      (typeof existingAttrs.cover_url === "string" ? existingAttrs.cover_url : null);

    if (resolvedCover) {
      clonedAttributes.cover_url = resolvedCover;
    }

    const completeness = calculateCompletenessScore(
      "team",
      {
        display_name: sourceTeam.display_name,
        region_id: sourceTeam.region_id,
        avatar_url: resolvedAvatar || undefined,
        bio: sourceTeam.bio || undefined,
        main_game_id: targetGame.id,
      },
      clonedAttributes
    );

    const nowIso = new Date().toISOString();
    const baseInsert: Record<string, any> = {
      account_id: sourceTeam.account_id,
      entity_type: "team",
      esport_id: newEsportId,
      slug: newSlug,
      display_name: sourceTeam.display_name,
      ign: null,
      region_id: sourceTeam.region_id,
      main_game_id: targetGame.id,
      role_name: null,
      avatar_url: resolvedAvatar,
      avatar_path: resolvedAvatar,
      cover_path: resolvedCover,
      bio: sourceTeam.bio || null,
      attributes: clonedAttributes,
      metadata_jsonb: clonedAttributes,
      visibility_jsonb: sourceTeam.visibility_jsonb || {
        email: false,
        phone: false,
        realName: false,
        history: true,
        achievements: true,
      },
      verification_status: "unverified",
      rarity_tier: "rookie",
      completeness_score: completeness,
      is_published: true,
    };

    const fullInsert: Record<string, any> = {
      ...baseInsert,
      cover_url: resolvedCover,
      social_links_jsonb: sourceTeam.social_links_jsonb || {},
      approval_status: "approved",
      ...(hasTeamGroupCol
        ? {
            team_group_id: clubGroupId,
            division_label: resolvedDivisionLabel,
          }
        : {}),
    };

    let { data: created, error: insertErr } = await admin
      .from("profiles")
      .insert(fullInsert)
      .select("id, slug, esport_id")
      .single();

    if (
      insertErr &&
      (insertErr.code === "42703" || insertErr.code === "PGRST204")
    ) {
      const strippedInsert = { ...baseInsert };
      if (hasTeamGroupCol) {
        strippedInsert.team_group_id = clubGroupId;
        strippedInsert.division_label = resolvedDivisionLabel;
      }
      const retry = await admin
        .from("profiles")
        .insert(strippedInsert)
        .select("id, slug, esport_id")
        .single();
      created = retry.data;
      insertErr = retry.error;

      if (insertErr && (insertErr.code === "42703" || insertErr.code === "PGRST204")) {
        const bareRetry = await admin
          .from("profiles")
          .insert(baseInsert)
          .select("id, slug, esport_id")
          .single();
        created = bareRetry.data;
        insertErr = bareRetry.error;
      }
    }

    if (insertErr || !created) {
      if (insertErr?.code === "23505") {
        return {
          ok: false,
          error: "Tim Anda sudah memiliki divisi untuk cabang game ini.",
        };
      }
      return {
        ok: false,
        error: insertErr?.message || "Gagal menerbitkan divisi tim baru.",
      };
    }

    // 7. Salin seluruh Co-Manager dari tim sumber ke divisi baru (termasuk pemilik utama)
    try {
      const { data: sourceManagers } = await admin
        .from("profile_managers")
        .select("account_id, role")
        .eq("profile_id", sourceTeam.id);

      const managerPayloadMap = new Map<string, "owner" | "manager">();
      managerPayloadMap.set(sourceTeam.account_id, "owner");

      (sourceManagers || []).forEach((m: any) => {
        if (!m?.account_id) return;
        const normalizedRole =
          m.account_id === sourceTeam.account_id || m.role === "owner"
            ? "owner"
            : "manager";
        managerPayloadMap.set(m.account_id, normalizedRole);
      });

      const upsertRows = Array.from(managerPayloadMap.entries()).map(
        ([accId, role]) => ({
          profile_id: created.id,
          account_id: accId,
          role,
        })
      );

      if (upsertRows.length > 0) {
        await admin
          .from("profile_managers")
          .upsert(upsertRows, { onConflict: "profile_id,account_id" });
      }
    } catch {
      // Non-blocking fallback
    }

    // 8. Salin informasi kontak manajer di profile_private (non-blocking)
    try {
      const { data: srcPriv } = await admin
        .from("profile_private")
        .select(
          "full_name, whatsapp_e164, contact_email, address_street, kecamatan, nagari_kelurahan, manager_name, manager_role, manager_whatsapp"
        )
        .eq("profile_id", sourceTeam.id)
        .maybeSingle();

      if (srcPriv) {
        await admin.from("profile_private").upsert(
          {
            profile_id: created.id,
            account_id: sourceTeam.account_id,
            full_name: srcPriv.full_name || sourceTeam.display_name,
            whatsapp_e164: srcPriv.whatsapp_e164 || null,
            contact_email: srcPriv.contact_email || null,
            address_street: srcPriv.address_street || null,
            kecamatan: srcPriv.kecamatan || null,
            nagari_kelurahan: srcPriv.nagari_kelurahan || null,
            manager_name: srcPriv.manager_name || null,
            manager_role: srcPriv.manager_role || null,
            manager_whatsapp: srcPriv.manager_whatsapp || null,
          },
          { onConflict: "profile_id" }
        );
      }
    } catch {
      // Non-blocking
    }

    // 9. Inisialisasi baris profile_ratings 100% INDEPENDEN untuk divisi baru
    const initialRatingPayload: Record<string, any> = {
      profile_id: created.id,
      entity_type: "team",
      esbr_points: 1200,
      base_team_esbr_points: 1200,
      ovr: 58,
      peak_ovr: 58,
      matches_played: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      mvp_count: 0,
      podium_count: 0,
      is_provisional: true,
      sub_stats_jsonb: {
        POW: 58,
        SYN: 58,
        WIN: 58,
        DIS: 58,
        EXP: 58,
        COA: 58,
      },
      updated_at: nowIso,
    };

    try {
      const { error: ratingErr } = await admin
        .from("profile_ratings")
        .upsert(initialRatingPayload);
      if (
        ratingErr &&
        (ratingErr.code === "42703" ||
          String(ratingErr.message || "").includes("base_team_esbr_points"))
      ) {
        const { base_team_esbr_points: _omitted, ...legacyRating } =
          initialRatingPayload;
        await admin.from("profile_ratings").upsert(legacyRating);
      }
    } catch (ratingEx: any) {
      console.warn("[team-divisions] profile_ratings init warning:", ratingEx?.message);
    }

    // 10. Catat audit log & kirim notifikasi in-app ke pemilik tim
    try {
      await admin.from("audit_logs").insert({
        actor_account_id: userId,
        actor_role: "user",
        action: "TEAM_DIVISION_CREATED",
        target_type: "profiles",
        target_id: created.id,
        region_id: null,
        previous_status: null,
        new_status: "approved",
        reason: `Divisi game baru ${targetGame.name} diterbitkan untuk klub ${sourceTeam.display_name}`,
        metadata_jsonb: {
          source_team_profile_id: sourceTeam.id,
          team_group_id: clubGroupId,
          main_game_id: targetGame.id,
          division_label: resolvedDivisionLabel,
          esport_id: created.esport_id,
        },
      });
    } catch {
      // Non-blocking audit
    }

    try {
      await admin.from("notifications_queue").insert({
        account_id: sourceTeam.account_id,
        type: "team_division_created",
        status: "sent",
        sent_at: nowIso,
        payload_jsonb: {
          channel: "in_app",
          title: `Kartu Divisi ${targetGame.short_name || targetGame.name} Diterbitkan`,
          body: `Divisi ${targetGame.name} untuk ${sourceTeam.display_name} (${created.esport_id}) kini aktif dengan Kartu Marawa, roster, dan rating ESBR OVR independen.`,
          actionUrl: `/team/${created.slug}`,
          is_read: false,
          metadata: {
            profileId: created.id,
            slug: created.slug,
            esportId: created.esport_id,
            mainGameId: targetGame.id,
            teamGroupId: clubGroupId,
          },
        },
      });
    } catch {
      // Non-blocking notification
    }

    // 11. Revalidate seluruh halaman terkait
    revalidatePath("/me/card");
    revalidatePath("/me/ecosystem");
    revalidatePath(`/team/${created.slug}`);
    if (sourceTeam.slug) {
      revalidatePath(`/team/${sourceTeam.slug}`);
    }
    revalidatePath("/teams");
    revalidatePath("/explore");
    revalidatePath("/leaderboard");
    revalidatePath("/");

    return {
      ok: true,
      profile: {
        id: created.id,
        slug: created.slug,
        esportId: created.esport_id,
        mainGameId: targetGame.id,
        mainGameName: targetGame.name,
        mainGameShort: targetGame.short_name,
        divisionLabel: resolvedDivisionLabel,
      },
    };
  } catch (err: any) {
    return {
      ok: false,
      error: err?.message || "Terjadi kesalahan saat membuat divisi tim baru.",
    };
  }
}
