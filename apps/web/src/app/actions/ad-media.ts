"use server";

import crypto from "crypto";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  checkSlidingRateLimit,
  detectSafeImageMime,
  isValidUuid,
} from "@/lib/security/hardening";
import { getProfileManagerRole } from "@/lib/services/managed-profiles";

const MAX_BANNER_BYTES = 4 * 1024 * 1024; // 4 MB

export interface UploadTournamentBannerResult {
  success: boolean;
  url?: string;
  path?: string;
  error?: string;
}

export async function uploadTournamentBannerAction(
  formData: FormData
): Promise<UploadTournamentBannerResult> {
  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    const accountId = authData?.user?.id;

    if (!accountId) {
      return {
        success: false,
        error: "Akses ditolak: silakan masuk ke akun Anda sebelum mengunggah poster turnamen.",
      };
    }

    const rate = checkSlidingRateLimit(
      `upload-tourn-banner:${accountId}`,
      15,
      10 * 60 * 1000
    );
    if (!rate.allowed) {
      return {
        success: false,
        error: "Terlalu banyak unggahan gambar. Coba lagi dalam beberapa menit.",
      };
    }

    const organizerProfileId = formData.get("organizerProfileId");
    if (typeof organizerProfileId === "string" && organizerProfileId.trim()) {
      if (!isValidUuid(organizerProfileId)) {
        return { success: false, error: "ID profil Event Organizer tidak valid." };
      }
      const role = await getProfileManagerRole(accountId, organizerProfileId.trim());
      if (!role) {
        return {
          success: false,
          error: "Anda tidak memiliki izin mengunggah banner untuk profil EO ini.",
        };
      }
    }

    const file = formData.get("file") as File | null;
    if (!file || typeof file.arrayBuffer !== "function") {
      return { success: false, error: "Berkas poster turnamen tidak ditemukan." };
    }

    if (file.size <= 0) {
      return { success: false, error: "Berkas gambar kosong." };
    }

    if (file.size > MAX_BANNER_BYTES) {
      return {
        success: false,
        error: `Ukuran poster (${(file.size / (1024 * 1024)).toFixed(2)} MB) melebihi batas maksimal 4 MB.`,
      };
    }

    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const detectedMime = detectSafeImageMime(bytes);

    if (!detectedMime) {
      return {
        success: false,
        error:
          "Format gambar tidak valid atau tidak didukung. Hanya berkas JPG, PNG, atau WebP asli yang diizinkan.",
      };
    }

    const ext =
      detectedMime === "image/png"
        ? "png"
        : detectedMime === "image/webp"
        ? "webp"
        : "jpg";

    const fileUuid = crypto.randomUUID();
    const primaryPath = `tournaments/${accountId}/${fileUuid}.${ext}`;
    const admin = createAdminClient();

    const { error: primaryErr } = await admin.storage
      .from("public-media")
      .upload(primaryPath, bytes, {
        contentType: detectedMime,
        upsert: false,
        cacheControl: "3600",
      });

    if (!primaryErr) {
      const { data: pubData } = admin.storage
        .from("public-media")
        .getPublicUrl(primaryPath);
      return {
        success: true,
        url: pubData.publicUrl,
        path: primaryPath,
      };
    }

    // Fallback to 'avatars' bucket when 'public-media' bucket is not yet provisioned
    const fallbackPath = `${accountId}/tournaments/${fileUuid}.${ext}`;
    const { error: fallbackErr } = await admin.storage
      .from("avatars")
      .upload(fallbackPath, bytes, {
        contentType: detectedMime,
        upsert: false,
        cacheControl: "3600",
      });

    if (fallbackErr) {
      return {
        success: false,
        error:
          fallbackErr.message ||
          primaryErr.message ||
          "Gagal mengunggah banner turnamen ke penyimpanan.",
      };
    }

    const { data: fallbackPub } = admin.storage
      .from("avatars")
      .getPublicUrl(fallbackPath);

    return {
      success: true,
      url: fallbackPub.publicUrl,
      path: fallbackPath,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Terjadi kesalahan saat mengunggah poster turnamen.",
    };
  }
}
