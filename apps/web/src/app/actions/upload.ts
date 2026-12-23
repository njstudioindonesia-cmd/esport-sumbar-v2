"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { validateImageMagicBytes } from "@/lib/security/magic-bytes";
import {
  detectSafeEvidenceMime,
  isValidUuid,
  checkSlidingRateLimit,
} from "@/lib/security/hardening";
import { getProfileManagerRole } from "@/lib/services/managed-profiles";
import { revalidatePath } from "next/cache";
import { FLAGS } from "@/lib/config/flags";
import {
  processAndUploadMedia,
  handleProfileDeletedEvent,
} from "@/lib/services/media";

const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_GALLERY_SIZE_BYTES = 3 * 1024 * 1024; // 3 MB
const MAX_GALLERY_PHOTOS_PER_PROFILE = 8;

export interface UploadAvatarResult {
  success: boolean;
  url?: string;
  path?: string;
  error?: string;
}

export interface GalleryPhotoItem {
  id: string;
  url: string;
  caption?: string;
  sortOrder: number;
}

export interface UploadGalleryResult {
  success: boolean;
  photo?: GalleryPhotoItem;
  error?: string;
}

/**
 * Server Action: Unggah Avatar / Logo / Cover ke Bucket 'avatars'
 * Memenuhi Spesifikasi Prompt 5:
 * - Autentikasi sesi nyata
 * - Validasi tipe berkas biner (magic bytes)
 * - Batas ukuran 2 MB
 * - Path: {account_id}/{profile_id}/avatar.webp atau cover.webp
 * - Pembaruan profil seketika jika profile_id disediakan
 */
export async function uploadAvatarAction(formData: FormData): Promise<UploadAvatarResult> {
  try {
    const file = formData.get("file") as File | null;
    const kind = (formData.get("kind") as string) || "avatar"; // 'avatar' | 'cover'
    const profileId = (formData.get("profileId") as string) || "draft";

    if (!file) {
      return { success: false, error: "Tidak ada berkas yang dikirim." };
    }

    const maxSizeBytes = kind === "cover" ? 4 * 1024 * 1024 : MAX_AVATAR_SIZE_BYTES;
    if (file.size === 0) {
      return { success: false, error: "Berkas gambar kosong." };
    }
    if (file.size > maxSizeBytes) {
      return {
        success: false,
        error: `Ukuran berkas (${(file.size / (1024 * 1024)).toFixed(2)} MB) melebihi batas ${(maxSizeBytes / (1024 * 1024)).toFixed(0)} MB.`,
      };
    }

    if (profileId !== "draft" && !isValidUuid(profileId)) {
      return { success: false, error: "Identitas profil tidak valid." };
    }

    // CABANG MIKROLAYANAN MEDIA (Sub-langkah 7.1)
    if (FLAGS.USE_MEDIA_SERVICE) {
      const supabase = await createClient();
      const { data: authData } = await supabase.auth.getUser();

      let accountId = authData?.user?.id;
      const isPlaceholder = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").includes("placeholder");

      if (!accountId) {
        if (isPlaceholder) {
          accountId = "00000000-0000-0000-0000-000000000001";
        } else {
          return {
            success: false,
            error: "Akses ditolak: Anda harus masuk ke akun Anda untuk mengunggah foto.",
          };
        }
      }

      const rate = checkSlidingRateLimit(`upload-avatar:${accountId}`, 15, 10 * 60 * 1000);
      if (!rate.allowed) {
        return {
          success: false,
          error: "Terlalu banyak unggahan foto dalam waktu singkat. Coba lagi beberapa menit lagi.",
        };
      }

      const admin = createAdminClient();

      // Verifikasi izin pemilik/Co-Manager & ambil berkas lama jika profil sudah ada
      let oldUrl: string | null = null;
      let existingSlug: string | null = null;
      let existingEntityType: string | null = null;
      if (profileId && profileId !== "draft") {
        if (!isValidUuid(profileId)) {
          return { success: false, error: "Identitas profil tidak valid." };
        }
        if (!isPlaceholder) {
          const managerRole = await getProfileManagerRole(accountId, profileId);
          if (!managerRole) {
            return {
              success: false,
              error: "Akses ditolak: Anda tidak memiliki izin memperbarui media profil ini.",
            };
          }
        }
        const { data: currentProf } = await admin
          .from("profiles")
          .select("avatar_url, cover_path, slug, entity_type")
          .eq("id", profileId)
          .maybeSingle();

        if (currentProf) {
          oldUrl = kind === "cover" ? currentProf.cover_path : currentProf.avatar_url;
          existingSlug = currentProf.slug;
          existingEntityType = currentProf.entity_type;
        }
      }

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const mediaResult = await processAndUploadMedia(
        {
          fileBuffer: buffer,
          fileName: file.name,
          purpose: kind === "cover" ? "cover" : "avatar",
          profileId,
          accountId,
          oldPublicUrl: oldUrl,
        },
        admin
      );

      if (!mediaResult.success) {
        return { success: false, error: mediaResult.error };
      }

      // Perbarui tabel profiles dengan full publicUrl pada avatar_url & avatar_path secara konsisten
      if (profileId && profileId !== "draft" && mediaResult.publicUrl) {
        const updateField =
          kind === "cover"
            ? { cover_url: mediaResult.publicUrl, cover_path: mediaResult.publicUrl }
            : { avatar_url: mediaResult.publicUrl, avatar_path: mediaResult.publicUrl };

        const { error: updErr } = await (admin.from("profiles") as any)
          .update({
            ...updateField,
            updated_at: new Date().toISOString(),
          })
          .eq("id", profileId);

        if (updErr && kind === "cover") {
          await admin
            .from("profiles")
            .update({
              cover_path: mediaResult.publicUrl,
              updated_at: new Date().toISOString(),
            })
            .eq("id", profileId);
        }

        revalidatePath("/");
        revalidatePath("/me");
        revalidatePath("/me/card");
        revalidatePath("/me/cards");
        revalidatePath("/me/edit");
        revalidatePath("/explore");
        revalidatePath(`/profile/${profileId}`);
        if (existingSlug && existingEntityType) {
          revalidatePath(`/${existingEntityType}/${existingSlug}`);
        }
      }

      return {
        success: true,
        url: mediaResult.publicUrl,
        path: mediaResult.storagePath,
      };
    }

    // MODE CADANGAN WARISAN (FALLBACK JIKA FEATURE_FLAG_MEDIA_SERVICE=false)
    // 1. Validasi Batas Ukuran Sisi Server (2 MB)
    if (file.size > MAX_AVATAR_SIZE_BYTES) {
      return {
        success: false,
        error: `Ukuran berkas (${(file.size / (1024 * 1024)).toFixed(2)} MB) melebihi batas 2 MB.`,
      };
    }

    // 2. Baca Buffer & Validasi Magic Bytes
    const arrayBuffer = await file.arrayBuffer();
    const buffer = new Uint8Array(arrayBuffer);
    const magicCheck = validateImageMagicBytes(buffer);

    if (!magicCheck.valid) {
      return {
        success: false,
        error: magicCheck.error || "Berkas yang diunggah bukan format gambar yang diizinkan (JPG, PNG, WebP).",
      };
    }

    // 3. Verifikasi Autentikasi
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();

    let accountId = authData?.user?.id;
    const isPlaceholder = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").includes("placeholder");

    if (!accountId) {
      if (isPlaceholder) {
        accountId = "00000000-0000-0000-0000-000000000001";
      } else {
        return {
          success: false,
          error: "Akses ditolak: Anda harus masuk ke akun Anda untuk mengunggah foto.",
        };
      }
    }

    const legacyRate = checkSlidingRateLimit(`upload-avatar:${accountId}`, 15, 10 * 60 * 1000);
    if (!legacyRate.allowed) {
      return {
        success: false,
        error: "Terlalu banyak unggahan foto dalam waktu singkat. Coba lagi beberapa menit lagi.",
      };
    }

    if (profileId !== "draft" && !isPlaceholder) {
      const managerRole = await getProfileManagerRole(accountId, profileId);
      if (!managerRole) {
        return {
          success: false,
          error: "Akses ditolak: Anda tidak memiliki izin memperbarui media profil ini.",
        };
      }
    }

    // 4. Susun Path Penyimpanan: {account_id}/{profile_id}/avatar.webp atau cover.webp
    const fileName = kind === "cover" ? "cover.webp" : "avatar.webp";
    const storagePath = `${accountId}/${profileId}/${fileName}`;

    // 5. Unggah ke Supabase Storage (Bucket 'avatars')
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(storagePath, buffer, {
        contentType: "image/webp",
        upsert: true,
        cacheControl: "3600",
      });

    if (uploadError) {
      if (isPlaceholder) {
        // Fallback untuk mode pengembangan lokal tanpa kredensial aktif
        const mockUrl = `/mock-avatars/${fileName}?t=${Date.now()}`;
        return {
          success: true,
          url: mockUrl,
          path: storagePath,
        };
      }
      return { success: false, error: uploadError.message };
    }

    // 6. Dapatkan URL Publik
    const { data: publicUrlData } = supabase.storage
      .from("avatars")
      .getPublicUrl(uploadData.path);

    const publicUrl = `${publicUrlData.publicUrl}?t=${Date.now()}`;

    // 7. Jika profileId valid (bukan draf sementara), perbarui tabel profiles
    if (profileId && profileId !== "draft") {
      const updateField =
        kind === "cover"
          ? { cover_path: uploadData.path }
          : { avatar_url: publicUrl, avatar_path: uploadData.path };

      await supabase
        .from("profiles")
        .update({
          ...updateField,
          updated_at: new Date().toISOString(),
        })
        .eq("id", profileId)
        .eq("account_id", accountId);

      revalidatePath(`/profile/${profileId}`);
      revalidatePath("/me/cards");
    }

    return {
      success: true,
      url: publicUrl,
      path: uploadData.path,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Terjadi kesalahan saat mengunggah foto.";
    return { success: false, error: errorMsg };
  }
}

/**
 * Server Action: Unggah Foto ke Galeri (Maksimal 8 Foto untuk Venue & Komunitas)
 */
export async function uploadGalleryPhotoAction(formData: FormData): Promise<UploadGalleryResult> {
  try {
    const file = formData.get("file") as File | null;
    const profileId = formData.get("profileId") as string;
    const caption = (formData.get("caption") as string) || "";
    const sortOrder = parseInt((formData.get("sortOrder") as string) || "0", 10);

    if (!file || !profileId) {
      return { success: false, error: "Berkas dan ID profil wajib disertakan." };
    }

    // 1. Validasi ketat UUID profileId (blokir path traversal) dan batas ukuran SEBELUM baca buffer
    if (!isValidUuid(profileId)) {
      return { success: false, error: "Identitas profil tidak valid." };
    }

    if (file.size === 0) {
      return { success: false, error: "Berkas foto galeri kosong." };
    }

    if (file.size > MAX_GALLERY_SIZE_BYTES) {
      return {
        success: false,
        error: `Ukuran foto galeri (${(file.size / (1024 * 1024)).toFixed(2)} MB) melebihi batas 3 MB.`,
      };
    }

    // 2. Verifikasi Autentikasi, Rate Limit, & Otorisasi Pengurus Profil SEBELUM baca arrayBuffer
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();

    let accountId = authData?.user?.id;
    const isPlaceholder = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").includes("placeholder");

    if (!accountId) {
      if (isPlaceholder) {
        accountId = "00000000-0000-0000-0000-000000000001";
      } else {
        return { success: false, error: "Akses ditolak: Anda harus masuk ke akun Anda." };
      }
    }

    const rate = checkSlidingRateLimit(`upload-gallery:${accountId}`, 15, 10 * 60 * 1000);
    if (!rate.allowed) {
      return {
        success: false,
        error: "Terlalu banyak unggahan foto galeri. Coba lagi beberapa menit lagi.",
      };
    }

    if (!isPlaceholder) {
      const managerRole = await getProfileManagerRole(accountId, profileId);
      if (!managerRole) {
        return {
          success: false,
          error: "Akses ditolak: Anda tidak memiliki izin mengelola galeri profil ini.",
        };
      }
    }

    // 3. Validasi Magic Bytes
    const arrayBuffer = await file.arrayBuffer();
    const buffer = new Uint8Array(arrayBuffer);
    const magicCheck = validateImageMagicBytes(buffer);

    if (!magicCheck.valid) {
      return {
        success: false,
        error: magicCheck.error || "Format berkas tidak diizinkan.",
      };
    }

    // 4. Periksa Batas Maksimal 8 Foto di Galeri
    const { count: currentCount } = await supabase
      .from("media_assets")
      .select("id", { count: "exact", head: true })
      .eq("profile_id", profileId)
      .eq("kind", "gallery");

    if ((currentCount || 0) >= MAX_GALLERY_PHOTOS_PER_PROFILE) {
      return {
        success: false,
        error: `Batas galeri sudah penuh (maksimal ${MAX_GALLERY_PHOTOS_PER_PROFILE} foto). Hapus foto lama untuk menambah baru.`,
      };
    }

    // 5. Unggah ke Bucket 'gallery' menggunakan Admin Client (setelah otorisasi pemilik terverifikasi)
    const admin = createAdminClient();
    const photoUuid = crypto.randomUUID();
    const safeExt =
      magicCheck.format === "png" ? "png" : magicCheck.format === "jpeg" ? "jpg" : "webp";
    const safeMime =
      magicCheck.format === "png"
        ? "image/png"
        : magicCheck.format === "jpeg"
        ? "image/jpeg"
        : "image/webp";
    const storagePath = `${accountId}/${profileId}/${photoUuid}.${safeExt}`;

    const { data: uploadData, error: uploadError } = await admin.storage
      .from("gallery")
      .upload(storagePath, buffer, {
        contentType: safeMime,
        upsert: false,
      });

    if (uploadError) {
      if (!isPlaceholder) {
        return { success: false, error: uploadError.message };
      }
    }

    const { data: publicUrlData } = admin.storage
      .from("gallery")
      .getPublicUrl(uploadData?.path || storagePath);

    const publicUrl = publicUrlData.publicUrl;

    // 6. Simpan Metadata ke Tabel media_assets
    const { data: assetRecord, error: dbError } = await admin
      .from("media_assets")
      .insert({
        profile_id: profileId,
        kind: "gallery",
        path: publicUrl,
        caption: caption.slice(0, 255),
        sort_order: sortOrder,
      })
      .select("id, path, caption, sort_order")
      .single();

    if (dbError && !isPlaceholder) {
      return { success: false, error: dbError.message };
    }

    revalidatePath(`/profile/${profileId}`);

    return {
      success: true,
      photo: {
        id: assetRecord?.id || photoUuid,
        url: publicUrl,
        caption,
        sortOrder,
      },
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal mengunggah foto ke galeri.";
    return { success: false, error: errorMsg };
  }
}

/**
 * Server Action: Hapus Foto dari Galeri
 */
export async function deleteGalleryPhotoAction(photoId: string): Promise<{ success: boolean; error?: string }> {
  try {
    if (!isValidUuid(photoId)) {
      return { success: false, error: "Identitas foto galeri tidak valid." };
    }

    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();

    if (!authData?.user?.id) {
      return { success: false, error: "Akses ditolak: Anda harus masuk ke akun Anda." };
    }

    const admin = createAdminClient();
    const { data: assetRecord } = await admin
      .from("media_assets")
      .select("id, path, profile_id")
      .eq("id", photoId)
      .maybeSingle();

    if (!assetRecord) {
      return { success: false, error: "Foto tidak ditemukan." };
    }

    const managerRole = await getProfileManagerRole(authData.user.id, assetRecord.profile_id);
    if (!managerRole) {
      return { success: false, error: "Akses ditolak: Anda tidak memiliki wewenang untuk menghapus foto ini." };
    }

    // Hapus berkas fisik dari Supabase Storage (Bucket 'gallery') hanya jika prefix cocok
    try {
      if (assetRecord.path) {
        const urlParts = assetRecord.path.split("/gallery/");
        const relativePath = (
          urlParts[1] ? decodeURIComponent(urlParts[1].split("?")[0]) : assetRecord.path
        ).replace(/^\/+/, "");
        const hasValidScope =
          !relativePath.includes("..") &&
          !relativePath.includes("\\") &&
          (relativePath.startsWith(`${authData.user.id}/${assetRecord.profile_id}/`) ||
            relativePath.startsWith(`${assetRecord.profile_id}/`) ||
            relativePath.includes(`/${assetRecord.profile_id}/`));
        if (hasValidScope) {
          await admin.storage.from("gallery").remove([relativePath]);
        }
      }
    } catch {
      // Log kegagalan storage tanpa membatalkan penghapusan baris DB
    }

    // Hapus dari tabel media_assets
    await admin.from("media_assets").delete().eq("id", photoId);

    revalidatePath(`/profile/${assetRecord.profile_id}`);
    return { success: true };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal menghapus foto galeri.";
    return { success: false, error: errorMsg };
  }
}

/**
 * Server Action: Unggah Dokumen Bukti Verifikasi ke Bucket Privat 'evidence'
 * Sesuai SPEC 2.6:
 * - Bucket privat (non-public)
 * - Tipe: PDF, JPG, PNG, WebP (Maks 10 MB)
 * - Path: evidence/{account_id}/{profile_id}/{uuid}.{ext}
 * - Menghasilkan signed URL berumur pendek (1 jam) untuk ditinjau admin
 */
export async function uploadEvidenceAction(formData: FormData): Promise<{
  success: boolean;
  path?: string;
  signedUrl?: string;
  name?: string;
  size?: string;
  error?: string;
}> {
  try {
    const file = formData.get("file") as File | null;
    const profileId = (formData.get("profileId") as string) || "draft";

    if (!file) {
      return { success: false, error: "Tidak ada berkas bukti yang dikirim." };
    }

    // 1. Validasi Batas Ukuran (10 MB)
    const MAX_EVIDENCE_SIZE = 10 * 1024 * 1024;
    if (file.size === 0) {
      return {
        success: false,
        error: "Berkas kosong. Harap pilih berkas berformat JPG, PNG, WebP, atau PDF (maks. 10 MB).",
      };
    }
    if (file.size > MAX_EVIDENCE_SIZE) {
      return {
        success: false,
        error: `Ukuran berkas bukti (${(file.size / (1024 * 1024)).toFixed(2)} MB) melebihi batas 10 MB.`,
      };
    }

    // 2. Ekstraksi Ekstensi & Normalisasi MIME (Magic bytes tetap menjadi otoritas utama)
    const allowedTypes = [
      "image/jpeg",
      "image/jpg",
      "image/pjpeg",
      "image/png",
      "image/x-png",
      "image/webp",
      "application/pdf",
    ];
    const allowedExts = ["jpg", "jpeg", "png", "webp", "pdf"];
    const rawName = (file.name || "").trim();
    const ext = rawName.includes(".") ? rawName.split(".").pop()!.toLowerCase() : "";
    const normalizedMime = (file.type || "").toLowerCase().trim();
    const hasAllowedExt = allowedExts.includes(ext);
    const hasAllowedMime = allowedTypes.includes(normalizedMime);
    const isGenericOrEmptyMime = !normalizedMime || normalizedMime === "application/octet-stream";

    // 3. Verifikasi Autentikasi & Rate Limit
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    const accountId = authData?.user?.id;

    if (!accountId) {
      return { success: false, error: "Akses ditolak: Anda harus masuk ke akun Anda." };
    }

    const rate = checkSlidingRateLimit(`upload-evidence:${accountId}`, 15, 10 * 60 * 1000);
    if (!rate.allowed) {
      return { success: false, error: "Terlalu banyak unggahan berkas. Coba lagi beberapa menit lagi." };
    }

    // Validasi profileId anti path-traversal + verifikasi kepemilikan
    const safeProfileSegment =
      profileId === "draft"
        ? "draft"
        : isValidUuid(profileId)
        ? profileId
        : null;
    if (!safeProfileSegment) {
      return { success: false, error: "Identitas profil tidak valid." };
    }
    if (safeProfileSegment !== "draft") {
      const managerRole = await getProfileManagerRole(accountId, safeProfileSegment);
      if (!managerRole) {
        return { success: false, error: "Anda tidak memiliki izin mengunggah bukti untuk profil ini." };
      }
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = new Uint8Array(arrayBuffer);

    // Validasi magic-bytes biner sebagai otoritas utama (cegah MIME spoofing / SVG XSS / file berbahaya)
    let detectedMime = detectSafeEvidenceMime(buffer);
    // Pemindaian sekunder header %PDF- dalam 1024 byte awal (sesuai standar ISO 32000)
    if (!detectedMime && buffer.length >= 5) {
      const scanLimit = Math.min(buffer.length - 5, 1024);
      for (let i = 1; i <= scanLimit; i++) {
        if (
          buffer[i] === 0x25 &&
          buffer[i + 1] === 0x50 &&
          buffer[i + 2] === 0x44 &&
          buffer[i + 3] === 0x46 &&
          buffer[i + 4] === 0x2d
        ) {
          detectedMime = "application/pdf";
          break;
        }
      }
    }

    // Hanya tolak jika magic bytes gagal DAN (atau bila format biner bukan JPG/PNG/WebP/PDF asli)
    if (!detectedMime) {
      if (!hasAllowedMime && !(isGenericOrEmptyMime && hasAllowedExt)) {
        return {
          success: false,
          error:
            "Format berkas tidak diizinkan. Harap unggah berkas berformat JPG, PNG, WebP, atau PDF (maks. 10 MB).",
        };
      }
      return {
        success: false,
        error:
          "Isi berkas tidak dikenali sebagai JPG, PNG, WebP, atau PDF asli. Pastikan berkas tidak rusak atau diubah ekstensinya (maks. 10 MB).",
      };
    }

    const safeExt =
      detectedMime === "application/pdf"
        ? "pdf"
        : detectedMime === "image/png"
        ? "png"
        : detectedMime === "image/webp"
        ? "webp"
        : "jpg";

    // 4. Susun Path Penyimpanan Privat: {account_id}/{profile_id}/{uuid}.{ext}
    const fileUuid = crypto.randomUUID();
    const storagePath = `${accountId}/${safeProfileSegment}/${fileUuid}.${safeExt}`;

    // 5. Unggah ke Bucket Privat 'evidence' menggunakan Admin Client (setelah otorisasi pemilik terverifikasi)
    const admin = createAdminClient();
    const { error: uploadError } = await admin.storage
      .from("evidence")
      .upload(storagePath, buffer, {
        contentType: detectedMime,
        upsert: false,
      });

    if (uploadError) {
      return { success: false, error: uploadError.message };
    }

    // 6. Terbitkan Signed URL berumur pendek (3600 detik / 1 jam)
    const { data: signedData, error: signedError } = await admin.storage
      .from("evidence")
      .createSignedUrl(storagePath, 3600);

    const sizeString = `${(file.size / 1024).toFixed(0)} KB`;

    return {
      success: true,
      path: storagePath,
      signedUrl: signedData?.signedUrl || undefined,
      name: file.name,
      size: sizeString,
      error: signedError ? signedError.message : undefined,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Terjadi kesalahan saat mengunggah berkas bukti.";
    return { success: false, error: errorMsg };
  }
}

/**
 * Server Action: Dapatkan Signed URL Berumur Pendek untuk Berkas Bukti Privat
 */
export async function getEvidenceSignedUrlAction(storagePath: string): Promise<{
  success: boolean;
  signedUrl?: string;
  error?: string;
}> {
  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();

    if (!authData?.user?.id) {
      return { success: false, error: "Akses ditolak." };
    }

    const userId = authData.user.id;
    const normalizedPath = (storagePath || "").trim().replace(/^\/+/, "");
    if (!normalizedPath || normalizedPath.includes("..") || normalizedPath.includes("\\")) {
      return { success: false, error: "Lokasi berkas bukti tidak valid." };
    }

    const isOwnerPath = normalizedPath.startsWith(`${userId}/`);
    const admin = createAdminClient();

    if (!isOwnerPath) {
      const { data: acc } = await admin
        .from("accounts")
        .select("role, is_active")
        .eq("id", userId)
        .maybeSingle();

      if (!acc || acc.role !== "platform_admin" || (acc as any).is_active === false) {
        return {
          success: false,
          error: "Akses ditolak: Anda tidak berwenang membuka berkas bukti pengguna lain.",
        };
      }
    }

    const { data, error } = await admin.storage
      .from("evidence")
      .createSignedUrl(normalizedPath, 300);

    if (error || !data?.signedUrl) {
      return { success: false, error: error?.message || "Gagal menghasilkan tautan aman berkas." };
    }

    return { success: true, signedUrl: data.signedUrl };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal memuat berkas.";
    return { success: false, error: errorMsg };
  }
}

/**
 * Server Action: Pembersihan Seluruh File Terkait Profil Saat Profil Dihapus
 */
export async function deleteProfileMediaAction(profileId: string): Promise<{ success: boolean }> {
  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();

    if (!authData?.user?.id || !isValidUuid(profileId)) {
      return { success: false };
    }

    const accountId = authData.user.id;
    // Fix C-06 IDOR: Verifikasi bahwa pemanggil benar-benar pemilik profil
    const role = await getProfileManagerRole(accountId, profileId);
    if (role !== "owner") {
      return { success: false };
    }

    if (FLAGS.USE_MEDIA_SERVICE) {
      await handleProfileDeletedEvent({ profileId, accountId });
      return { success: true };
    }

    const folderPrefix = `${accountId}/${profileId}`;

    // 1. Hapus dari bucket avatars
    const { data: avatarFiles } = await supabase.storage.from("avatars").list(folderPrefix);
    if (avatarFiles && avatarFiles.length > 0) {
      await supabase.storage
        .from("avatars")
        .remove(avatarFiles.map((f) => `${folderPrefix}/${f.name}`));
    }

    // 2. Hapus dari bucket gallery
    const { data: galleryFiles } = await supabase.storage.from("gallery").list(folderPrefix);
    if (galleryFiles && galleryFiles.length > 0) {
      await supabase.storage
        .from("gallery")
        .remove(galleryFiles.map((f) => `${folderPrefix}/${f.name}`));
    }

    // 3. Hapus dari bucket evidence
    const { data: evidenceFiles } = await supabase.storage.from("evidence").list(folderPrefix);
    if (evidenceFiles && evidenceFiles.length > 0) {
      await supabase.storage
        .from("evidence")
        .remove(evidenceFiles.map((f) => `${folderPrefix}/${f.name}`));
    }

    return { success: true };
  } catch {
    return { success: false };
  }
}
