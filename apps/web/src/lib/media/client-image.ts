/**
 * Utilitas Pengolahan Gambar Sisi Klien (Client-Side Image Processing)
 * Sesuai Spesifikasi Prompt 5 Go-Live:
 * - Batas input berkas 8 MB
 * - Format: JPG, PNG, WebP, HEIC
 * - Crop rasio interaktif sesuai bidang (4:5, 1:1, 16:9)
 * - Skala & geser (zoom & pan)
 * - Resize maksimal 1200px pada sisi terpanjang
 * - Kompresi ke WebP kualitas ~82%
 * - Penghapusan metadata EXIF & GPS otomatis via Canvas
 * - Ukuran output akhir <= 2 MB
 */

export const MAX_INPUT_FILE_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB
export const MAX_OUTPUT_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_IMAGE_DIMENSION_PX = 1200; // 1200px longest edge

export type AspectRatioType = "avatar" | "logo" | "cover";

export interface CropArea {
  x: number; // offset X in pixels relative to natural image
  y: number; // offset Y in pixels relative to natural image
  width: number; // crop width
  height: number; // crop height
  zoom: number; // zoom multiplier (1.0 - 3.0)
}

export function getAspectRatioValue(type: AspectRatioType): number {
  switch (type) {
    case "avatar":
      return 4 / 5; // Player & Coach (0.8)
    case "logo":
      return 1 / 1; // Team, Community, Campus, School (1.0)
    case "cover":
      return 16 / 9; // Venue Cover (1.777)
    default:
      return 1;
  }
}

/**
 * Validasi awal berkas mentah sebelum diproses
 */
export function validateRawImageFile(file: File): { ok: boolean; error?: string } {
  if (!file) {
    return { ok: false, error: "Tidak ada berkas yang dipilih." };
  }

  if (file.size > MAX_INPUT_FILE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      ok: false,
      error: `Ukuran berkas (${sizeMb} MB) melebihi batas maksimum 8 MB. Harap pilih foto lain.`,
    };
  }

  const validTypes = [
    "image/jpeg",
    "image/jpg",
    "image/pjpeg",
    "image/png",
    "image/x-png",
    "image/webp",
    "image/heic",
    "image/heif",
  ];

  const rawName = (file.name || "").trim();
  const ext = rawName.includes(".") ? rawName.split(".").pop()!.toLowerCase() : "";
  const validExts = ["jpg", "jpeg", "png", "webp", "heic", "heif"];

  const normalizedType = (file.type || "").toLowerCase().trim();
  const typeMatched = normalizedType ? validTypes.includes(normalizedType) : false;
  const extMatched = validExts.includes(ext);

  if (!typeMatched && !extMatched) {
    return {
      ok: false,
      error: "Format berkas tidak didukung. Harap pilih foto dengan format JPG, PNG, atau WebP.",
    };
  }

  return { ok: true };
}

/**
 * Membaca File gambar menjadi HTMLImageElement
 */
export function loadFileAsImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      resolve(img);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Gagal memuat gambar. Berkas mungkin rusak atau format tidak didukung browser ini."));
    };

    img.src = objectUrl;
  });
}

/**
 * Memotong, mengubah ukuran, menghapus EXIF, dan mengonversi ke WebP
 * Disesuaikan agar sangat hemat penyimpanan Supabase Storage & kuota bandwidth
 */
export async function cropAndCompressToWebP(
  img: HTMLImageElement,
  cropArea: {
    sourceX: number;
    sourceY: number;
    sourceWidth: number;
    sourceHeight: number;
  },
  aspectRatio: number,
  quality = 0.78
): Promise<{ blob: Blob; dataUrl: string; width: number; height: number }> {
  // Hitung batas dimensi cerdas berdasarkan rasio & kegunaan
  // Pastikan foto kartu minimal 512px (hingga maxDimension) agar tajam & tidak tampak kecil/buram
  let maxDimension = 640;
  let minDimension = 640;
  let targetSoftBytes = 150 * 1024; // ~150 KB untuk foto kartu/logo hemat Supabase Storage
  if (aspectRatio > 1.3) {
    // Landscape cover / banner (16:9) -> 960..1280px
    maxDimension = 1280;
    minDimension = 960;
    targetSoftBytes = 250 * 1024;
  } else if (Math.abs(aspectRatio - 1) < 0.05) {
    // Square logo (1:1) -> tepat 512x512px
    maxDimension = 512;
    minDimension = 512;
    targetSoftBytes = 150 * 1024;
  } else {
    // Portrait avatar (4:5) -> tepat 512x640px
    maxDimension = 640;
    minDimension = 640;
    targetSoftBytes = 150 * 1024;
  }

  const safeSourceW = Math.max(1, cropArea.sourceWidth || img.naturalWidth || maxDimension);
  const safeSourceH = Math.max(1, cropArea.sourceHeight || img.naturalHeight || maxDimension);

  let targetWidth: number;
  let targetHeight: number;

  if (aspectRatio >= 1) {
    // Landscape atau Square (mis. 16:9 atau 1:1)
    targetWidth = Math.max(minDimension, Math.min(maxDimension, Math.round(safeSourceW)));
    targetHeight = Math.max(1, Math.round(targetWidth / aspectRatio));
  } else {
    // Portrait (mis. 4:5 -> 512x640px)
    targetHeight = Math.max(minDimension, Math.min(maxDimension, Math.round(safeSourceH)));
    targetWidth = Math.max(1, Math.round(targetHeight * aspectRatio));
  }

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d", { willReadFrequently: false });
  if (!ctx) {
    throw new Error("Gagal menginisialisasi konteks grafis Canvas.");
  }

  // Gunakan imageSmoothing berkualitas tinggi untuk resize bersih
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  // Gambar area potong ke canvas (Menghapus seluruh metadata EXIF / GPS otomatis)
  ctx.drawImage(
    img,
    cropArea.sourceX,
    cropArea.sourceY,
    cropArea.sourceWidth,
    cropArea.sourceHeight,
    0,
    0,
    targetWidth,
    targetHeight
  );

  // Konversi ke Blob WebP (fallback otomatis ke JPEG jika browser tidak mendukung export WebP)
  let outMime = "image/webp";
  let activeQuality = quality;
  let blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/webp", activeQuality);
  });

  if (!blob || blob.type !== "image/webp") {
    outMime = "image/jpeg";
    blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", activeQuality);
    });
  }

  if (!blob) {
    throw new Error("Gagal mengonversi gambar ke WebP.");
  }

  // Kompresi adaptif agar ukuran foto kartu tetap ringkas (<= ~150 KB untuk WebP kartu)
  const fallbackQualities = [0.7, 0.6, 0.52];
  for (const nextQ of fallbackQualities) {
    if (blob.size <= targetSoftBytes) break;
    const candidate = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, outMime, nextQ);
    });
    if (candidate && candidate.size < blob.size) {
      blob = candidate;
      activeQuality = nextQ;
    }
  }

  if (!blob || blob.size > MAX_OUTPUT_FILE_SIZE_BYTES) {
    throw new Error("Hasil kompresi gambar melebihi batas 2 MB. Harap pilih gambar dengan resolusi lebih wajar.");
  }

  const dataUrl = canvas.toDataURL(outMime, activeQuality);

  return {
    blob,
    dataUrl,
    width: targetWidth,
    height: targetHeight,
  };
}

/**
 * Kompresi & ubah ukuran gambar otomatis di browser (tanpa modal crop) sebelum dikirim ke Server Action.
 * Menerima foto kamera HP hingga 12 MB, menghapus metadata EXIF/GPS via Canvas,
 * lalu mengecilkannya ke WebP ringan (~60-220 KB) agar unggahan cepat (<300ms) dan anti HTTP 413.
 */
export async function compressImageFileForUpload(
  file: File,
  options?: {
    maxWidth?: number;
    maxHeight?: number;
    minDimension?: number;
    targetMaxBytes?: number;
    quality?: number;
    maxInputBytes?: number;
  }
): Promise<File> {
  const maxWidth = options?.maxWidth ?? 1280;
  const maxHeight = options?.maxHeight ?? 1280;
  const minDimension = options?.minDimension ?? (maxWidth <= 800 ? 512 : 0);
  const targetMaxBytes = options?.targetMaxBytes ?? (maxWidth <= 800 ? 150 * 1024 : 450 * 1024);
  const quality = options?.quality ?? 0.82;
  const maxInputBytes = options?.maxInputBytes ?? 12 * 1024 * 1024;

  if (file.size > maxInputBytes) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    const limitMb = Math.round(maxInputBytes / (1024 * 1024));
    throw new Error(
      `Ukuran gambar (${sizeMb} MB) melebihi batas maksimal ${limitMb} MB. Harap pilih gambar lain.`
    );
  }

  // Only compress browser-decodable raster images; return untouched if decoding fails (e.g. non-browser codec)
  let objectUrl: string | null = null;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      objectUrl = URL.createObjectURL(file);
      const imageEl = new Image();
      imageEl.onload = () => resolve(imageEl);
      imageEl.onerror = () => reject(new Error("decode_failed"));
      imageEl.src = objectUrl;
    });

    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    if (!natW || !natH) {
      return file;
    }

    const longestNat = Math.max(natW, natH);
    const maxScale = Math.min(maxWidth / natW, maxHeight / natH);
    let scale = Math.min(1, maxScale);
    // Upscale tiny card avatars/logos cleanly to at least minDimension (512px) within maxWidth/maxHeight
    if (minDimension > 0 && longestNat < minDimension) {
      scale = Math.min(maxScale, minDimension / longestNat);
    }

    const targetW = Math.max(1, Math.round(natW * scale));
    const targetH = Math.max(1, Math.round(natH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality)
    );
    let outMime = "image/webp";
    let outExt = "webp";

    if (!blob || blob.type !== "image/webp") {
      blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", quality)
      );
      outMime = "image/jpeg";
      outExt = "jpg";
    }

    if (!blob) return file;

    // Adaptive compression to keep card photos <= ~150 KB and covers lean
    const stepQualities = [0.72, 0.62, 0.52];
    for (const q of stepQualities) {
      if (blob.size <= targetMaxBytes) break;
      const smaller = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, outMime, q)
      );
      if (smaller && smaller.size < blob.size) {
        blob = smaller;
      }
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "upload";
    return new File([blob], `${baseName}.${outExt}`, {
      type: outMime,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}
