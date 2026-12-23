"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { FLAGS } from "@/lib/config/flags";
import {
  submitVerification,
  reviewVerificationDecision,
} from "@/lib/services/verification";
import { checkSlidingRateLimit, isValidUuid } from "@/lib/security/hardening";

const ALLOWED_EVIDENCE_EXT_REGEX = /\.(jpg|jpeg|png|webp|pdf)$/i;
const VERIFIED_LOCK_MESSAGE =
  "Profil ini sudah terverifikasi Emas. Anda tidak perlu mengajukan verifikasi ulang.";
const PENDING_LOCK_MESSAGE =
  "Pengajuan verifikasi untuk profil ini sedang ditinjau Admin. Mohon tunggu hasil keputusan terlebih dahulu.";

function isUniqueVerificationViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as { code?: string; message?: string; details?: string };
  const code = String(record.code || "");
  const text = `${record.message || ""} ${record.details || ""}`.toLowerCase();
  return (
    code === "23505" ||
    text.includes("uq_verification_requests_one_active_per_profile") ||
    text.includes("duplicate key")
  );
}

function revalidateVerificationPaths(entityType?: string | null, slug?: string | null) {
  revalidatePath("/me/verification");
  revalidatePath("/me/card");
  revalidatePath("/me/edit");
  revalidatePath("/me/ecosystem");
  revalidatePath("/");
  if (entityType && slug) {
    revalidatePath(`/${entityType}/${slug}`);
  }
}

function sanitizeOwnerDocumentPath(rawPath: string | undefined, userId: string): string | null {
  if (!rawPath || typeof rawPath !== "string") return null;
  const trimmed = rawPath.trim();
  if (
    !trimmed ||
    trimmed.includes("..") ||
    trimmed.includes("\\") ||
    trimmed.includes("?") ||
    trimmed.includes("#") ||
    /[\u0000-\u001F\u007F]/.test(trimmed)
  ) {
    return null;
  }
  if (!trimmed.startsWith(`${userId}/`)) {
    return null;
  }
  if (!ALLOWED_EVIDENCE_EXT_REGEX.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export interface VerificationReviewInput {
  requestId: string;
  newStatus: "verified" | "revision_requested" | "rejected" | "suspended";
  reason: string;
  notes?: string;
  revisionFields?: string[];
  badgeNo?: string;
}

export interface VerificationActionResult {
  success: boolean;
  message?: string;
  error?: string;
  newStatus?: string;
  badgeNo?: string;
}

export async function submitVerificationAction(
  profileId: string,
  regionId: string,
  notes: string,
  evidenceFiles: { name: string; path?: string; url: string; size: string }[]
): Promise<VerificationActionResult> {
  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();

    // Verifikasi otentikasi
    const userId = authData?.user?.id;
    const isPlaceholder = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").includes("placeholder");

    if (!userId && !isPlaceholder) {
      return { success: false, error: "Akses ditolak: Anda harus masuk ke akun untuk mengajukan verifikasi." };
    }

    if (!isPlaceholder && !isValidUuid(profileId)) {
      return { success: false, error: "Identitas profil tidak valid." };
    }

    const effectiveUserId = userId || "placeholder-user";

    // Rate limiting pengajuan verifikasi per pengguna (maks. 5 kali / 10 menit)
    const rate = checkSlidingRateLimit(`submit-verification:${effectiveUserId}`, 5, 10 * 60 * 1000);
    if (!rate.allowed) {
      return {
        success: false,
        error: "Terlalu banyak pengajuan verifikasi dalam waktu singkat. Coba lagi beberapa menit lagi.",
      };
    }

    // Validasi ketat path dokumen bukti (harus dimulai dengan `${userId}/`, tanpa `..`, ekstensi resmi)
    if (!Array.isArray(evidenceFiles) || evidenceFiles.length === 0) {
      return { success: false, error: "Minimal 1 berkas bukti verifikasi wajib diunggah." };
    }

    const safeEvidenceFiles: { name: string; path: string; url: string; size: string }[] = [];
    for (const file of evidenceFiles.slice(0, 8)) {
      const candidatePath = file?.path || file?.url;
      const validPath = sanitizeOwnerDocumentPath(candidatePath, effectiveUserId);
      if (!validPath) {
        return {
          success: false,
          error:
            "Lokasi atau ekstensi berkas bukti verifikasi tidak valid. Unggah ulang berkas JPG, PNG, WebP, atau PDF melalui formulir resmi.",
        };
      }
      safeEvidenceFiles.push({
        name: typeof file?.name === "string" && file.name.trim() ? file.name.trim().slice(0, 120) : "Berkas Bukti",
        path: validPath,
        url: validPath,
        size: typeof file?.size === "string" ? file.size.slice(0, 32) : "",
      });
    }

    // Verifikasi kepemilikan profil & status (mencegah pengajuan atas nama lain, duplikasi, atau akun ditangguhkan)
    let entityType = "player";
    let profileSlug: string | null = null;
    let resolvedRegionId = regionId;
    if (userId) {
      const { data: profileRecord } = await supabase
        .from("profiles")
        .select("account_id, entity_type, region_id, slug, verification_status")
        .eq("id", profileId)
        .single();

      if (!profileRecord || profileRecord.account_id !== userId) {
        return { success: false, error: "Akses ditolak: Anda tidak memiliki hak atas profil ini." };
      }
      if (profileRecord.verification_status === "suspended") {
        return {
          success: false,
          error: "Profil sedang ditangguhkan oleh pengurus. Hubungi esportssumbar@gmail.com untuk banding.",
        };
      }
      if (profileRecord.verification_status === "verified") {
        return { success: false, error: VERIFIED_LOCK_MESSAGE };
      }
      if (
        profileRecord.verification_status === "submitted" ||
        profileRecord.verification_status === "under_review"
      ) {
        return { success: false, error: PENDING_LOCK_MESSAGE };
      }

      // Kunci anti-duplikasi langsung terhadap public.verification_requests sebelum insert
      if (!isPlaceholder) {
        const adminDb = createAdminClient();
        const { data: activeRequests } = await (adminDb.from("verification_requests") as any)
          .select("id, status")
          .eq("profile_id", profileId)
          .in("status", ["submitted", "under_review"])
          .limit(1);

        if (Array.isArray(activeRequests) && activeRequests.length > 0) {
          await (adminDb.from("profiles") as any)
            .update({
              verification_status: "submitted",
              updated_at: new Date().toISOString(),
            })
            .eq("id", profileId);

          return { success: false, error: PENDING_LOCK_MESSAGE };
        }
      }

      if (profileRecord.entity_type) {
        entityType = profileRecord.entity_type;
      }
      if (profileRecord.slug) {
        profileSlug = profileRecord.slug;
      }
      if (profileRecord.region_id) {
        resolvedRegionId = profileRecord.region_id;
      }
    }

    // Jalur Layanan Baru jika Feature Flag aktif (Sub-langkah 7.4)
    if (FLAGS.USE_VERIFICATION_SERVICE) {
      const serviceResult = await submitVerification({
        profileId,
        accountId: effectiveUserId,
        entityType,
        regionId: resolvedRegionId,
        notes,
        evidenceFiles: safeEvidenceFiles,
      });

      if (!serviceResult.success) {
        if (serviceResult.code === "ALREADY_VERIFIED") {
          return { success: false, error: VERIFIED_LOCK_MESSAGE };
        }
        if (serviceResult.code === "ALREADY_PENDING") {
          return { success: false, error: PENDING_LOCK_MESSAGE };
        }
        return {
          success: false,
          error: serviceResult.errors?.join(", ") || "Gagal memvalidasi berkas bukti verifikasi.",
        };
      }

      revalidateVerificationPaths(entityType, profileSlug);

      return {
        success: true,
        message: "Berkas verifikasi berhasil dikirim ke antrean telaah ESPORT SUMBAR.",
        newStatus: "submitted",
      };
    }

    // Jalur Monolitik Warisan (Rollback Path)
    const { error: requestError } = await supabase
      .from("verification_requests")
      .insert({
        profile_id: profileId,
        region_id: resolvedRegionId,
        status: "submitted",
        notes: notes?.slice(0, 1000) || "",
        evidence_files: safeEvidenceFiles as any,
        submitted_at: new Date().toISOString(),
      });

    if (requestError && !isPlaceholder) {
      if (isUniqueVerificationViolation(requestError)) {
        if (userId) {
          await supabase
            .from("profiles")
            .update({
              verification_status: "submitted",
              updated_at: new Date().toISOString(),
            })
            .eq("id", profileId)
            .eq("account_id", userId);
        }
        return { success: false, error: PENDING_LOCK_MESSAGE };
      }
      return { success: false, error: requestError.message };
    }

    if (userId) {
      await supabase
        .from("profiles")
        .update({
          verification_status: "submitted",
          updated_at: new Date().toISOString(),
        })
        .eq("id", profileId)
        .eq("account_id", userId);
    }

    revalidateVerificationPaths(entityType, profileSlug);

    return {
      success: true,
      message: "Berkas verifikasi berhasil dikirim ke antrean telaah ESPORT SUMBAR.",
      newStatus: "submitted",
    };
  } catch (err: unknown) {
    if (isUniqueVerificationViolation(err)) {
      return { success: false, error: PENDING_LOCK_MESSAGE };
    }
    const errorMsg = err instanceof Error ? err.message : "Gagal mengajukan verifikasi berkas";
    return { success: false, error: errorMsg };
  }
}

export async function transitionVerificationAction(
  input: VerificationReviewInput
): Promise<VerificationActionResult> {
  if (!input.requestId || !input.newStatus) {
    return { success: false, error: "ID permohonan dan target status wajib ditentukan." };
  }

  if (["revision_requested", "rejected", "suspended"].includes(input.newStatus) && (!input.reason || !input.reason.trim())) {
    return { success: false, error: "Alasan keputusan telaah wajib disertakan." };
  }

  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    const reviewerId = authData?.user?.id;

    if (!reviewerId) {
      return { success: false, error: "Akses ditolak: Anda harus masuk sebagai Administrator Platform." };
    }

    // Wajib verifikasi peran platform_admin aktif dari tabel accounts
    const { data: reviewerAccount } = await supabase
      .from("accounts")
      .select("role, is_active")
      .eq("id", reviewerId)
      .maybeSingle();

    if (
      !reviewerAccount ||
      reviewerAccount.role !== "platform_admin" ||
      (reviewerAccount as any).is_active === false
    ) {
      return {
        success: false,
        error: "Akses ditolak: Hanya Administrator Platform aktif yang berwenang menetapkan keputusan verifikasi.",
      };
    }

    // Jalur Layanan Baru jika Feature Flag aktif (Sub-langkah 7.4)
    if (FLAGS.USE_VERIFICATION_SERVICE) {
      const decisionResult = await reviewVerificationDecision({
        requestId: input.requestId,
        reviewerId,
        reviewerRole: "platform_admin",
        decision: input.newStatus,
        reason: input.reason,
        notes: input.notes,
        revisionFields: input.revisionFields,
        badgeNo: input.badgeNo,
      });

      if (!decisionResult.success) {
        return {
          success: false,
          error: decisionResult.error || "Gagal memproses keputusan verifikasi.",
        };
      }

      revalidateVerificationPaths();
      revalidatePath("/explore");

      return {
        success: true,
        message: `Status permohonan berhasil diperbarui menjadi "${input.newStatus}".`,
        newStatus: decisionResult.newStatus,
        badgeNo: decisionResult.badgeNo,
      };
    }

    // Jalur Monolitik Warisan (Rollback Path via RPC transition_verification)
    const { data, error } = await supabase.rpc("transition_verification", {
      p_request_id: input.requestId,
      p_new_status: input.newStatus,
      p_reason: input.reason.trim(),
      p_notes: input.notes?.trim() || null,
      p_revision_fields: (input.revisionFields || []) as any,
      p_badge_no: input.badgeNo || null,
    });

    if (error) {
      return {
        success: false,
        error: `Otorisasi ditolak oleh database: ${error.message}`,
      };
    }

    const result = data as any;
    revalidateVerificationPaths();
    revalidatePath("/explore");

    return {
      success: true,
      message: `Status permohonan berhasil diperbarui menjadi "${input.newStatus}".`,
      newStatus: result?.newStatus || input.newStatus,
      badgeNo: result?.badgeNo,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Terjadi kesalahan saat memproses keputusan verifikasi";
    return { success: false, error: errorMsg };
  }
}
