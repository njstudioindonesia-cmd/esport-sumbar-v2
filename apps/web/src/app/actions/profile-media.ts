"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { getProfileManagerRole } from "@/lib/services/managed-profiles";
import {
  isValidUuid,
  detectSafeImageMime,
  checkSlidingRateLimit,
  sanitizeSafeUrl,
} from "@/lib/security/hardening";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_COVER_BYTES = 4 * 1024 * 1024; // 4 MB

export interface UploadProfileMediaResult {
  success: boolean;
  url?: string;
  path?: string;
  kind?: "avatar" | "cover";
  error?: string;
}

/**
 * Server Action: Unggah Foto Profil / Logo (maks 2 MB) atau Foto Sampul (maks 4 MB)
 * Validasi magic-bytes biner (JPEG, PNG, WebP saja - tolak SVG/HTML/JS), rate limit,
 * otorisasi owner/Co-Manager, unggah ke bucket public-media (fallback avatars),
 * dan perbarui kolom profil secara atomik.
 */
export async function uploadProfileMediaAction(
  formData: FormData
): Promise<UploadProfileMediaResult> {
  try {
    const file = formData.get("file") as File | null;
    const rawProfileId = String(formData.get("profileId") || "").trim();
    const kind: "avatar" | "cover" =
      String(formData.get("kind") || "avatar") === "cover" ? "cover" : "avatar";

    if (!file || typeof file.arrayBuffer !== "function") {
      return { success: false, error: "Berkas gambar belum dipilih." };
    }

    if (!isValidUuid(rawProfileId)) {
      return { success: false, error: "Identitas profil tidak valid." };
    }

    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    const accountId = authData?.user?.id;

    if (!accountId) {
      return {
        success: false,
        error: "Akses ditolak: Silakan masuk ke akun Anda terlebih dahulu.",
      };
    }

    const managerRole = await getProfileManagerRole(accountId, rawProfileId);
    if (!managerRole) {
      return {
        success: false,
        error: "Akses ditolak: Anda bukan pemilik atau pengurus profil ini.",
      };
    }

    const rate = checkSlidingRateLimit(`profile-media:${accountId}`, 12, 10 * 60 * 1000);
    if (!rate.allowed) {
      return {
        success: false,
        error: `Terlalu banyak unggahan gambar. Coba lagi dalam ${rate.retryAfterSec} detik.`,
      };
    }

    const maxBytes = kind === "cover" ? MAX_COVER_BYTES : MAX_AVATAR_BYTES;
    const maxLabel = kind === "cover" ? "4 MB" : "2 MB";
    if (file.size <= 0) {
      return { success: false, error: "Berkas gambar kosong atau rusak." };
    }
    if (file.size > maxBytes) {
      return {
        success: false,
        error: `Ukuran berkas (${(file.size / (1024 * 1024)).toFixed(2)} MB) melebihi batas maksimal ${maxLabel}.`,
      };
    }

    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const detectedMime = detectSafeImageMime(bytes);

    if (!detectedMime) {
      return {
        success: false,
        error: "Format berkas ditolak. Hanya gambar asli JPG, PNG, atau WebP yang diizinkan.",
      };
    }

    const ext =
      detectedMime === "image/png"
        ? "png"
        : detectedMime === "image/webp"
        ? "webp"
        : "jpg";

    const storagePath = `${accountId}/${rawProfileId}/${kind}-${crypto.randomUUID()}.${ext}`;
    const admin = createAdminClient();

    let usedBucket: "public-media" | "avatars" = "public-media";
    let uploadErr = (
      await admin.storage.from("public-media").upload(storagePath, bytes, {
        contentType: detectedMime,
        upsert: false,
        cacheControl: "3600",
      })
    ).error;

    if (uploadErr) {
      usedBucket = "avatars";
      const fallbackRes = await admin.storage.from("avatars").upload(storagePath, bytes, {
        contentType: detectedMime,
        upsert: false,
        cacheControl: "3600",
      });
      uploadErr = fallbackRes.error;
    }

    if (uploadErr) {
      return {
        success: false,
        error: `Gagal mengunggah gambar ke penyimpanan: ${uploadErr.message}`,
      };
    }

    const { data: urlData } = admin.storage.from(usedBucket).getPublicUrl(storagePath);
    const rawPublicUrl = urlData?.publicUrl || "";
    const safeUrl = sanitizeSafeUrl(rawPublicUrl, { allowRelative: false, requireHttps: false });

    if (!safeUrl) {
      return {
        success: false,
        error: "URL media publik tidak valid setelah unggah.",
      };
    }

    const { data: existingProfile } = await admin
      .from("profiles")
      .select("id, entity_type, slug, attributes")
      .eq("id", rawProfileId)
      .maybeSingle();

    const now = new Date().toISOString();
    const existingAttrs =
      ((existingProfile?.attributes as Record<string, unknown>) || {});

    if (kind === "avatar") {
      const { error: updateError } = await admin
        .from("profiles")
        .update({
          avatar_url: safeUrl,
          avatar_path: safeUrl,
          updated_at: now,
        })
        .eq("id", rawProfileId);

      if (updateError) {
        return { success: false, error: updateError.message };
      }
    } else {
      const nextAttrs = { ...existingAttrs, cover_url: safeUrl };
      const { error: updateError } = await (admin.from("profiles") as any)
        .update({
          cover_url: safeUrl,
          cover_path: safeUrl,
          attributes: nextAttrs,
          metadata_jsonb: nextAttrs,
          updated_at: now,
        })
        .eq("id", rawProfileId);

      if (updateError) {
        const msg = String(updateError.message || "");
        if (updateError.code === "42703" || updateError.code === "PGRST204" || msg.includes("cover_url")) {
          const { error: fallbackUpdateErr } = await admin
            .from("profiles")
            .update({
              cover_path: safeUrl,
              attributes: nextAttrs as any,
              metadata_jsonb: nextAttrs as any,
              updated_at: now,
            })
            .eq("id", rawProfileId);
          if (fallbackUpdateErr) {
            return { success: false, error: fallbackUpdateErr.message };
          }
        } else {
          return { success: false, error: updateError.message };
        }
      }
    }

    revalidatePath("/");
    revalidatePath("/me");
    revalidatePath("/me/card");
    revalidatePath("/me/cards");
    revalidatePath("/me/edit");
    revalidatePath("/me/ecosystem");
    revalidatePath("/explore");
    if (existingProfile?.slug) {
      revalidatePath(`/profile/${existingProfile.slug}`);
      if (existingProfile.entity_type) {
        revalidatePath(`/${existingProfile.entity_type}/${existingProfile.slug}`);
      }
    }

    return {
      success: true,
      url: safeUrl,
      path: storagePath,
      kind,
    };
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Terjadi kesalahan saat mengunggah media profil.";
    return { success: false, error: msg };
  }
}
