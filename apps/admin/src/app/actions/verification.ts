"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePlatformAdmin } from "@/lib/auth/admin-guard";
import { recordAuditLog } from "@esport-sumbar/domain";

export interface VerificationReviewInput {
  requestId: string;
  profileId?: string;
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

export async function transitionVerificationAction(
  input: VerificationReviewInput
): Promise<VerificationActionResult> {
  if ((!input.requestId && !input.profileId) || !input.newStatus) {
    return { success: false, error: "ID permohonan/profil dan target status wajib ditentukan." };
  }

  if (
    ["revision_requested", "rejected", "suspended"].includes(input.newStatus) &&
    (!input.reason || !input.reason.trim())
  ) {
    return { success: false, error: "Alasan keputusan telaah wajib disertakan." };
  }

  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) {
      return { success: false, error: auth.error };
    }
    const reviewerId = auth.adminId;

    // Use admin client with service role to execute review safely
    const adminDb = createAdminClient();

    // 1. Resolusi Target Profile & Request Record
    let requestRecord: any = null;
    let targetProfileId = input.profileId;
    let targetAccountId: string | null = null;

    // Cek verification_requests berdasarkan requestId
    if (input.requestId) {
      const { data: reqById } = await adminDb
        .from("verification_requests")
        .select("id, profile_id, status, profiles(id, account_id)")
        .eq("id", input.requestId)
        .maybeSingle();

      if (reqById) {
        requestRecord = reqById;
        targetProfileId = reqById.profile_id;
        targetAccountId = (reqById as any)?.profiles?.account_id || null;
      }
    }

    // Jika tidak ditemukan di verification_requests berdasarkan id, periksa apakah input.requestId adalah profile_id
    if (!requestRecord && input.requestId) {
      const { data: reqByProf } = await adminDb
        .from("verification_requests")
        .select("id, profile_id, status, profiles(id, account_id)")
        .eq("profile_id", input.requestId)
        .maybeSingle();

      if (reqByProf) {
        requestRecord = reqByProf;
        targetProfileId = reqByProf.profile_id;
        targetAccountId = (reqByProf as any)?.profiles?.account_id || null;
      } else {
        targetProfileId = input.requestId;
      }
    }

    if (!targetProfileId && input.profileId) {
      targetProfileId = input.profileId;
    }

    if (!targetProfileId) {
      return { success: false, error: "Profil target tidak dapat diidentifikasi." };
    }

    // Ambil data profil jika account_id atau region_id belum diketahui
    let targetRegionId: string | null = null;
    const { data: profData } = await adminDb
      .from("profiles")
      .select("id, account_id, region_id, verification_status")
      .eq("id", targetProfileId)
      .maybeSingle();

    if (profData) {
      targetAccountId = profData.account_id;
      targetRegionId = profData.region_id;
    }

    // 2. Integritas Admin (Bagian 11.2): Admin dilarang memverifikasi atau mengubah status akun miliknya sendiri
    if (reviewerId && (reviewerId === targetAccountId || reviewerId === targetProfileId)) {
      return {
        success: false,
        error: "Pelanggaran Integritas: Administrator dilarang memverifikasi atau mengubah status akun miliknya sendiri.",
      };
    }

    // 3. Eksekusi pembaruan status verifikasi langsung melalui Service Role
    const now = new Date().toISOString();

    // Generate nomor lencana resmi bila disetujui
    const generatedBadgeNo =
      input.badgeNo ||
      (input.newStatus === "verified"
        ? `ESP-SB-VER-${new Date().getFullYear()}-${targetProfileId.slice(-4).toUpperCase()}`
        : null);

    // Perbarui tabel profiles agar profil publik dan kartu langsung terverifikasi
    const profileUpdates: any = {
      verification_status: input.newStatus,
      updated_at: now,
    };

    if (input.newStatus === "verified") {
      profileUpdates.verified_at = now;
      profileUpdates.verified_badge_no = generatedBadgeNo;
    } else {
      profileUpdates.verified_at = null;
      profileUpdates.verified_badge_no = null;
    }

    const { error: profErr } = await adminDb
      .from("profiles")
      .update(profileUpdates)
      .eq("id", targetProfileId);

    if (profErr) {
      console.error("Gagal memperbarui status profil di Supabase:", profErr);
      return { success: false, error: `Gagal memperbarui status profil: ${profErr.message}` };
    }

    // Perbarui atau sisipkan riwayat di verification_requests
    if (requestRecord) {
      const { error: updateErr } = await adminDb
        .from("verification_requests")
        .update({
          status: input.newStatus,
          decided_at: now,
          current_reviewer_id: reviewerId || null,
          notes: input.reason || input.notes || null,
          updated_at: now,
        } as any)
        .eq("id", requestRecord.id);

      if (updateErr) {
        console.warn("Gagal memperbarui verification_requests:", updateErr);
      }
    } else {
      // Sisipkan baris permohonan agar jejak verifikasi tercatat di tabel verification_requests
      try {
        await adminDb
          .from("verification_requests")
          .insert({
            profile_id: targetProfileId,
            region_id: targetRegionId || "reg-pdg",
            status: input.newStatus,
            submitted_at: now,
            decided_at: now,
            current_reviewer_id: reviewerId || null,
            notes: input.reason || input.notes || null,
          } as any);
      } catch (e: unknown) {
        console.warn("Gagal menyisipkan entri verification_requests:", e);
      }
    }

    // 4. Jejak Audit Append-Only (Bagian 11.2): Seluruh aksi administratif wajib tercatat
    try {
      await recordAuditLog(adminDb as any, {
        actorId: reviewerId,
        actorRole: "platform_admin",
        action: `verification_${input.newStatus}`,
        entityType: "verification_request",
        entityId: requestRecord ? requestRecord.id : targetProfileId,
        previousStatus: requestRecord?.status || profData?.verification_status || "unverified",
        newStatus: input.newStatus,
        reason: input.reason || input.notes || `Keputusan verifikasi: ${input.newStatus}`,
        details: {
          targetProfileId,
          targetAccountId,
          previousStatus: requestRecord?.status || profData?.verification_status,
          newStatus: input.newStatus,
          reason: input.reason || null,
          notes: input.notes || null,
          badgeNo: generatedBadgeNo,
        },
      });
    } catch (auditErr) {
      console.warn("Audit log warning:", auditErr);
    }

    revalidatePath("/verification");
    revalidatePath("/users");
    revalidatePath("/");

    return {
      success: true,
      message: `Status verifikasi berhasil diperbarui menjadi "${input.newStatus}".`,
      newStatus: input.newStatus,
      badgeNo: generatedBadgeNo || undefined,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Terjadi kesalahan internal";
    console.error("transitionVerificationAction error:", errorMsg);
    return { success: false, error: errorMsg };
  }
}

export async function getVerificationQueueAction() {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) {
      return { success: false, items: [], error: auth.error };
    }

    const adminDb = createAdminClient();

    // 1. Ambil permohonan dari tabel verification_requests
    const { data: requests, error: reqErr } = await adminDb
      .from("verification_requests")
      .select("id, profile_id, status, submitted_at, notes, evidence_files, profiles(id, account_id, display_name, ign, entity_type, esport_id, rarity_tier, avatar_url, bio, games(name), regions(name, code))")
      .order("submitted_at", { ascending: true });

    const items: any[] = [];
    const seenProfileIds = new Set<string>();

    if (!reqErr && requests && requests.length > 0) {
      requests.forEach((q: any) => {
        const prof = q.profiles || {};
        if (q.profile_id) seenProfileIds.add(q.profile_id);
        items.push({
          id: q.id,
          profileId: q.profile_id,
          name: prof.display_name || "Tanpa Nama",
          ign: prof.ign || "-",
          esportId: prof.esport_id || "-",
          type: prof.entity_type || "player",
          game: prof.games?.name || "Esport",
          region: prof.regions?.name || "Sumatera Barat",
          regionCode: prof.regions?.code || "SB",
          status: q.status || "submitted",
          submittedDate: q.submitted_at || new Date().toISOString(),
          notes: q.notes || "",
          documents: Array.isArray(q.evidence_files) && q.evidence_files.length > 0
            ? q.evidence_files.map((f: any, idx: number) => ({
                type: f.type || "dokumen_bukti",
                title: f.title || f.name || `Dokumen Bukti #${idx + 1}`,
                url: f.url || "/brand/og-image.png",
                fileSize: f.size || "1.2 MB",
              }))
            : [
                {
                  type: "identitas_resmi",
                  title: "Kartu Digital Terdaftar",
                  url: prof.avatar_url || "/brand/og-image.png",
                  fileSize: "100% Data Lengkap",
                },
              ],
        });
      });
    }

    // 2. Sertakan juga profil yang belum memiliki permohonan resmi di tabel verification_requests
    const { data: allProfiles } = await adminDb
      .from("profiles")
      .select("id, account_id, display_name, ign, entity_type, esport_id, rarity_tier, avatar_url, bio, verification_status, created_at, games(name), regions(name, code)")
      .order("created_at", { ascending: false });

    (allProfiles || []).forEach((p: any) => {
      if (!seenProfileIds.has(p.id)) {
        items.push({
          id: p.id,
          profileId: p.id,
          name: p.display_name || "Tanpa Nama",
          ign: p.ign || "-",
          esportId: p.esport_id || "-",
          type: p.entity_type || "player",
          game: p.games?.name || "Esport",
          region: p.regions?.name || "Sumatera Barat",
          regionCode: p.regions?.code || "SB",
          status: p.verification_status || "unverified",
          submittedDate: p.created_at || new Date().toISOString(),
          notes: "Profil terdaftar baru, verifikasi status langsung.",
          documents: [
            {
              type: "identitas_resmi",
              title: "Kartu Digital Terdaftar",
              url: p.avatar_url || "/brand/og-image.png",
              fileSize: "100% Data Lengkap",
            },
          ],
        });
      }
    });

    return { success: true, items };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal memuat antrean verifikasi";
    return { success: false, items: [], error: errorMsg };
  }
}

async function signEvidenceDocuments(adminDb: ReturnType<typeof createAdminClient>, evidenceFiles: any[]) {
  if (!Array.isArray(evidenceFiles) || evidenceFiles.length === 0) return [];
  const signedDocs = await Promise.all(
    evidenceFiles.map(async (f: any, idx: number) => {
      const rawUrl = typeof f === "string" ? f : f?.path || f?.url || "";
      let resolvedUrl = rawUrl || "/brand/og-image.png";
      if (rawUrl && !rawUrl.startsWith("http://") && !rawUrl.startsWith("https://") && !rawUrl.startsWith("/")) {
        try {
          const { data: signed } = await adminDb.storage
            .from("evidence")
            .createSignedUrl(rawUrl, 60);
          if (signed?.signedUrl) {
            resolvedUrl = signed.signedUrl;
          }
        } catch {
          // fallback raw
        }
      }
      return {
        type: f?.type || "dokumen_bukti",
        title: f?.title || f?.name || `Dokumen Bukti #${idx + 1}`,
        url: resolvedUrl,
        fileSize: f?.size || "Berkas Privat",
      };
    })
  );
  return signedDocs;
}

export async function getVerificationDetailAction(id: string) {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) {
      return { success: false, currentAdminId: null, item: null, error: auth.error };
    }

    const adminDb = createAdminClient();
    const currentAdminId = auth.adminId;

    // 1. Cek dari permohonan verifikasi
    const { data: request } = await adminDb
      .from("verification_requests")
      .select("*, profiles(*, regions(name, code), games(name))")
      .or(`id.eq.${id},profile_id.eq.${id}`)
      .maybeSingle();

    if (request) {
      const prof = (request as any).profiles;
      const submittedIso = request.submitted_at || request.created_at || new Date().toISOString();
      const signedDocs = await signEvidenceDocuments(
        adminDb,
        Array.isArray(request.evidence_files) ? (request.evidence_files as any[]) : []
      );
      return {
        success: true,
        currentAdminId,
        item: {
          id: request.id,
          profileId: request.profile_id,
          accountId: prof?.account_id,
          name: prof?.display_name || "Tanpa Nama",
          displayName: prof?.display_name || "Tanpa Nama",
          ign: prof?.ign || "-",
          esportId: prof?.esport_id || "-",
          type: prof?.entity_type || "player",
          game: prof?.games?.name || "Esport",
          region: prof?.regions?.name || "Sumatera Barat",
          regionCode: prof?.regions?.code || "SB",
          status: request.status,
          submittedDate: submittedIso,
          submittedAtIso: submittedIso,
          notes: request.notes || "",
          evidenceFiles: request.evidence_files || [],
          bio: prof?.bio,
          avatarUrl: prof?.avatar_url,
          rarityTier: prof?.rarity_tier || "rookie",
          attributes: prof?.attributes || {},
          documents: signedDocs,
        },
      };
    }

    // 2. Fallback: ambil data profil langsung
    const { data: profile } = await adminDb
      .from("profiles")
      .select("*, regions(name, code), games(name)")
      .eq("id", id)
      .maybeSingle();

    if (profile) {
      const createdIso = profile.created_at || new Date().toISOString();
      return {
        success: true,
        currentAdminId,
        item: {
          id: profile.id,
          profileId: profile.id,
          accountId: profile.account_id,
          name: profile.display_name || "Tanpa Nama",
          displayName: profile.display_name || "Tanpa Nama",
          ign: profile.ign || "-",
          esportId: profile.esport_id || "-",
          type: profile.entity_type || "player",
          game: (profile.games as any)?.name || "Esport",
          region: (profile.regions as any)?.name || "Sumatera Barat",
          regionCode: (profile.regions as any)?.code || "SB",
          status: profile.verification_status || "unverified",
          submittedDate: createdIso,
          submittedAtIso: createdIso,
          notes: "Profil terdaftar baru, verifikasi status langsung.",
          evidenceFiles: [],
          bio: profile.bio,
          avatarUrl: profile.avatar_url,
          rarityTier: profile.rarity_tier || "rookie",
          attributes: profile.attributes || {},
          documents: [
            {
              type: "identitas_resmi",
              title: "Kartu Digital Terdaftar",
              url: profile.avatar_url || "/brand/og-image.png",
              fileSize: "Data Profil",
            },
          ],
        },
      };
    }

    return { success: false, currentAdminId, item: null, error: "Data permohonan tidak ditemukan" };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal memuat detail verifikasi";
    return { success: false, currentAdminId: null, item: null, error: errorMsg };
  }
}
