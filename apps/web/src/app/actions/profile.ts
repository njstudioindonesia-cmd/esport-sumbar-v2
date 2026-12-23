"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { EntityType, RarityTier } from "@/lib/supabase/database.types";
import {
  calculateCompletenessScore,
  calculateRarityTier,
  e164PhoneSchema,
  organizerAttributesSchema,
} from "@/lib/entities";
import { OFFICIAL_GAMES } from "@/data/games";
import { REGIONS } from "@esport-sumbar/contracts";
import {
  PERSONAL_ENTITY_TYPES,
  getProfileManagerRole,
} from "@/lib/services/managed-profiles";
import {
  requiresAdminApproval,
  sanitizeSafeUrl,
  isValidUuid,
} from "@/lib/security/hardening";

export interface ProfileSocialLinksInput {
  instagram?: string;
  tiktok?: string;
  youtube?: string;
  discord?: string;
  website?: string;
}

export interface CreateProfileInput {
  entityType: EntityType;
  displayName: string;
  ign?: string;
  regionId: string;
  regionCode: string;
  mainGameId?: string;
  roleName?: string;
  bio?: string;
  avatarUrl?: string;
  coverUrl?: string;
  birthDate?: string;
  termsAccepted?: boolean;
  eoClausesAccepted?: boolean;
  guardianConsent?: {
    guardianName: string;
    guardianContact: string;
    guardianRelationship?: string;
  };
  metadata?: Record<string, unknown>;
  visibility?: Record<string, boolean>;
}

export interface ProfileActionResult {
  success: boolean;
  message?: string;
  error?: string;
  profileId?: string;
  esportId?: string;
  slug?: string;
  approvalStatus?: "approved" | "pending_approval";
}

/**
 * H-09 PII Defense: Sensitive keys stripped from public profiles.attributes & metadata_jsonb
 */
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

function sanitizeSocialEntry(
  platform: keyof ProfileSocialLinksInput,
  raw: string | undefined
): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (platform === "website") {
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    return sanitizeSafeUrl(candidate, { allowRelative: false, requireHttps: false });
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return sanitizeSafeUrl(trimmed, { allowRelative: false, requireHttps: false });
  }

  // Reject scheme-like payloads (javascript:, data:, vbscript:)
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    return null;
  }

  const cleanHandle = trimmed
    .replace(/[\u0000-\u001F\u007F<>'"`]/g, "")
    .slice(0, 120)
    .trim();

  return cleanHandle || null;
}

function sanitizeSocialLinks(input?: ProfileSocialLinksInput): Record<string, string> {
  if (!input) return {};
  const result: Record<string, string> = {};
  const platforms: (keyof ProfileSocialLinksInput)[] = [
    "instagram",
    "tiktok",
    "youtube",
    "discord",
    "website",
  ];
  for (const platform of platforms) {
    const cleaned = sanitizeSocialEntry(platform, input[platform]);
    if (cleaned) {
      result[platform] = cleaned;
    }
  }
  return result;
}

export async function createProfileAction(input: CreateProfileInput): Promise<ProfileActionResult> {
  const cleanDisplayName = input.displayName?.trim();
  const cleanRegionId = input.regionId?.trim();

  // Validasi Input Sisi Server
  if (!cleanDisplayName || !cleanRegionId) {
    return { success: false, error: "Nama tampil dan domisili Kota/Kabupaten wajib diisi." };
  }

  if (cleanDisplayName.length > 100) {
    return { success: false, error: "Nama tampil tidak boleh melebihi 100 karakter." };
  }

  if (input.ign && input.ign.trim().length > 50) {
    return { success: false, error: "In-Game Name (IGN) tidak boleh melebihi 50 karakter." };
  }

  if (input.bio && input.bio.trim().length > 500) {
    return { success: false, error: "Bio profil tidak boleh melebihi 500 karakter." };
  }

  const needsApproval = requiresAdminApproval(input.entityType);
  const isOrganizer = input.entityType === "organizer";

  if (isOrganizer && (input.termsAccepted !== true || input.eoClausesAccepted !== true)) {
    return {
      success: false,
      error:
        "Anda wajib membaca dan mencentang seluruh 3 pernyataan persetujuan 6 pasal Syarat & Ketentuan Resmi Event Organizer ESPORT SUMBAR.",
    };
  }

  if (needsApproval && input.termsAccepted !== true) {
    return {
      success: false,
      error:
        "Anda wajib membaca dan menyetujui Syarat & Ketentuan Organisasi, Instansi, EO, atau Venue sebelum mendaftar.",
    };
  }

  // Validasi Ketat Anti-Fraud Khusus Event Organizer (Sisi Server)
  let validatedEoPrivate: {
    whatsappE164: string;
    contactEmail: string;
    secretariatAddress: string;
    managerName: string;
    managerRole: string;
  } | null = null;
  let validatedEoPublicAttrs: Record<string, unknown> | null = null;

  if (isOrganizer) {
    if (cleanDisplayName.length < 3) {
      return { success: false, error: "Nama Event Organizer wajib diisi minimal 3 karakter." };
    }

    const rawEoMeta = input.metadata || {};
    const eoPublicCheck = organizerAttributesSchema.safeParse({
      organization_type: rawEoMeta.organization_type,
      founded_year: Number(rawEoMeta.founded_year),
      coverage_area: rawEoMeta.coverage_area,
      focus_game: rawEoMeta.focus_game,
      manager_name: rawEoMeta.manager_name,
      manager_role: rawEoMeta.manager_role,
      portfolio_url: rawEoMeta.portfolio_url,
      experience_summary: rawEoMeta.experience_summary,
    });

    if (!eoPublicCheck.success) {
      const firstIssue = eoPublicCheck.error.issues[0];
      return {
        success: false,
        error: firstIssue?.message || "Data identitas Event Organizer belum lengkap atau tidak valid.",
      };
    }

    const waCheck = e164PhoneSchema.safeParse(String(rawEoMeta.official_contact || ""));
    if (!waCheck.success) {
      return {
        success: false,
        error:
          "Nomor WhatsApp aktif panitia resmi tidak valid (gunakan format 08... atau +628...).",
      };
    }

    const emailCheck = z
      .string()
      .trim()
      .email("Alamat email resmi EO atau panitia tidak valid.")
      .safeParse(String(rawEoMeta.official_email || ""));
    if (!emailCheck.success) {
      return {
        success: false,
        error: "Alamat email resmi EO atau panitia wajib diisi dengan format email yang valid.",
      };
    }

    const cleanAddress = String(rawEoMeta.secretariat_address || "")
      .replace(/<[^>]*>?/gm, "")
      .trim();
    if (cleanAddress.length < 10 || cleanAddress.length > 255) {
      return {
        success: false,
        error:
          "Alamat sekretariat atau basis operasional wajib diisi antara 10 hingga 255 karakter.",
      };
    }

    validatedEoPublicAttrs = eoPublicCheck.data;
    validatedEoPrivate = {
      whatsappE164: waCheck.data,
      contactEmail: emailCheck.data.toLowerCase(),
      secretariatAddress: cleanAddress,
      managerName: eoPublicCheck.data.manager_name,
      managerRole: eoPublicCheck.data.manager_role,
    };
  }

  const safeAvatarUrl = input.avatarUrl
    ? sanitizeSafeUrl(input.avatarUrl, { allowRelative: true })
    : null;
  if (input.avatarUrl && !safeAvatarUrl) {
    return { success: false, error: "URL foto profil atau logo tidak valid." };
  }

  const rawCoverInput =
    input.coverUrl ||
    (typeof input.metadata?.cover_url === "string" ? input.metadata.cover_url : undefined);
  const safeCoverUrl = rawCoverInput
    ? sanitizeSafeUrl(rawCoverInput, { allowRelative: true })
    : null;
  if (rawCoverInput && !safeCoverUrl) {
    return { success: false, error: "URL foto sampul tidak valid." };
  }

  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();

    let accountId = authData?.user?.id;
    if (!accountId) {
      const isPlaceholder = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").includes("placeholder");
      if (isPlaceholder) {
        accountId = "00000000-0000-0000-0000-000000000001";
      } else {
        return {
          success: false,
          error: "Akses ditolak: Anda harus masuk ke akun Anda terlebih dahulu untuk membuat profil.",
        };
      }
    }

    const isPersonalEntity = PERSONAL_ENTITY_TYPES.includes(input.entityType);
    if (accountId && !accountId.startsWith("00000000")) {
      const { data: accountData } = await supabase
        .from("accounts")
        .select("role")
        .eq("id", accountId)
        .maybeSingle();

      if (accountData?.role === "platform_admin") {
        return {
          success: false,
          error: "Akun administrator platform dilarang memiliki profil entitas.",
        };
      }

      if (isPersonalEntity) {
        const { data: existingPersonalRows } = await supabase
          .from("profiles")
          .select("id, esport_id, entity_type")
          .eq("account_id", accountId)
          .in("entity_type", ["player", "coach"])
          .eq("is_published", true)
          .limit(1);

        const existingPersonal = existingPersonalRows?.[0];
        if (existingPersonal) {
          return {
            success: false,
            error:
              "Akun Anda sudah memiliki profil pribadi (Atlet/Pelatih). Untuk mendaftarkan Tim, Komunitas, Venue, Kampus, Sekolah, atau EO, pilih tipe entitas organisasi.",
            profileId: existingPersonal.id,
            esportId: existingPersonal.esport_id,
          };
        }
      }

      // Bersihkan draf belum terbit lama dengan entity_type sama
      try {
        await supabase
          .from("profiles")
          .delete()
          .eq("account_id", accountId)
          .eq("entity_type", input.entityType)
          .eq("is_published", false);
      } catch {
        // Non-blocking
      }
    }

    // 1. Validasi perlindungan anak < 18 tahun (UU PDP) - tolak tanggal masa depan
    if (input.birthDate) {
      const birth = new Date(input.birthDate);
      if (Number.isNaN(birth.getTime()) || birth.getTime() > Date.now()) {
        return {
          success: false,
          error: "Tanggal lahir tidak valid.",
        };
      }
      const today = new Date();
      let age = today.getUTCFullYear() - birth.getUTCFullYear();
      const monthDiff = today.getUTCMonth() - birth.getUTCMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getUTCDate() < birth.getUTCDate())) {
        age--;
      }

      if (age < 18) {
        if (
          !input.guardianConsent ||
          !input.guardianConsent.guardianName?.trim() ||
          !input.guardianConsent.guardianContact?.trim()
        ) {
          return {
            success: false,
            error:
              "Pendaftaran atlet di bawah 18 tahun wajib menyertakan nama dan kontak orang tua atau wali.",
          };
        }

        await supabase.from("guardian_consents").insert({
          account_id: accountId,
          guardian_name: input.guardianConsent.guardianName.trim().slice(0, 150),
          guardian_contact: input.guardianConsent.guardianContact.trim().slice(0, 100),
          guardian_relationship: (
            input.guardianConsent.guardianRelationship || "Orang Tua / Wali"
          ).slice(0, 50),
          consent_version: "v1.0-2026",
          consented_at: new Date().toISOString(),
        });
      }
    }

    // 2. Generator ESPORT ID Unik via RPC Database atau Standar Formula
    const typeCodeMap: Record<string, string> = {
      player: "PL",
      coach: "CO",
      team: "TM",
      community: "CM",
      venue: "VN",
      campus: "CP",
      school: "SC",
      organizer: "EO",
    };

    let esportId: string;
    try {
      const { data: rpcId } = await supabase.rpc("generate_esport_id" as any, {
        p_region_id: cleanRegionId,
        p_entity_type: input.entityType,
      });
      if (rpcId && typeof rpcId === "string") {
        esportId = rpcId;
      } else {
        const typeCode = typeCodeMap[input.entityType] || "ID";
        const randomDigits = Math.floor(100000 + Math.random() * 900000);
        esportId = `ESB-${(input.regionCode || "SB").toUpperCase()}-${typeCode}-${randomDigits}`;
      }
    } catch {
      const typeCode = typeCodeMap[input.entityType] || "ID";
      const randomDigits = Math.floor(100000 + Math.random() * 900000);
      esportId = `ESB-${(input.regionCode || "SB").toUpperCase()}-${typeCode}-${randomDigits}`;
    }

    // 3. Generator Slug Ramah URL
    const cleanName = (input.ign || cleanDisplayName)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const slug = `${cleanName || "profil"}-${Math.floor(1000 + Math.random() * 9000)}`;

    // 4. Resolusi Game Utama yang Akurat
    let resolvedMainGameId = input.mainGameId || null;
    const rawMeta = {
      ...(input.metadata || {}),
      ...(validatedEoPublicAttrs || {}),
    };

    if (isOrganizer) {
      const focusGameVal = String(rawMeta.focus_game || "multi").trim();
      if (!focusGameVal || focusGameVal.toLowerCase() === "multi") {
        resolvedMainGameId = null;
        delete rawMeta.game_id;
      } else {
        const matchedEoGame = OFFICIAL_GAMES.find(
          (g) =>
            g.id === focusGameVal ||
            g.slug === focusGameVal ||
            g.name.toLowerCase() === focusGameVal.toLowerCase() ||
            g.shortName.toLowerCase() === focusGameVal.toLowerCase()
        );
        if (matchedEoGame) {
          resolvedMainGameId = matchedEoGame.id;
          rawMeta.game_id = matchedEoGame.id;
          rawMeta.focus_game = matchedEoGame.id;
        } else {
          resolvedMainGameId = null;
        }
      }
    } else if (
      !resolvedMainGameId ||
      resolvedMainGameId === "game-hok" ||
      input.entityType === "team" ||
      input.entityType === "community" ||
      input.entityType === "campus" ||
      input.entityType === "school"
    ) {
      if (rawMeta.game_division) {
        const div = String(rawMeta.game_division).trim().toLowerCase();
        const matched = OFFICIAL_GAMES.find(
          (g) =>
            g.name.toLowerCase() === div ||
            g.id.toLowerCase() === div ||
            g.slug.toLowerCase() === div ||
            g.shortName.toLowerCase() === div
        );
        if (matched) {
          resolvedMainGameId = matched.id;
          rawMeta.game_id = matched.id;
        }
      } else if (rawMeta.primary_game) {
        const pGame = String(rawMeta.primary_game).trim().toLowerCase();
        const matched = OFFICIAL_GAMES.find(
          (g) =>
            g.name.toLowerCase() === pGame ||
            g.id.toLowerCase() === pGame ||
            g.slug.toLowerCase() === pGame ||
            g.shortName.toLowerCase() === pGame
        );
        if (matched) {
          resolvedMainGameId = matched.id;
          rawMeta.game_id = matched.id;
        }
      } else if (Array.isArray(rawMeta.game_focus) && rawMeta.game_focus.length > 0) {
        const fId = String(rawMeta.game_focus[0]).trim().toLowerCase();
        const matched = OFFICIAL_GAMES.find(
          (g) =>
            g.id.toLowerCase() === fId ||
            g.slug.toLowerCase() === fId ||
            g.name.toLowerCase() === fId ||
            g.shortName.toLowerCase() === fId
        );
        if (matched) {
          resolvedMainGameId = matched.id;
          rawMeta.game_id = matched.id;
        }
      } else if (Array.isArray(rawMeta.coached_games) && rawMeta.coached_games.length > 0) {
        const cId = String(rawMeta.coached_games[0]).trim().toLowerCase();
        const matched = OFFICIAL_GAMES.find(
          (g) =>
            g.id.toLowerCase() === cId ||
            g.slug.toLowerCase() === cId ||
            g.name.toLowerCase() === cId ||
            g.shortName.toLowerCase() === cId
        );
        if (matched) {
          resolvedMainGameId = matched.id;
          rawMeta.game_id = matched.id;
        }
      } else if (rawMeta.game_id) {
        const gId = String(rawMeta.game_id).trim();
        const matched = OFFICIAL_GAMES.find((g) => g.id === gId || g.slug === gId);
        if (matched) {
          resolvedMainGameId = matched.id;
        }
      } else if (
        Array.isArray(rawMeta.game_specialization) &&
        rawMeta.game_specialization.length > 0
      ) {
        const sId = String(rawMeta.game_specialization[0]).trim();
        const matched = OFFICIAL_GAMES.find((g) => g.id === sId || g.slug === sId);
        if (matched) {
          resolvedMainGameId = matched.id;
        }
      }
    }

    // Kalkulasi kelengkapan & rarity tier profil
    const completeness = calculateCompletenessScore(
      input.entityType,
      {
        display_name: cleanDisplayName,
        region_id: cleanRegionId,
        avatar_url: safeAvatarUrl || undefined,
        bio: input.bio,
        main_game_id: resolvedMainGameId || undefined,
      },
      rawMeta
    );

    // Aturan Kemurnian Rating V10: Player baru selalu mulai dari rookie (OVR 58 Provisional) sampai bertanding di event rated.
    const rarityTier: RarityTier =
      input.entityType === "player"
        ? "rookie"
        : calculateRarityTier({
            completenessScore: completeness,
            confirmedRelationsCount: 0,
            validatedAchievementsCount: 0,
          });

    // 5. Sanitasi atribut publik (H-09: Keluarkan seluruh PII sebelum simpan ke profiles)
    const publicAttributes = stripSensitiveAttributes(rawMeta);
    if (safeCoverUrl) {
      publicAttributes.cover_url = safeCoverUrl;
    } else {
      delete publicAttributes.cover_url;
    }

    const approvalStatus: "approved" | "pending_approval" = needsApproval
      ? "pending_approval"
      : "approved";
    const nowIso = new Date().toISOString();
    const termsVersion = isOrganizer
      ? "v12-eo-strict-2026"
      : needsApproval
      ? "v6-org-2026"
      : "v1.0-2026";

    const baseInsertPayload: Record<string, any> = {
      account_id: accountId,
      entity_type: input.entityType,
      esport_id: esportId,
      slug,
      display_name: cleanDisplayName,
      ign: input.ign?.trim() || null,
      region_id: cleanRegionId,
      main_game_id: resolvedMainGameId || null,
      role_name: input.roleName || null,
      avatar_url: safeAvatarUrl,
      avatar_path: safeAvatarUrl,
      cover_path: safeCoverUrl,
      bio: input.bio?.trim() || null,
      attributes: publicAttributes,
      metadata_jsonb: publicAttributes,
      visibility_jsonb: input.visibility || {
        email: false,
        phone: false,
        realName: false,
        history: true,
        achievements: true,
      },
      verification_status: "unverified",
      rarity_tier: rarityTier,
      completeness_score: completeness,
      is_published: true,
    };

    const v6InsertPayload: Record<string, any> = {
      ...baseInsertPayload,
      cover_url: safeCoverUrl,
      approval_status: approvalStatus,
      terms_accepted_at: nowIso,
      terms_version: termsVersion,
    };

    let { data: profileRecord, error: profileError } = await (supabase.from("profiles") as any)
      .insert(v6InsertPayload)
      .select("id, esport_id, slug")
      .single();

    if (
      profileError &&
      (profileError.code === "42703" ||
        profileError.code === "PGRST204" ||
        String(profileError.message || "").includes("approval_status") ||
        String(profileError.message || "").includes("cover_url"))
    ) {
      // Pertahankan approval_status, terms_accepted_at, dan terms_version bila kolom tersedia (hilangkan hanya cover_url terlebih dahulu)
      const fallbackWithTerms: Record<string, any> = {
        ...baseInsertPayload,
        approval_status: approvalStatus,
        terms_accepted_at: nowIso,
        terms_version: termsVersion,
      };
      const retryWithTerms = await (supabase.from("profiles") as any)
        .insert(fallbackWithTerms)
        .select("id, esport_id, slug")
        .single();

      if (!retryWithTerms.error) {
        profileRecord = retryWithTerms.data;
        profileError = null;
      } else {
        const retryBare = await (supabase.from("profiles") as any)
          .insert(baseInsertPayload)
          .select("id, esport_id, slug")
          .single();
        profileRecord = retryBare.data;
        profileError = retryBare.error;
      }
    }

    if (profileError) {
      if ((profileError as any).code === "23505" && !isPersonalEntity) {
        return {
          success: false,
          error:
            "Basis data masih membatasi 1 profil per akun. Jalankan migrasi SQL terbaru agar satu akun dapat mengelola profil organisasi.",
        };
      }
      return { success: false, error: profileError.message };
    }

    // 5b. Daftarkan pembuat sebagai owner di tabel profile_managers
    try {
      const admin = createAdminClient();
      await (admin as any).from("profile_managers").upsert(
        {
          profile_id: profileRecord.id,
          account_id: accountId,
          role: "owner",
        },
        { onConflict: "profile_id,account_id" }
      );
    } catch {
      // Ignored if profile_managers not yet migrated
    }

    // 6. Simpan data pribadi & kontak ke profile_private (Perlindungan Data Pribadi)
    try {
      await supabase.from("profile_private").upsert(
        {
          profile_id: profileRecord.id,
          account_id: accountId,
          full_name: (rawMeta.full_name as string) || cleanDisplayName,
          whatsapp_e164:
            validatedEoPrivate?.whatsappE164 ||
            (rawMeta.official_contact as string) ||
            (rawMeta.whatsapp as string) ||
            (rawMeta.whatsapp_e164 as string) ||
            (rawMeta.official_whatsapp as string) ||
            (rawMeta.advisor_whatsapp as string) ||
            (rawMeta.phone as string) ||
            null,
          contact_email:
            validatedEoPrivate?.contactEmail ||
            (rawMeta.official_email as string) ||
            (rawMeta.email as string) ||
            (rawMeta.contact_email as string) ||
            (rawMeta.team_email as string) ||
            (rawMeta.business_email as string) ||
            null,
          birth_date: input.birthDate || null,
          gender: (rawMeta.gender as any) || null,
          address_street:
            validatedEoPrivate?.secretariatAddress ||
            (rawMeta.secretariat_address as string) ||
            (rawMeta.address_street as string) ||
            (rawMeta.address as string) ||
            null,
          kecamatan: (rawMeta.kecamatan as string) || null,
          nagari_kelurahan: (rawMeta.nagari_kelurahan as string) || null,
          game_account_id: (rawMeta.game_account_id as string) || null,
          game_server: (rawMeta.game_server as string) || null,
          guardian_name: input.guardianConsent?.guardianName || null,
          guardian_whatsapp: input.guardianConsent?.guardianContact || null,
          guardian_relationship: input.guardianConsent?.guardianRelationship || null,
          rate_note: (rawMeta.rate_note as string) || null,
          manager_name:
            validatedEoPrivate?.managerName || (rawMeta.manager_name as string) || null,
          manager_role:
            validatedEoPrivate?.managerRole || (rawMeta.manager_role as string) || null,
          manager_whatsapp:
            validatedEoPrivate?.whatsappE164 ||
            (rawMeta.manager_whatsapp as string) ||
            (rawMeta.official_contact as string) ||
            null,
        },
        { onConflict: "profile_id" }
      );
    } catch {
      // Non-blocking if profile_private table is not migrated yet
    }

    // 7. Catat persetujuan syarat & ketentuan ke tabel consents
    try {
      if (isOrganizer) {
        const { error: eoConsentErr } = await (supabase.from("consents") as any).insert([
          {
            account_id: accountId,
            type: "eo_terms_of_service",
            version: termsVersion,
          },
          {
            account_id: accountId,
            type: "privacy_policy",
            version: "v1.0-2026",
          },
        ]);

        if (eoConsentErr) {
          // Fallback anggun bila constraint enum consents pada migrasi V12 belum dijalankan
          await supabase.from("consents").insert([
            {
              account_id: accountId,
              type: "terms_of_service",
              version: termsVersion,
            },
            {
              account_id: accountId,
              type: "privacy_policy",
              version: "v1.0-2026",
            },
          ]);
        }
      } else {
        await supabase.from("consents").insert([
          {
            account_id: accountId,
            type: "terms_of_service",
            version: termsVersion,
          },
          {
            account_id: accountId,
            type: "privacy_policy",
            version: "v1.0-2026",
          },
        ]);
      }
    } catch {
      // Ignored if table not ready
    }

    revalidatePath("/");
    revalidatePath("/me");
    revalidatePath("/me/card");
    revalidatePath("/me/cards");
    revalidatePath("/me/edit");
    revalidatePath("/me/ecosystem");
    revalidatePath("/me/venue");
    revalidatePath("/me/organizer");
    revalidatePath("/explore");
    revalidatePath(`/${input.entityType}/${profileRecord.slug}`);

    return {
      success: true,
      message: needsApproval
        ? "Pendaftaran organisasi diterima dan sedang menunggu persetujuan Admin ESPORT SUMBAR."
        : "Profil dan Kartu Digital ESPORT ID berhasil diterbitkan!",
      profileId: profileRecord.id,
      esportId: profileRecord.esport_id,
      slug: profileRecord.slug,
      approvalStatus,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Terjadi kesalahan pembuatan profil";
    return { success: false, error: errorMsg };
  }
}

export async function updatePrivacySettingsAction(
  profileId: string,
  visibility: Record<string, boolean>
): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();

    if (!authData?.user?.id) {
      return { success: false, error: "Akses ditolak: Anda harus masuk ke akun Anda." };
    }

    if (!isValidUuid(profileId)) {
      return { success: false, error: "Identitas profil tidak valid." };
    }

    const managerRole = await getProfileManagerRole(authData.user.id, profileId);
    if (!managerRole) {
      return { success: false, error: "Akses ditolak: Anda bukan pemilik atau pengurus profil ini." };
    }

    const admin = createAdminClient();
    const { data: targetMeta } = await admin
      .from("profiles")
      .select("entity_type, slug, attributes")
      .eq("id", profileId)
      .maybeSingle();

    const mergedAttrs = stripSensitiveAttributes({
      ...((targetMeta?.attributes as Record<string, unknown>) || {}),
      hide_contact: visibility.hide_contact ?? !(visibility.email || visibility.phone),
      hide_exact_location: visibility.hide_exact_location ?? true,
      allow_search_indexing: visibility.allow_search_indexing ?? true,
    });

    const { error } = await admin
      .from("profiles")
      .update({
        visibility_jsonb: visibility as any,
        attributes: mergedAttrs as any,
        updated_at: new Date().toISOString(),
      })
      .eq("id", profileId);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath("/me/privacy");
    if (targetMeta?.entity_type && targetMeta?.slug) {
      revalidatePath(`/${targetMeta.entity_type}/${targetMeta.slug}`);
    }
    return { success: true, message: "Pengaturan privasi data berhasil diperbarui." };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal memperbarui pengaturan privasi";
    return { success: false, error: errorMsg };
  }
}

/**
 * Menyimpan draf profil sementara ke basis data
 */
export async function saveProfileDraftAction(
  input: Partial<CreateProfileInput>
): Promise<{ success: boolean; draftId?: string; error?: string }> {
  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();

    let accountId = authData?.user?.id;
    const isPlaceholder = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").includes("placeholder");

    if (!accountId) {
      if (isPlaceholder) {
        accountId = "00000000-0000-0000-0000-000000000001";
      } else {
        return { success: false, error: "Akses ditolak: Masuk untuk menyimpan draf." };
      }
    }

    const cleanDisplayName = input.displayName?.trim() || "Draf Profil Baru";
    const cleanRegionId = input.regionId || "reg-pdg-01";
    const entityType = input.entityType || "player";
    const draftSlug = `draft-${accountId?.slice(0, 8) || "user"}-${Date.now()}`;
    const safeAttrs = stripSensitiveAttributes((input.metadata || {}) as Record<string, unknown>);

    const { data: draftRecord, error } = await supabase
      .from("profiles")
      .upsert(
        {
          account_id: accountId,
          entity_type: entityType,
          slug: draftSlug,
          display_name: cleanDisplayName,
          region_id: cleanRegionId,
          ign: input.ign?.trim() || null,
          main_game_id: input.mainGameId || null,
          role_name: input.roleName || null,
          avatar_url: input.avatarUrl ? sanitizeSafeUrl(input.avatarUrl, { allowRelative: true }) : null,
          bio: input.bio?.trim() || null,
          attributes: safeAttrs as any,
          metadata_jsonb: safeAttrs as any,
          visibility_jsonb: (input.visibility || {}) as any,
          verification_status: "unverified",
          is_published: false,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      )
      .select("id")
      .single();

    if (error && !isPlaceholder) {
      return { success: false, error: error.message };
    }

    return { success: true, draftId: draftRecord?.id };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal menyimpan draf";
    return { success: false, error: errorMsg };
  }
}

/**
 * Server Action: Perbarui Profil Eksisting (V6 Studio Support: Cover, Avatar Sync, Tagline, Socials)
 * Menerapkan aturan verifikasi ulang otomatis bila field kunci diubah.
 */
export async function updateProfileAction(
  profileId: string,
  input: {
    displayName: string;
    ign?: string;
    bio?: string;
    tagline?: string;
    roleName?: string;
    avatarUrl?: string;
    coverUrl?: string;
    socialLinks?: ProfileSocialLinksInput;
    metadata?: Record<string, unknown>;
  }
): Promise<{ success: boolean; message?: string; error?: string; reVerifyRequired?: boolean }> {
  try {
    const cleanDisplayName = input.displayName?.trim();
    if (!cleanDisplayName) {
      return { success: false, error: "Nama tampilan profil wajib diisi." };
    }
    if (cleanDisplayName.length > 100) {
      return { success: false, error: "Nama tampilan tidak boleh melebihi 100 karakter." };
    }
    if (input.bio && input.bio.trim().length > 500) {
      return { success: false, error: "Bio profil tidak boleh melebihi 500 karakter." };
    }

    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData?.user?.id;

    if (!userId) {
      return { success: false, error: "Akses ditolak: Anda harus masuk ke akun Anda." };
    }

    if (!isValidUuid(profileId)) {
      return { success: false, error: "Identitas profil tidak valid." };
    }

    // 1. Validasi kepemilikan atau hak Co-Manager
    const managerRole = await getProfileManagerRole(userId, profileId);
    if (!managerRole) {
      return { success: false, error: "Akses ditolak: Anda bukan pemilik atau pengurus profil ini." };
    }

    const admin = createAdminClient();
    const { data: existing, error: fetchErr } = await admin
      .from("profiles")
      .select(
        "id, account_id, entity_type, slug, region_id, display_name, ign, verification_status, attributes"
      )
      .eq("id", profileId)
      .single();

    if (fetchErr || !existing) {
      return { success: false, error: "Profil tidak ditemukan." };
    }

    // Validasi URL gambar jika diberikan
    let resolvedAvatar: string | null | undefined = undefined;
    if (input.avatarUrl !== undefined) {
      const trimmedAv = input.avatarUrl.trim();
      if (!trimmedAv) {
        resolvedAvatar = null;
      } else {
        const safeAv = sanitizeSafeUrl(trimmedAv, { allowRelative: true });
        if (!safeAv) {
          return { success: false, error: "URL foto profil atau logo tidak valid." };
        }
        resolvedAvatar = safeAv;
      }
    }

    let resolvedCover: string | null | undefined = undefined;
    if (input.coverUrl !== undefined) {
      const trimmedCov = input.coverUrl.trim();
      if (!trimmedCov) {
        resolvedCover = null;
      } else {
        const safeCov = sanitizeSafeUrl(trimmedCov, { allowRelative: true });
        if (!safeCov) {
          return { success: false, error: "URL foto sampul tidak valid." };
        }
        resolvedCover = safeCov;
      }
    }

    // 2. Cek apakah field identitas kunci diubah saat sudah verified
    const keyFieldChanged =
      existing.display_name !== cleanDisplayName ||
      (existing.ign || "") !== (input.ign?.trim() || "");

    const wasVerified = existing.verification_status === "verified";
    let newStatus = existing.verification_status;
    let reVerifyRequired = false;

    if (wasVerified && keyFieldChanged) {
      newStatus = "submitted";
      reVerifyRequired = true;

      try {
        await admin.from("audit_logs").insert({
          actor_account_id: userId,
          actor_role: "user",
          action: "PROFILE_KEY_FIELD_MODIFIED",
          target_type: "profiles",
          target_id: profileId,
          region_id: null,
          previous_status: existing.verification_status,
          new_status: "submitted",
          reason:
            "Perubahan nama atau IGN pada profil terverifikasi memicu verifikasi ulang otomatis.",
          metadata_jsonb: {
            old_name: existing.display_name,
            new_name: cleanDisplayName,
            old_ign: existing.ign,
            new_ign: input.ign?.trim(),
          },
        });
      } catch {
        // Non-blocking audit
      }
    }

    // 3. Pisahkan atribut publik vs data privat (H-09)
    const rawMeta = { ...(input.metadata || {}) };
    const publicAttrs: Record<string, unknown> = stripSensitiveAttributes({
      ...((existing.attributes as Record<string, unknown>) || {}),
      ...rawMeta,
    });

    if (input.tagline !== undefined) {
      const cleanTagline = input.tagline.trim().slice(0, 140);
      if (cleanTagline) {
        publicAttrs.tagline = cleanTagline;
      } else {
        delete publicAttrs.tagline;
      }
    }

    if (resolvedCover !== undefined) {
      if (resolvedCover) {
        publicAttrs.cover_url = resolvedCover;
      } else {
        delete publicAttrs.cover_url;
      }
    }

    let cleanSocialLinks: Record<string, string> | undefined = undefined;
    if (input.socialLinks !== undefined) {
      cleanSocialLinks = sanitizeSocialLinks(input.socialLinks);
      publicAttrs.social_media = cleanSocialLinks;
    }

    // Resolusi game bila ada perubahan di metadata
    let updatedGameId: string | undefined = undefined;
    if (rawMeta.game_division) {
      const div = String(rawMeta.game_division).trim().toLowerCase();
      const matched = OFFICIAL_GAMES.find(
        (g) =>
          g.name.toLowerCase() === div ||
          g.id.toLowerCase() === div ||
          g.slug.toLowerCase() === div ||
          g.shortName.toLowerCase() === div
      );
      if (matched) {
        updatedGameId = matched.id;
        publicAttrs.game_id = matched.id;
      }
    } else if (rawMeta.primary_game) {
      const pGame = String(rawMeta.primary_game).trim().toLowerCase();
      const matched = OFFICIAL_GAMES.find(
        (g) =>
          g.name.toLowerCase() === pGame ||
          g.id.toLowerCase() === pGame ||
          g.slug.toLowerCase() === pGame ||
          g.shortName.toLowerCase() === pGame
      );
      if (matched) {
        updatedGameId = matched.id;
        publicAttrs.game_id = matched.id;
      }
    } else if (Array.isArray(rawMeta.game_focus) && rawMeta.game_focus.length > 0) {
      const fId = String(rawMeta.game_focus[0]).trim().toLowerCase();
      const matched = OFFICIAL_GAMES.find(
        (g) =>
          g.id.toLowerCase() === fId ||
          g.slug.toLowerCase() === fId ||
          g.name.toLowerCase() === fId ||
          g.shortName.toLowerCase() === fId
      );
      if (matched) {
        updatedGameId = matched.id;
        publicAttrs.game_id = matched.id;
      }
    } else if (Array.isArray(rawMeta.coached_games) && rawMeta.coached_games.length > 0) {
      const cId = String(rawMeta.coached_games[0]).trim().toLowerCase();
      const matched = OFFICIAL_GAMES.find(
        (g) =>
          g.id.toLowerCase() === cId ||
          g.slug.toLowerCase() === cId ||
          g.name.toLowerCase() === cId ||
          g.shortName.toLowerCase() === cId
      );
      if (matched) {
        updatedGameId = matched.id;
        publicAttrs.game_id = matched.id;
      }
    } else if (rawMeta.game_id) {
      const gId = String(rawMeta.game_id).trim();
      const matched = OFFICIAL_GAMES.find((g) => g.id === gId || g.slug === gId);
      if (matched) updatedGameId = matched.id;
    }

    // 4. Update tabel profiles (sinkronkan avatar_url + avatar_path serta cover_url + cover_path)
    const profileUpdates: Record<string, any> = {
      display_name: cleanDisplayName,
      ign: input.ign?.trim() || null,
      bio: input.bio?.trim() || null,
      role_name: input.roleName?.trim() || null,
      attributes: publicAttrs,
      metadata_jsonb: publicAttrs,
      verification_status: newStatus,
      updated_at: new Date().toISOString(),
    };

    if (resolvedAvatar !== undefined) {
      profileUpdates.avatar_url = resolvedAvatar;
      profileUpdates.avatar_path = resolvedAvatar;
    }

    if (resolvedCover !== undefined) {
      profileUpdates.cover_url = resolvedCover;
      profileUpdates.cover_path = resolvedCover;
    }

    if (cleanSocialLinks !== undefined) {
      profileUpdates.social_links_jsonb = cleanSocialLinks;
    }

    if (updatedGameId) {
      profileUpdates.main_game_id = updatedGameId;
    }

    // Resolusi perubahan domisili region_id dari region_code
    if (rawMeta.region_code) {
      const rCode = String(rawMeta.region_code).trim().toUpperCase();
      const matchedRegion = REGIONS.find((r) => r.code.toUpperCase() === rCode);
      if (matchedRegion) {
        const { data: dbRegion } = await admin
          .from("regions")
          .select("id")
          .eq("code", matchedRegion.code)
          .maybeSingle();
        if (dbRegion?.id) {
          profileUpdates.region_id = dbRegion.id;
        }
      }
    }

    let { error: updateErr } = await (admin.from("profiles") as any)
      .update(profileUpdates)
      .eq("id", profileId);

    if (
      updateErr &&
      (updateErr.code === "42703" ||
        updateErr.code === "PGRST204" ||
        String(updateErr.message || "").includes("cover_url") ||
        String(updateErr.message || "").includes("social_links_jsonb"))
    ) {
      const legacyUpdates = { ...profileUpdates };
      delete legacyUpdates.cover_url;
      delete legacyUpdates.social_links_jsonb;
      const retry = await (admin.from("profiles") as any)
        .update(legacyUpdates)
        .eq("id", profileId);
      updateErr = retry.error;
    }

    if (updateErr) {
      return { success: false, error: updateErr.message };
    }

    // 5. Update tabel profile_private jika ada data kontak privat yang dikirim
    try {
      await admin.from("profile_private").upsert(
        {
          profile_id: profileId,
          account_id: existing.account_id,
          full_name: (rawMeta.full_name as string) || cleanDisplayName,
          whatsapp_e164:
            (rawMeta.official_contact as string) ||
            (rawMeta.whatsapp as string) ||
            (rawMeta.whatsapp_e164 as string) ||
            (rawMeta.phone as string) ||
            null,
          contact_email:
            (rawMeta.official_email as string) ||
            (rawMeta.email as string) ||
            (rawMeta.contact_email as string) ||
            null,
          address_street:
            (rawMeta.secretariat_address as string) ||
            (rawMeta.address_street as string) ||
            null,
          kecamatan: (rawMeta.kecamatan as string) || null,
          nagari_kelurahan: (rawMeta.nagari_kelurahan as string) || null,
          game_account_id: (rawMeta.game_account_id as string) || null,
          game_server: (rawMeta.game_server as string) || null,
          rate_note: (rawMeta.rate_note as string) || null,
          manager_name: (rawMeta.manager_name as string) || null,
          manager_role: (rawMeta.manager_role as string) || null,
          manager_whatsapp:
            (rawMeta.manager_whatsapp as string) ||
            (rawMeta.official_contact as string) ||
            null,
        },
        { onConflict: "profile_id" }
      );
    } catch {
      // Non-blocking if profile_private table is not migrated yet
    }

    revalidatePath("/");
    revalidatePath("/me");
    revalidatePath("/me/card");
    revalidatePath("/me/cards");
    revalidatePath("/me/edit");
    revalidatePath("/me/ecosystem");
    revalidatePath("/me/venue");
    revalidatePath("/me/organizer");
    revalidatePath("/explore");
    revalidatePath(`/profile/${existing.slug}`);
    revalidatePath(`/${existing.entity_type}/${existing.slug}`);

    return {
      success: true,
      message: reVerifyRequired
        ? "Perubahan berhasil disimpan. Karena nama atau IGN diubah, status verifikasi dialihkan ke peninjauan ulang."
        : "Profil berhasil diperbarui!",
      reVerifyRequired,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal memperbarui profil";
    return { success: false, error: errorMsg };
  }
}
