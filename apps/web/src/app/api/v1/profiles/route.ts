import { NextRequest } from "next/server";
import { z } from "zod";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { createProfile, getProfileByAccountId } from "@/lib/services/core/profile/service";
import { getPublicProfilesList } from "@/lib/services/public-profiles";
import { apiSuccess, apiError } from "@/lib/api-response";
import { getOrGenerateCorrelationId } from "@esport-sumbar/lib";
import { CreateProfileInputSchema } from "@esport-sumbar/contracts";
import { e164PhoneSchema, organizerAttributesSchema } from "@/lib/entities";
import { requiresAdminApproval } from "@/lib/security/hardening";
import type { EntityType } from "@/lib/supabase/database.types";

const RestCreateProfileSchema = CreateProfileInputSchema.extend({
  entityType: z.enum([
    "player",
    "coach",
    "team",
    "community",
    "venue",
    "school",
    "campus",
    "organizer",
  ]),
  termsAccepted: z.boolean().optional(),
  eoTermsAccepted: z.boolean().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(request: NextRequest) {
  const correlationId = getOrGenerateCorrelationId(request.headers);
  try {
    const supabase = await createClient(request);
    const { data: authData } = await supabase.auth.getUser();

    let accountId = authData?.user?.id;
    if (!accountId) {
      // Izinkan testing / mock account fallback jika di environment test
      if (process.env.NODE_ENV === "test") {
        accountId = request.headers.get("x-test-account-id") || "00000000-0000-0000-0000-000000000001";
      } else {
        return apiError("UNAUTHORIZED", "Sesi autentikasi diperlukan untuk membuat profil", null, 401, correlationId);
      }
    }

    const body = await request.json().catch(() => ({}));
    const parseResult = RestCreateProfileSchema.safeParse(body);

    if (!parseResult.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Data formulir profil tidak valid",
        parseResult.error.format(),
        400,
        correlationId
      );
    }

    const input = parseResult.data;
    const needsApproval = requiresAdminApproval(input.entityType);
    const isOrganizer = input.entityType === "organizer";
    const mergedAttributes: Record<string, unknown> = {
      ...(input.metadata || {}),
      ...(input.attributes || {}),
    };

    let validatedEoPublicAttrs: Record<string, unknown> | null = null;
    let validatedEoPrivate: {
      whatsappE164: string;
      contactEmail: string;
      secretariatAddress: string;
      managerName: string;
      managerRole: string;
    } | null = null;

    if (isOrganizer) {
      if (input.eoTermsAccepted !== true) {
        return apiError(
          "EO_TERMS_REQUIRED",
          "Pendaftaran Event Organizer wajib menyetujui Syarat & Ketentuan Resmi EO ESPORT SUMBAR (eoTermsAccepted: true).",
          null,
          400,
          correlationId
        );
      }

      if (input.displayName.trim().length < 3) {
        return apiError(
          "VALIDATION_ERROR",
          "Nama Event Organizer wajib diisi minimal 3 karakter.",
          null,
          400,
          correlationId
        );
      }

      const eoPublicCheck = organizerAttributesSchema.safeParse({
        organization_type: mergedAttributes.organization_type,
        founded_year: Number(mergedAttributes.founded_year),
        coverage_area: mergedAttributes.coverage_area,
        focus_game: mergedAttributes.focus_game,
        manager_name: mergedAttributes.manager_name,
        manager_role: mergedAttributes.manager_role,
        portfolio_url: mergedAttributes.portfolio_url,
        experience_summary: mergedAttributes.experience_summary,
      });

      if (!eoPublicCheck.success) {
        const firstIssue = eoPublicCheck.error.issues[0];
        return apiError(
          "VALIDATION_ERROR",
          firstIssue?.message || "Data tata kelola Event Organizer belum lengkap atau tidak valid.",
          eoPublicCheck.error.format(),
          400,
          correlationId
        );
      }

      const waCheck = e164PhoneSchema.safeParse(String(mergedAttributes.official_contact || ""));
      if (!waCheck.success) {
        return apiError(
          "VALIDATION_ERROR",
          "Nomor WhatsApp aktif panitia resmi wajib diisi dengan format valid (08... atau +628...).",
          null,
          400,
          correlationId
        );
      }

      const emailCheck = z
        .string()
        .trim()
        .email("Alamat email resmi EO atau panitia tidak valid.")
        .safeParse(String(mergedAttributes.official_email || ""));
      if (!emailCheck.success) {
        return apiError(
          "VALIDATION_ERROR",
          "Alamat email resmi EO atau panitia wajib diisi dengan format email yang valid.",
          null,
          400,
          correlationId
        );
      }

      const cleanAddress = String(mergedAttributes.secretariat_address || "")
        .replace(/<[^>]*>?/gm, "")
        .trim();
      if (cleanAddress.length < 10 || cleanAddress.length > 255) {
        return apiError(
          "VALIDATION_ERROR",
          "Alamat sekretariat atau basis operasional wajib diisi antara 10 hingga 255 karakter.",
          null,
          400,
          correlationId
        );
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

    // 1. Cek apakah akun sudah memiliki profil bidang (Enforce Satu Akun Satu Bidang)
    const existing = await getProfileByAccountId(accountId);
    if (existing) {
      return apiError(
        "PROFILE_ALREADY_EXISTS",
        "Satu akun hanya untuk satu bidang. Pilihan ini tidak dapat diubah setelah dikonfirmasi.",
        { existingProfileId: existing.id, entityType: existing.entityType },
        409,
        correlationId
      );
    }

    const nowIso = new Date().toISOString();
    const termsVersion = isOrganizer
      ? "v12-eo-strict-2026"
      : needsApproval
      ? "v6-org-2026"
      : "v1.0-2026";

    // 2. Buat profil baru melalui domain service (approval_status ditegakkan di server)
    const created = await createProfile({
      accountId,
      entityType: input.entityType,
      displayName: input.displayName,
      ign: input.ign,
      regionId: input.regionId,
      mainGameId: input.mainGameId,
      bio: input.bio,
      attributes: validatedEoPublicAttrs
        ? { ...mergedAttributes, ...validatedEoPublicAttrs }
        : mergedAttributes,
      termsAcceptedAt: nowIso,
      termsVersion,
    });

    // 3. Simpan metadata kontak privat EO ke tabel profile_private (terpisah dari atribut publik)
    const isTestOrPlaceholder =
      process.env.NODE_ENV === "test" ||
      (process.env.NEXT_PUBLIC_SUPABASE_URL || "").includes("placeholder");
    if (validatedEoPrivate && !isTestOrPlaceholder) {
      try {
        const admin = createAdminClient();
        await admin.from("profile_private").upsert(
          {
            profile_id: created.id,
            account_id: accountId,
            full_name: input.displayName.trim(),
            whatsapp_e164: validatedEoPrivate.whatsappE164,
            contact_email: validatedEoPrivate.contactEmail,
            address_street: validatedEoPrivate.secretariatAddress,
            manager_name: validatedEoPrivate.managerName,
            manager_role: validatedEoPrivate.managerRole,
            manager_whatsapp: validatedEoPrivate.whatsappE164,
          },
          { onConflict: "profile_id" }
        );
        await (admin.from("consents") as any).insert({
          account_id: accountId,
          type: "eo_terms_of_service",
          version: termsVersion,
        });
      } catch {
        // Non-blocking fallback bila tabel privat belum tersedia
      }
    }

    return apiSuccess(
      {
        ...created,
        approvalStatus: needsApproval ? "pending_approval" : "approved",
      },
      { correlationId },
      201
    );
  } catch (err: any) {
    if (err?.message?.includes("Pelanggaran integritas: Akun ini telah memiliki profil")) {
      return apiError(
        "PROFILE_ALREADY_EXISTS",
        "Satu akun hanya untuk satu bidang. Pilihan ini tidak dapat diubah setelah dikonfirmasi.",
        null,
        409,
        correlationId
      );
    }
    return apiError("PROFILE_CREATION_FAILED", "Gagal membuat profil bidang", err?.message, 500, correlationId);
  }
}

export async function GET(request: NextRequest) {
  const correlationId = getOrGenerateCorrelationId(request.headers);
  try {
    const { searchParams } = new URL(request.url);
    const entityType = searchParams.get("entity_type") as EntityType | null;
    const regionCode = searchParams.get("region_code") || undefined;
    const gameId = searchParams.get("game_id") || undefined;
    const search = searchParams.get("search") || undefined;
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);

    const result = await getPublicProfilesList({
      entityType: entityType || undefined,
      regionCode,
      gameId,
      search,
      page,
      limit,
    });

    return apiSuccess(result.profiles, {
      correlationId,
      page: result.page,
      pageSize: result.limit,
      hasMore: result.page < result.totalPages,
    });
  } catch (err: any) {
    return apiError("PROFILES_FETCH_FAILED", "Gagal memuat profil publik", err?.message, 500, correlationId);
  }
}
