import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import {
  isValidUuid,
  checkSlidingRateLimit,
  extractClientIp,
} from "@/lib/security/hardening";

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


export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
      return NextResponse.json({ profile: null, request: null }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const targetProfileId = searchParams.get("profile_id");

    let query = supabase
      .from("profiles")
      .select("*")
      .eq("account_id", authData.user.id);

    if (targetProfileId) {
      if (!isValidUuid(targetProfileId)) {
        return NextResponse.json({ error: "Profile ID tidak valid." }, { status: 400 });
      }
      query = query.eq("id", targetProfileId);
    } else {
      query = query.order("created_at", { ascending: false });
    }

    const { data: profiles, error: profileErr } = await query;

    if (profileErr || !profiles || profiles.length === 0) {
      return NextResponse.json({ profile: null, request: null });
    }

    const activeProfile: any = profiles[0];

    // Ambil nama wilayah jika ada region_id
    let regionName = "Sumatera Barat";
    let regionCode = "SB";
    if (activeProfile.region_id) {
      const { data: reg } = await supabase
        .from("regions")
        .select("name, code")
        .eq("id", activeProfile.region_id)
        .maybeSingle();
      if (reg) {
        regionName = reg.name;
        regionCode = reg.code;
      }
    }

    // Ambil game jika ada main_game_id
    let gameName = "Esport";
    if (activeProfile.main_game_id) {
      const { data: gm } = await supabase
        .from("games")
        .select("name")
        .eq("id", activeProfile.main_game_id)
        .maybeSingle();
      if (gm) {
        gameName = gm.name;
      }
    }

    // Ambil permohonan verifikasi terakhir
    const { data: requests } = await supabase
      .from("verification_requests")
      .select("*")
      .eq("profile_id", activeProfile.id)
      .order("submitted_at", { ascending: false })
      .limit(1);

    const latestRequest = requests && requests.length > 0 ? requests[0] : null;

    return NextResponse.json({
      profile: {
        id: activeProfile.id,
        displayName: activeProfile.display_name,
        ign: activeProfile.ign,
        esportId: activeProfile.esport_id,
        entityType: activeProfile.entity_type,
        regionId: activeProfile.region_id,
        regionName,
        regionCode,
        gameName,
        verificationStatus: activeProfile.verification_status,
        rarityTier: activeProfile.rarity_tier,
      },
      request: latestRequest
        ? {
            id: latestRequest.id,
            status: latestRequest.status,
            notes: latestRequest.notes,
            submittedAt: latestRequest.submitted_at,
            decidedAt: latestRequest.decided_at,
            evidenceFiles: Array.isArray(latestRequest.evidence_files)
              ? latestRequest.evidence_files
              : [],
            revisionFields: Array.isArray(latestRequest.revision_fields_jsonb)
              ? latestRequest.revision_fields_jsonb
              : [],
          }
        : null,
    });
  } catch (err: any) {
    console.error("API /api/me/verification error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { profileId, regionId, notes, evidenceFiles } = body;

    if (!isValidUuid(profileId)) {
      return NextResponse.json({ error: "Profile ID tidak valid." }, { status: 400 });
    }

    const rate = checkSlidingRateLimit(
      `verify:${authData.user.id}:${extractClientIp(request.headers)}`,
      5,
      10 * 60 * 1000
    );
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak pengajuan verifikasi. Coba lagi beberapa menit lagi." },
        { status: 429 }
      );
    }

    // Strictly validate evidence file paths belong to caller's own folder (prevents cross-user signing IDOR & path hijack)
    const rawFiles = Array.isArray(evidenceFiles) ? evidenceFiles.slice(0, 8) : [];
    if (rawFiles.length === 0) {
      return NextResponse.json(
        { error: "Minimal 1 berkas bukti verifikasi wajib disertakan." },
        { status: 400 }
      );
    }

    const safeEvidenceFiles: Array<{ name: string; path: string; size: string }> = [];
    for (const item of rawFiles) {
      const rawPath =
        typeof item?.path === "string"
          ? item.path.trim()
          : typeof item?.url === "string"
          ? item.url.trim()
          : "";
      if (
        !rawPath ||
        rawPath.includes("..") ||
        rawPath.includes("\\") ||
        rawPath.includes("?") ||
        rawPath.includes("#") ||
        /[\u0000-\u001F\u007F]/.test(rawPath)
      ) {
        return NextResponse.json(
          { error: "Lokasi berkas bukti verifikasi tidak valid." },
          { status: 400 }
        );
      }
      const allowedPrefix = `${authData.user.id}/`;
      if (!rawPath.startsWith(allowedPrefix)) {
        return NextResponse.json(
          { error: "Lokasi berkas bukti harus berada di dalam direktori penyimpanan akun Anda." },
          { status: 400 }
        );
      }
      if (!/\.(jpg|jpeg|png|webp|pdf)$/i.test(rawPath)) {
        return NextResponse.json(
          { error: "Ekstensi berkas bukti wajib berupa JPG, JPEG, PNG, WebP, atau PDF." },
          { status: 400 }
        );
      }
      safeEvidenceFiles.push({
        name: typeof item?.name === "string" && item.name.trim() ? item.name.trim().slice(0, 120) : "Berkas Bukti",
        path: rawPath,
        size: typeof item?.size === "string" ? item.size.slice(0, 32) : "",
      });
    }

    // Verifikasi bahwa user adalah pemilik profil & cek status kelayakan
    const { data: profile } = await supabase
      .from("profiles")
      .select("id, region_id, verification_status")
      .eq("id", profileId)
      .eq("account_id", authData.user.id)
      .single();

    if (!profile) {
      return NextResponse.json({ error: "Profile not found or access denied" }, { status: 403 });
    }

    if (profile.verification_status === "suspended") {
      return NextResponse.json(
        { error: "Profil sedang ditangguhkan dan tidak dapat mengajukan verifikasi." },
        { status: 403 }
      );
    }
    if (profile.verification_status === "verified") {
      return NextResponse.json({ error: VERIFIED_LOCK_MESSAGE }, { status: 409 });
    }
    if (
      profile.verification_status === "submitted" ||
      profile.verification_status === "under_review"
    ) {
      return NextResponse.json({ error: PENDING_LOCK_MESSAGE }, { status: 409 });
    }

    // Kunci keras anti-duplikasi langsung terhadap public.verification_requests
    const admin = createAdminClient();
    const { data: activeRows } = await (admin.from("verification_requests") as any)
      .select("id, status")
      .eq("profile_id", profileId)
      .in("status", ["submitted", "under_review"])
      .limit(1);

    if (Array.isArray(activeRows) && activeRows.length > 0) {
      await (admin.from("profiles") as any)
        .update({
          verification_status: "submitted",
          updated_at: new Date().toISOString(),
        })
        .eq("id", profileId);

      return NextResponse.json({ error: PENDING_LOCK_MESSAGE }, { status: 409 });
    }

    const effectiveRegionId = profile.region_id || regionId;

    // Masukkan ke verification_requests
    const { data: inserted, error: insertErr } = await supabase
      .from("verification_requests")
      .insert({
        profile_id: profileId,
        region_id: effectiveRegionId,
        status: "submitted",
        notes: typeof notes === "string" ? notes.slice(0, 1000) : "",
        evidence_files: safeEvidenceFiles,
        submitted_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (insertErr) {
      if (isUniqueVerificationViolation(insertErr)) {
        await (admin.from("profiles") as any)
          .update({
            verification_status: "submitted",
            updated_at: new Date().toISOString(),
          })
          .eq("id", profileId);
        return NextResponse.json({ error: PENDING_LOCK_MESSAGE }, { status: 409 });
      }
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }

    // Perbarui status profil ke submitted
    const { error: profUpdErr } = await supabase
      .from("profiles")
      .update({
        verification_status: "submitted",
        updated_at: new Date().toISOString(),
      })
      .eq("id", profileId);

    if (profUpdErr) {
      return NextResponse.json({ error: profUpdErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, request: inserted });
  } catch (err: any) {
    console.error("API POST /api/me/verification error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
