import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { MAX_FILE_SIZE_BYTES, processAndUploadMedia } from "@/lib/services/media";
import { getProfileManagerRole } from "@/lib/services/managed-profiles";
import { checkSlidingRateLimit, isValidUuid } from "@/lib/security/hardening";
import { MediaPurposeSchema } from "@esport-sumbar/contracts";
import { CORRELATION_HEADER, getOrGenerateCorrelationId } from "@esport-sumbar/lib";

const MAX_MULTIPART_CONTENT_LENGTH = MAX_FILE_SIZE_BYTES + 1024 * 1024; // 5MB file + 1MB multipart overhead

export async function POST(req: NextRequest) {
  const correlationId = getOrGenerateCorrelationId(req.headers);

  try {
    // 1. Cek Content-Length sebelum membaca body ke memori (anti memory DoS)
    const contentLengthHeader = req.headers.get("content-length");
    if (contentLengthHeader) {
      const contentLength = Number(contentLengthHeader);
      if (Number.isFinite(contentLength) && contentLength > MAX_MULTIPART_CONTENT_LENGTH) {
        return NextResponse.json(
          { error: "Ukuran payload melebihi batas maksimum unggahan (5 MB)." },
          { status: 413, headers: { [CORRELATION_HEADER]: correlationId } }
        );
      }
    }

    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();

    const isPlaceholder = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").includes("placeholder");
    let accountId = authData?.user?.id;

    if (!accountId) {
      if (isPlaceholder) {
        accountId = "00000000-0000-0000-0000-000000000001";
      } else {
        return NextResponse.json(
          { error: "Akses ditolak: Anda harus masuk ke akun untuk mengunggah media." },
          { status: 401, headers: { [CORRELATION_HEADER]: correlationId } }
        );
      }
    }

    // 2. Rate limiting per pengguna
    const rate = checkSlidingRateLimit(`api-media-upload:${accountId}`, 15, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan unggah media. Coba lagi beberapa menit lagi." },
        {
          status: 429,
          headers: {
            [CORRELATION_HEADER]: correlationId,
            "Retry-After": String(rate.retryAfterSec),
          },
        }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const purposeRaw = (formData.get("purpose") as string) || "avatar";
    const profileId = String(formData.get("profileId") || "").trim();
    const oldPublicUrl = (formData.get("oldPublicUrl") as string) || null;
    const caption = (formData.get("caption") as string) || "";
    const sortOrder = parseInt((formData.get("sortOrder") as string) || "0", 10);

    if (!file) {
      return NextResponse.json(
        { error: "Berkas tidak ditemukan dalam formulir unggah." },
        { status: 400, headers: { [CORRELATION_HEADER]: correlationId } }
      );
    }

    // 3. Validasi ukuran berkas SEBELUM memanggil file.arrayBuffer()
    if (file.size === 0) {
      return NextResponse.json(
        { error: "Berkas media kosong." },
        { status: 400, headers: { [CORRELATION_HEADER]: correlationId } }
      );
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Ukuran berkas melebihi batas maksimum 5 MB." },
        { status: 413, headers: { [CORRELATION_HEADER]: correlationId } }
      );
    }

    // 4. Validasi ketat UUID profileId (mencegah path traversal storage)
    if (!isValidUuid(profileId)) {
      return NextResponse.json(
        { error: "ID profil target wajib berupa UUID yang valid." },
        { status: 400, headers: { [CORRELATION_HEADER]: correlationId } }
      );
    }

    // 5. Verifikasi kepemilikan / Co-Manager profil (anti IDOR)
    if (!isPlaceholder) {
      const managerRole = await getProfileManagerRole(accountId, profileId);
      if (!managerRole) {
        return NextResponse.json(
          { error: "Akses ditolak: Anda tidak memiliki izin mengunggah media untuk profil ini." },
          { status: 403, headers: { [CORRELATION_HEADER]: correlationId } }
        );
      }
    }

    const purposeParse = MediaPurposeSchema.safeParse(purposeRaw);
    if (!purposeParse.success) {
      return NextResponse.json(
        { error: `Tujuan media '${purposeRaw}' tidak didukung. Pilihan: avatar, cover, evidence, gallery.` },
        { status: 400, headers: { [CORRELATION_HEADER]: correlationId } }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const storageClient = isPlaceholder ? supabase : createAdminClient();
    const result = await processAndUploadMedia(
      {
        fileBuffer: buffer,
        fileName: file.name,
        purpose: purposeParse.data,
        profileId,
        accountId,
        oldPublicUrl,
        caption,
        sortOrder,
      },
      storageClient
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400, headers: { [CORRELATION_HEADER]: correlationId } }
      );
    }

    return NextResponse.json(result, {
      status: 200,
      headers: { [CORRELATION_HEADER]: correlationId },
    });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Terjadi kesalahan internal";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500, headers: { [CORRELATION_HEADER]: correlationId } }
    );
  }
}
