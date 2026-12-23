"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePlatformAdmin } from "@/lib/auth/admin-guard";
import {
  recordAuditLog,
  triggerTagRevalidation,
  isValidSpecialCardType,
  type SpecialCardType,
} from "@esport-sumbar/domain";
import { isValidUuid, sanitizeSafeUrl } from "@/lib/security/hardening";
import { sendAdminInAppNotification } from "@/lib/in-app-notify";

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

export interface SignedEvidenceDocument {
  type: string;
  title: string;
  url: string | null;
  fileSize: string;
  unavailableReason?: string;
}

export interface AdminProfilePrivateSummary {
  managerName: string | null;
  managerRole: string | null;
  whatsappE164: string | null;
  managerWhatsapp: string | null;
  contactEmail: string | null;
  addressStreet: string | null;
}

export interface PendingOrganizationItem {
  id: string;
  accountId: string;
  displayName: string;
  esportId: string;
  entityType: "organizer" | "community" | "school" | "campus" | "venue";
  region: string;
  regionCode: string;
  game: string;
  bio: string;
  avatarUrl: string | null;
  email: string;
  attributes: Record<string, any>;
  socialLinks: Record<string, string>;
  verificationStatus: string;
  specialCardType: SpecialCardType | null;
  specialCardLabel: string | null;
  privateContact: AdminProfilePrivateSummary | null;
  approvalStatus: "pending_approval" | "approved" | "rejected";
  approvalNotes: string | null;
  approvedAt: string | null;
  termsAcceptedAt: string | null;
  termsVersion: string | null;
  createdAt: string;
}

const ORG_ENTITY_TYPES = ["organizer", "community", "school", "campus", "venue"] as const;

function isSafeOwnerStoragePath(rawPath: string, ownerAccountId: string | null | undefined): boolean {
  if (!ownerAccountId || !rawPath) return false;
  const trimmed = rawPath.trim();
  if (
    !trimmed ||
    trimmed.startsWith("/") ||
    trimmed.includes("..") ||
    trimmed.includes("\\") ||
    /[\u0000-\u001F\u007F]/.test(trimmed)
  ) {
    return false;
  }
  return trimmed.startsWith(`${ownerAccountId}/`);
}

async function signEvidenceDocuments(
  adminDb: ReturnType<typeof createAdminClient>,
  evidenceFiles: any[],
  ownerAccountId?: string | null
): Promise<SignedEvidenceDocument[]> {
  if (!Array.isArray(evidenceFiles) || evidenceFiles.length === 0) return [];

  const signedDocs = await Promise.all(
    evidenceFiles.map(async (f: any, idx: number): Promise<SignedEvidenceDocument> => {
      if (f && typeof f === "object" && f.purged === true) {
        return {
          type: "arsip_terhapus",
          title: `Dokumen Bukti #${idx + 1} (Terhapus sesuai retensi 90 hari UU PDP)`,
          url: null,
          fileSize: "Terhapus",
          unavailableReason: "Berkas bukti telah dihapus otomatis sesuai retensi UU PDP.",
        };
      }

      const rawValue =
        typeof f === "string" ? f.trim() : String(f?.path || f?.url || "").trim();
      const title = f?.title || f?.name || `Dokumen Bukti #${idx + 1}`;
      const type = f?.type || "dokumen_bukti";
      const fileSize = f?.size || "Berkas Privat";

      if (!rawValue) {
        return {
          type,
          title,
          url: null,
          fileSize,
          unavailableReason: "Lokasi berkas tidak tersedia.",
        };
      }

      // If already a remote URL, strictly allow only HTTPS URLs (never javascript:, http:, or relative paths)
      if (/^https?:\/\//i.test(rawValue)) {
        const safeHttps = sanitizeSafeUrl(rawValue, { allowRelative: false, requireHttps: true });
        return {
          type,
          title,
          url: safeHttps,
          fileSize,
          unavailableReason: safeHttps ? undefined : "Tautan berkas tidak memenuhi standar HTTPS.",
        };
      }

      // H-01 Security Fix: storage path MUST strictly belong to ownerAccountId/ and contain no traversal
      if (!isSafeOwnerStoragePath(rawValue, ownerAccountId)) {
        return {
          type,
          title,
          url: null,
          fileSize,
          unavailableReason: "Path berkas ditolak karena tidak cocok dengan folder pemilik akun.",
        };
      }

      let signedHttpsUrl: string | null = null;
      const candidateBuckets = ["evidence", "verification-proofs"];

      for (const bucket of candidateBuckets) {
        try {
          const { data: signed, error } = await adminDb.storage
            .from(bucket)
            .createSignedUrl(rawValue, 60);
          if (!error && signed?.signedUrl) {
            const validated = sanitizeSafeUrl(signed.signedUrl, {
              allowRelative: false,
              requireHttps: true,
            });
            if (validated) {
              signedHttpsUrl = validated;
              break;
            }
          }
        } catch {
          // try next bucket
        }
      }

      return {
        type,
        title,
        url: signedHttpsUrl,
        fileSize,
        unavailableReason: signedHttpsUrl
          ? undefined
          : "Gagal membuat tautan bertanda tangan dari Supabase Storage.",
      };
    })
  );

  return signedDocs;
}

async function computeVerifiedRarityTier(
  adminDb: ReturnType<typeof createAdminClient>,
  profileId: string,
  currentRarity?: string | null
): Promise<"rookie" | "contender" | "elite" | "legend"> {
  try {
    const { data: validatedAchievements } = await (adminDb as any)
      .from("achievements")
      .select("level")
      .eq("profile_id", profileId)
      .eq("validation_status", "validated");

    const list = Array.isArray(validatedAchievements) ? validatedAchievements : [];
    const hasHighLevel = list.some(
      (a: any) => a.level === "nasional" || a.level === "internasional"
    );

    if (list.length >= 3 || hasHighLevel || currentRarity === "legend") {
      return "legend";
    }
    if (list.length >= 1 || currentRarity === "elite") {
      return "elite";
    }
    return "contender";
  } catch {
    if (currentRarity === "legend" || currentRarity === "elite") {
      return currentRarity;
    }
    return "contender";
  }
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
    const auth = await requirePlatformAdmin({ fresh: true });
    if (!auth.ok) {
      return { success: false, error: auth.error };
    }
    const reviewerId = auth.adminId;
    const adminDb = createAdminClient();

    // 1. Resolusi Target Profile & Request Record
    let requestRecord: any = null;
    let targetProfileId = input.profileId;
    let targetAccountId: string | null = null;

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

    let targetRegionId: string | null = null;
    let currentRarity: string | null = null;
    let targetEntityType: string | null = null;
    let targetDisplayName = "Profil Anda";
    const { data: profData } = await adminDb
      .from("profiles")
      .select(
        "id, account_id, entity_type, region_id, verification_status, rarity_tier, display_name, ign, esport_id"
      )
      .eq("id", targetProfileId)
      .maybeSingle();

    if (profData) {
      targetAccountId = profData.account_id;
      targetRegionId = profData.region_id;
      currentRarity = profData.rarity_tier;
      targetEntityType = profData.entity_type;
      targetDisplayName = profData.ign || profData.display_name || "Profil Anda";
    }

    // 2. Integritas Admin (Bagian 11.2): Admin dilarang memverifikasi atau mengubah status akun miliknya sendiri
    if (reviewerId && (reviewerId === targetAccountId || reviewerId === targetProfileId)) {
      return {
        success: false,
        error:
          "Pelanggaran Integritas: Administrator dilarang memverifikasi atau mengubah status akun miliknya sendiri.",
      };
    }

    // 3. Eksekusi pembaruan status verifikasi langsung melalui Service Role
    const now = new Date().toISOString();
    const generatedBadgeNo =
      input.badgeNo ||
      (input.newStatus === "verified"
        ? `ESP-SB-VER-${new Date().getFullYear()}-${targetProfileId.slice(-4).toUpperCase()}`
        : null);

    const profileUpdates: any = {
      verification_status: input.newStatus,
      updated_at: now,
    };

    if (input.newStatus === "verified") {
      profileUpdates.verified_at = now;
      profileUpdates.verified_badge_no = generatedBadgeNo;
      // Aturan Kemurnian Rating V10: Verifikasi player tidak boleh menaikkan rarity/OVR tanpa pertandingan ber-rating.
      if (targetEntityType !== "player") {
        profileUpdates.rarity_tier = await computeVerifiedRarityTier(
          adminDb,
          targetProfileId,
          currentRarity
        );
      }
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

    if (requestRecord) {
      const { error: updateErr } = await adminDb
        .from("verification_requests")
        .update({
          status: input.newStatus,
          decided_at: now,
          reviewed_at: now,
          current_reviewer_id: reviewerId || null,
          notes: input.reason || input.notes || null,
          updated_at: now,
        } as any)
        .eq("id", requestRecord.id);

      if (updateErr && updateErr.code === "42703") {
        await adminDb
          .from("verification_requests")
          .update({
            status: input.newStatus,
            decided_at: now,
            current_reviewer_id: reviewerId || null,
            notes: input.reason || input.notes || null,
            updated_at: now,
          } as any)
          .eq("id", requestRecord.id);
      } else if (updateErr) {
        console.warn("Gagal memperbarui verification_requests:", updateErr);
      }

      // Tutup seluruh baris aktif sisa (submitted / under_review) untuk profile_id yang sama secara atomik
      try {
        const { error: closeRestErr } = await adminDb
          .from("verification_requests")
          .update({
            status: "expired",
            decided_at: now,
            reviewed_at: now,
            current_reviewer_id: reviewerId || null,
            notes: "Pengajuan duplikat ditutup otomatis bersamaan dengan keputusan verifikasi utama.",
            updated_at: now,
          } as any)
          .eq("profile_id", targetProfileId)
          .in("status", ["submitted", "under_review"])
          .neq("id", requestRecord.id);

        if (closeRestErr && closeRestErr.code === "42703") {
          await adminDb
            .from("verification_requests")
            .update({
              status: "expired",
              decided_at: now,
              current_reviewer_id: reviewerId || null,
              notes: "Pengajuan duplikat ditutup otomatis bersamaan dengan keputusan verifikasi utama.",
              updated_at: now,
            } as any)
            .eq("profile_id", targetProfileId)
            .in("status", ["submitted", "under_review"])
            .neq("id", requestRecord.id);
        }
      } catch (closeErr) {
        console.warn("Gagal menutup sisa pengajuan aktif duplikat:", closeErr);
      }
    } else {
      // Tutup seluruh pengajuan aktif yang mungkin masih terbuka untuk targetProfileId sebelum insert fallback
      let closedExisting = false;
      try {
        const { data: closedRows, error: closeAllErr } = await adminDb
          .from("verification_requests")
          .update({
            status: input.newStatus,
            decided_at: now,
            reviewed_at: now,
            current_reviewer_id: reviewerId || null,
            notes: input.reason || input.notes || null,
            updated_at: now,
          } as any)
          .eq("profile_id", targetProfileId)
          .in("status", ["submitted", "under_review"])
          .select("id");

        if (closeAllErr && closeAllErr.code === "42703") {
          const { data: fallbackClosed } = await adminDb
            .from("verification_requests")
            .update({
              status: input.newStatus,
              decided_at: now,
              current_reviewer_id: reviewerId || null,
              notes: input.reason || input.notes || null,
              updated_at: now,
            } as any)
            .eq("profile_id", targetProfileId)
            .in("status", ["submitted", "under_review"])
            .select("id");
          closedExisting = Array.isArray(fallbackClosed) && fallbackClosed.length > 0;
        } else {
          closedExisting = Array.isArray(closedRows) && closedRows.length > 0;
        }
      } catch (closeErr) {
        console.warn("Gagal menutup pengajuan aktif terbuka:", closeErr);
      }

      if (!closedExisting) {
        try {
          await adminDb.from("verification_requests").insert({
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
    }

    // 4. Jejak Audit Append-Only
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
          rarityTier: profileUpdates.rarity_tier || currentRarity,
          reason: input.reason || null,
          notes: input.notes || null,
          badgeNo: generatedBadgeNo,
        },
      });
    } catch (auditErr) {
      console.warn("Audit log warning:", auditErr);
    }

    // 5. Kirim Notifikasi In-App Real-Time ke Pemilik Akun
    if (targetAccountId) {
      const cleanNote = (input.reason || input.notes || "").trim();
      let notifType = "verification_approved";
      let notifTitle = "Verifikasi Profil Disetujui!";
      let notifBody = `Selamat! Profil ${targetDisplayName}${
        generatedBadgeNo ? ` (${generatedBadgeNo})` : ""
      } telah resmi terverifikasi oleh Admin ESPORT SUMBAR.`;
      let actionUrl = `/me/card?profile=${targetProfileId}`;

      if (input.newStatus === "revision_requested") {
        notifType = "verification_revision";
        notifTitle = "Perbaikan Berkas Verifikasi Diperlukan";
        notifBody = `Pengajuan verifikasi untuk ${targetDisplayName} memerlukan revisi: ${
          cleanNote || "Harap periksa kelengkapan berkas bukti Anda."
        }`;
        actionUrl = `/me/verification?profile=${targetProfileId}`;
      } else if (input.newStatus === "rejected") {
        notifType = "verification_rejected";
        notifTitle = "Pengajuan Verifikasi Ditolak";
        notifBody = `Pengajuan verifikasi untuk ${targetDisplayName} belum dapat disetujui Admin. Alasan: ${
          cleanNote || "Berkas belum memenuhi syarat verifikasi."
        }`;
        actionUrl = `/me/verification?profile=${targetProfileId}`;
      } else if (input.newStatus === "suspended") {
        notifType = "verification_suspended";
        notifTitle = "Status Profil Ditangguhkan Admin";
        notifBody = `Profil ${targetDisplayName} ditangguhkan sementara oleh Admin ESPORT SUMBAR. Alasan: ${
          cleanNote || "Evaluasi moderasi platform."
        }`;
        actionUrl = `/me/verification?profile=${targetProfileId}`;
      }

      await sendAdminInAppNotification(adminDb, {
        accountId: targetAccountId,
        type: notifType,
        title: notifTitle,
        body: notifBody,
        actionUrl,
        metadata: {
          profileId: targetProfileId,
          entityType: targetEntityType,
          decision: input.newStatus,
          badgeNo: generatedBadgeNo,
          reason: cleanNote || null,
        },
      });
    }

    try {
      await triggerTagRevalidation({ tags: ["profiles", "cards", "directory"] });
    } catch {
      // Best-effort cross-app revalidation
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

export async function getPendingOrganizationsAdminAction(): Promise<{
  success: boolean;
  items: PendingOrganizationItem[];
  pendingCount: number;
  error?: string;
}> {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) {
      return { success: false, items: [], pendingCount: 0, error: auth.error };
    }

    const adminDb = createAdminClient();
    let orgRes = await (adminDb as any)
      .from("profiles")
      .select(
        "id, account_id, display_name, esport_id, entity_type, bio, avatar_url, avatar_path, attributes, social_links_jsonb, verification_status, special_card_type, special_card_label, approval_status, approval_notes, approved_at, terms_accepted_at, terms_version, created_at, regions(name, code), games(name)"
      )
      .in("entity_type", [...ORG_ENTITY_TYPES])
      .order("created_at", { ascending: false })
      .limit(200);

    if (
      orgRes.error &&
      (orgRes.error.code === "42703" ||
        orgRes.error.code === "PGRST204" ||
        String(orgRes.error.message || "").includes("special_card_type") ||
        String(orgRes.error.message || "").includes("social_links_jsonb"))
    ) {
      orgRes = await (adminDb as any)
        .from("profiles")
        .select(
          "id, account_id, display_name, esport_id, entity_type, bio, avatar_url, avatar_path, attributes, verification_status, approval_status, approval_notes, approved_at, terms_accepted_at, terms_version, created_at, regions(name, code), games(name)"
        )
        .in("entity_type", [...ORG_ENTITY_TYPES])
        .order("created_at", { ascending: false })
        .limit(200);
    }

    if (orgRes.error) {
      return { success: false, items: [], pendingCount: 0, error: orgRes.error.message };
    }

    const rows: any[] = Array.isArray(orgRes.data) ? orgRes.data : [];
    const accountIds = Array.from(
      new Set(rows.map((r) => r.account_id).filter((v): v is string => typeof v === "string"))
    );
    const profileIds = Array.from(
      new Set(rows.map((r) => r.id).filter((v): v is string => typeof v === "string"))
    );

    const emailMap = new Map<string, string>();
    const privateMap = new Map<string, AdminProfilePrivateSummary>();

    const [accountsRes, privateRes] = await Promise.all([
      accountIds.length > 0
        ? adminDb.from("accounts").select("id, email").in("id", accountIds)
        : Promise.resolve({ data: [] as any[] }),
      profileIds.length > 0
        ? (adminDb as any)
            .from("profile_private")
            .select(
              "profile_id, manager_name, manager_role, whatsapp_e164, manager_whatsapp, contact_email, address_street"
            )
            .in("profile_id", profileIds)
        : Promise.resolve({ data: [] as any[] }),
    ]);

    (accountsRes.data || []).forEach((a: any) => {
      if (a?.id) emailMap.set(a.id, a.email || "-");
    });

    (privateRes.data || []).forEach((pr: any) => {
      if (!pr?.profile_id) return;
      privateMap.set(pr.profile_id, {
        managerName: pr.manager_name || null,
        managerRole: pr.manager_role || null,
        whatsappE164: pr.whatsapp_e164 || null,
        managerWhatsapp: pr.manager_whatsapp || null,
        contactEmail: pr.contact_email || null,
        addressStreet: pr.address_street || null,
      });
    });

    const items: PendingOrganizationItem[] = rows.map((p: any) => {
      const validSpecial = isValidSpecialCardType(p.special_card_type)
        ? (p.special_card_type as SpecialCardType)
        : null;
      return {
        id: p.id,
        accountId: p.account_id,
        displayName: p.display_name || "Organisasi Tanpa Nama",
        esportId: p.esport_id || "-",
        entityType: p.entity_type,
        region: p.regions?.name || "Sumatera Barat",
        regionCode: p.regions?.code || "SB",
        game: p.games?.name || "Multi-Game",
        bio: p.bio || "",
        avatarUrl: sanitizeSafeUrl(p.avatar_url || p.avatar_path, { requireHttps: true }),
        email: emailMap.get(p.account_id) || "-",
        attributes: p.attributes && typeof p.attributes === "object" ? p.attributes : {},
        socialLinks:
          p.social_links_jsonb && typeof p.social_links_jsonb === "object"
            ? p.social_links_jsonb
            : {},
        verificationStatus: p.verification_status || "unverified",
        specialCardType: validSpecial,
        specialCardLabel: validSpecial ? p.special_card_label || null : null,
        privateContact: privateMap.get(p.id) || null,
        approvalStatus:
          p.approval_status === "pending_approval" || p.approval_status === "rejected"
            ? p.approval_status
            : "approved",
        approvalNotes: p.approval_notes || null,
        approvedAt: p.approved_at || null,
        termsAcceptedAt: p.terms_accepted_at || null,
        termsVersion: p.terms_version || null,
        createdAt: p.created_at || new Date().toISOString(),
      };
    });

    // Sort pending_approval to top, oldest pending first
    items.sort((a, b) => {
      const weight = (s: string) => (s === "pending_approval" ? 0 : s === "rejected" ? 1 : 2);
      const diff = weight(a.approvalStatus) - weight(b.approvalStatus);
      if (diff !== 0) return diff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    const pendingCount = items.filter((i) => i.approvalStatus === "pending_approval").length;
    return { success: true, items, pendingCount };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal memuat daftar persetujuan organisasi";
    return { success: false, items: [], pendingCount: 0, error: errorMsg };
  }
}

export async function decideOrganizationApprovalAction(
  profileId: string,
  decision: "approved" | "rejected",
  notes?: string
): Promise<{
  success: boolean;
  status?: "approved" | "rejected";
  message?: string;
  error?: string;
}> {
  try {
    const auth = await requirePlatformAdmin({ fresh: true });
    if (!auth.ok) {
      return { success: false, error: auth.error };
    }

    if (!isValidUuid(profileId)) {
      return { success: false, error: "ID profil organisasi tidak valid." };
    }

    const cleanNotes = (notes || "").trim();
    if (decision === "rejected" && !cleanNotes) {
      return { success: false, error: "Alasan penolakan organisasi wajib diisi." };
    }

    const adminDb = createAdminClient();
    const { data: prof, error: fetchErr } = await (adminDb as any)
      .from("profiles")
      .select("id, account_id, display_name, entity_type, esport_id, approval_status")
      .eq("id", profileId)
      .maybeSingle();

    if (fetchErr || !prof) {
      return { success: false, error: fetchErr?.message || "Profil organisasi tidak ditemukan." };
    }

    const now = new Date().toISOString();
    const { error: updateErr } = await (adminDb as any)
      .from("profiles")
      .update({
        approval_status: decision,
        approved_by_admin_id: auth.adminId,
        approved_at: decision === "approved" ? now : null,
        approval_notes: cleanNotes || null,
        updated_at: now,
      })
      .eq("id", profileId);

    if (updateErr) {
      return { success: false, error: `Gagal memperbarui status persetujuan: ${updateErr.message}` };
    }

    await recordAuditLog(adminDb as any, {
      actorId: auth.adminId,
      actorRole: "platform_admin",
      action: decision === "approved" ? "organization_approved" : "organization_rejected",
      entityType: "profile",
      entityId: profileId,
      previousStatus: prof.approval_status || "pending_approval",
      newStatus: decision,
      reason:
        cleanNotes ||
        (decision === "approved"
          ? `Organisasi ${prof.display_name} (${prof.entity_type}) disetujui oleh administrator.`
          : `Organisasi ${prof.display_name} ditolak.`),
      details: {
        profileId,
        accountId: prof.account_id,
        entityType: prof.entity_type,
        esportId: prof.esport_id,
        decision,
        notes: cleanNotes || null,
      },
    });

    // Kirim notifikasi ke pemilik akun organisasi melalui public.notifications_queue
    if (prof.account_id) {
      const entityLabelMap: Record<string, string> = {
        organizer: "Event Organizer (EO)",
        community: "Komunitas",
        school: "Sekolah",
        campus: "Kampus",
        venue: "Venue / Warnet",
      };
      const entityLabel = entityLabelMap[prof.entity_type] || prof.entity_type;
      const actionUrl =
        decision === "approved"
          ? prof.entity_type === "organizer"
            ? "/me/organizer"
            : prof.entity_type === "venue"
            ? `/me/venue?venue=${profileId}`
            : `/me/card?profile=${profileId}`
          : `/me/edit?profile=${profileId}`;

      const approvedNextStep =
        prof.entity_type === "organizer"
          ? "Anda sekarang dapat langsung membuat turnamen baru melalui Workspace EO."
          : prof.entity_type === "venue"
          ? "Anda sekarang dapat menambahkan zona PC, tarif per jam, dan menerima booking pelanggan melalui Workspace Venue."
          : "Profil Anda kini tampil aktif di direktori publik ESPORT SUMBAR.";

      const notifTitle =
        decision === "approved"
          ? `Pendaftaran ${entityLabel} Disetujui Admin`
          : `Pendaftaran ${entityLabel} Memerlukan Perbaikan`;
      const notifBody =
        decision === "approved"
          ? `Profil ${prof.display_name} (${prof.esport_id}) telah disetujui administrator. ${approvedNextStep}`
          : `Pengajuan organisasi ${prof.display_name} ditolak dengan catatan: ${cleanNotes}`;

      await sendAdminInAppNotification(adminDb, {
        accountId: prof.account_id,
        type: decision === "approved" ? "organization_approved" : "organization_rejected",
        title: notifTitle,
        body: notifBody,
        actionUrl,
        metadata: {
          profileId,
          entityType: prof.entity_type,
          decision,
          notes: cleanNotes || null,
        },
      });
    }

    try {
      await triggerTagRevalidation({ tags: ["profiles", "directory"] });
    } catch {
      // Best-effort cross-app revalidation
    }

    revalidatePath("/verification");
    revalidatePath("/users");
    revalidatePath("/");

    return {
      success: true,
      status: decision,
      message:
        decision === "approved"
          ? `Organisasi "${prof.display_name}" berhasil disetujui dan dipublikasikan.`
          : `Pengajuan organisasi "${prof.display_name}" telah ditolak.`,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal memproses persetujuan organisasi.";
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

    let [reqRes, profRes] = await Promise.all([
      (adminDb as any)
        .from("verification_requests")
        .select(
          "id, profile_id, status, submitted_at, created_at, notes, evidence_files, profiles(id, account_id, display_name, ign, entity_type, esport_id, role_name, rarity_tier, avatar_url, avatar_path, bio, attributes, verification_status, division_label, special_card_type, special_card_label, approval_status, terms_accepted_at, terms_version, games(name, short_name), regions(name, code))"
        )
        .order("submitted_at", { ascending: false })
        .limit(200),
      (adminDb as any)
        .from("profiles")
        .select(
          "id, account_id, display_name, ign, entity_type, esport_id, role_name, rarity_tier, avatar_url, avatar_path, bio, attributes, verification_status, division_label, special_card_type, special_card_label, approval_status, terms_accepted_at, terms_version, created_at, games(name, short_name), regions(name, code)"
        )
        .order("created_at", { ascending: false })
        .limit(150),
    ]);

    if (
      (reqRes.error &&
        (reqRes.error.code === "42703" ||
          reqRes.error.code === "PGRST204" ||
          String(reqRes.error.message || "").includes("special_card_type") ||
          String(reqRes.error.message || "").includes("division_label"))) ||
      (profRes.error &&
        (profRes.error.code === "42703" ||
          profRes.error.code === "PGRST204" ||
          String(profRes.error.message || "").includes("special_card_type") ||
          String(profRes.error.message || "").includes("division_label")))
    ) {
      [reqRes, profRes] = await Promise.all([
        (adminDb as any)
          .from("verification_requests")
          .select(
            "id, profile_id, status, submitted_at, created_at, notes, evidence_files, profiles(id, account_id, display_name, ign, entity_type, esport_id, role_name, rarity_tier, avatar_url, avatar_path, bio, attributes, verification_status, approval_status, terms_accepted_at, terms_version, games(name, short_name), regions(name, code))"
          )
          .order("submitted_at", { ascending: false })
          .limit(200),
        (adminDb as any)
          .from("profiles")
          .select(
            "id, account_id, display_name, ign, entity_type, esport_id, role_name, rarity_tier, avatar_url, avatar_path, bio, attributes, verification_status, approval_status, terms_accepted_at, terms_version, created_at, games(name, short_name), regions(name, code)"
          )
          .order("created_at", { ascending: false })
          .limit(150),
      ]);
    }

    const requests = reqRes.data;
    const reqErr = reqRes.error;
    const allProfiles = profRes.data;

    const items: any[] = [];
    const seenProfileIds = new Set<string>();
    const seenActiveProfileIds = new Set<string>();

    if (!reqErr && requests && requests.length > 0) {
      // Pastikan urutan terbaru lebih dulu untuk deduplikasi pengajuan aktif per profile_id
      const sortedRequests = [...(requests as any[])].sort((a, b) => {
        const timeA = new Date(a.submitted_at || a.created_at || 0).getTime();
        const timeB = new Date(b.submitted_at || b.created_at || 0).getTime();
        if (timeB !== timeA) return timeB - timeA;
        return String(b.id || "").localeCompare(String(a.id || ""));
      });

      for (const q of sortedRequests) {
        const prof = q.profiles || {};
        const reqStatus = q.status || "submitted";
        const isActiveReq = reqStatus === "submitted" || reqStatus === "under_review";

        if (isActiveReq && q.profile_id) {
          // Lewati baris aktif duplikat (pertahankan hanya 1 baris aktif terbaru per profile_id)
          if (seenActiveProfileIds.has(q.profile_id)) {
            continue;
          }
          // Lewati baris aktif basi jika profil sebenarnya sudah verified atau suspended
          if (prof.verification_status === "verified" || prof.verification_status === "suspended") {
            continue;
          }
          seenActiveProfileIds.add(q.profile_id);
        }

        // Lewati baris expired bekas deduplikasi agar antrean Admin tetap bersih
        if (reqStatus === "expired") {
          continue;
        }

        const rawFiles = Array.isArray(q.evidence_files) ? q.evidence_files : [];
        if (q.profile_id) seenProfileIds.add(q.profile_id);
        const safeAvatar = sanitizeSafeUrl(prof.avatar_url || prof.avatar_path, {
          requireHttps: true,
        });
        const validSpecial = isValidSpecialCardType(prof.special_card_type)
          ? (prof.special_card_type as SpecialCardType)
          : null;
        const mainGameName = prof.games?.name || null;
        const mainGameShort = prof.games?.short_name || null;
        const divisionLabel =
          prof.division_label ||
          (prof.entity_type === "team" ? mainGameShort || mainGameName || null : null);

        // Do NOT call storage.createSignedUrl() for every row in list view (eliminates up to 80+ HTTP calls).
        // Evidence URLs are signed lazily on-demand when an admin opens the review modal.
        const previewDocs: SignedEvidenceDocument[] =
          rawFiles.length > 0
            ? rawFiles.map((f: any, idx: number) => ({
                type: f?.type || "dokumen_bukti",
                title: f?.title || f?.name || `Dokumen Bukti #${idx + 1}`,
                url: null,
                fileSize: f?.size || "Berkas Privat (Muat saat ditinjau)",
              }))
            : [
                {
                  type: "identitas_resmi",
                  title: "Kartu Digital Terdaftar",
                  url: safeAvatar,
                  fileSize: safeAvatar ? "Foto Profil Publik" : "Belum ada berkas bukti",
                  unavailableReason: safeAvatar ? undefined : "Pengaju belum mengunggah berkas bukti.",
                },
              ];

        items.push({
          id: q.id,
          profileId: q.profile_id,
          name: prof.display_name || "Tanpa Nama",
          ign: prof.ign || "-",
          esportId: prof.esport_id || "-",
          type: prof.entity_type || "player",
          game: mainGameName || (prof.entity_type === "organizer" ? "Multi-Game" : "Esport"),
          main_game_name: mainGameName,
          main_game_short: mainGameShort,
          division_label: divisionLabel,
          mainGameName,
          mainGameShort,
          divisionLabel,
          region: prof.regions?.name || "Sumatera Barat",
          regionCode: prof.regions?.code || "SB",
          status: reqStatus,
          submittedDate: q.submitted_at || new Date().toISOString(),
          notes: q.notes || "",
          hasPrivateEvidence: rawFiles.length > 0,
          profileData: {
            roleName: prof.role_name || "-",
            avatarUrl: safeAvatar,
            rarityTier: prof.rarity_tier || "rookie",
            specialCardType: validSpecial,
            specialCardLabel: validSpecial ? prof.special_card_label || null : null,
            approvalStatus: prof.approval_status || null,
            termsAcceptedAt: prof.terms_accepted_at || null,
            termsVersion: prof.terms_version || null,
            mainGameName,
            mainGameShort,
            divisionLabel,
            bio: prof.bio || "",
            attributes: prof.attributes || {},
          },
          documents: previewDocs,
        });
      }
    }

    (allProfiles || []).forEach((p: any) => {
      if (!seenProfileIds.has(p.id)) {
        const safeAvatar = sanitizeSafeUrl(p.avatar_url || p.avatar_path, { requireHttps: true });
        const validSpecial = isValidSpecialCardType(p.special_card_type)
          ? (p.special_card_type as SpecialCardType)
          : null;
        const mainGameName = p.games?.name || null;
        const mainGameShort = p.games?.short_name || null;
        const divisionLabel =
          p.division_label ||
          (p.entity_type === "team" ? mainGameShort || mainGameName || null : null);
        items.push({
          id: p.id,
          profileId: p.id,
          name: p.display_name || "Tanpa Nama",
          ign: p.ign || "-",
          esportId: p.esport_id || "-",
          type: p.entity_type || "player",
          game: mainGameName || (p.entity_type === "organizer" ? "Multi-Game" : "Esport"),
          main_game_name: mainGameName,
          main_game_short: mainGameShort,
          division_label: divisionLabel,
          mainGameName,
          mainGameShort,
          divisionLabel,
          region: p.regions?.name || "Sumatera Barat",
          regionCode: p.regions?.code || "SB",
          status: p.verification_status || "unverified",
          submittedDate: p.created_at || new Date().toISOString(),
          notes: "Profil terdaftar baru, verifikasi status langsung.",
          hasPrivateEvidence: false,
          profileData: {
            roleName: p.role_name || "-",
            avatarUrl: safeAvatar,
            rarityTier: p.rarity_tier || "rookie",
            specialCardType: validSpecial,
            specialCardLabel: validSpecial ? p.special_card_label || null : null,
            approvalStatus: p.approval_status || null,
            termsAcceptedAt: p.terms_accepted_at || null,
            termsVersion: p.terms_version || null,
            mainGameName,
            mainGameShort,
            divisionLabel,
            bio: p.bio || "",
            attributes: p.attributes || {},
          },
          documents: [
            {
              type: "identitas_resmi",
              title: "Kartu Digital Terdaftar",
              url: safeAvatar,
              fileSize: safeAvatar ? "Foto Profil Publik" : "Belum ada berkas",
              unavailableReason: safeAvatar ? undefined : "Belum ada foto atau dokumen bukti.",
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

export async function getSignedEvidenceForRequestAction(requestId: string): Promise<{
  success: boolean;
  documents: SignedEvidenceDocument[];
  error?: string;
}> {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) {
      return { success: false, documents: [], error: auth.error };
    }
    if (!isValidUuid(requestId)) {
      return { success: false, documents: [], error: "ID permohonan tidak valid." };
    }

    const adminDb = createAdminClient();
    const { data: reqRow } = await adminDb
      .from("verification_requests")
      .select("id, evidence_files, profiles(account_id)")
      .eq("id", requestId)
      .maybeSingle();

    if (!reqRow) {
      return { success: true, documents: [] };
    }

    const rawFiles = Array.isArray(reqRow.evidence_files) ? (reqRow.evidence_files as any[]) : [];
    const ownerAccountId = (reqRow as any)?.profiles?.account_id || null;
    const documents = await signEvidenceDocuments(adminDb, rawFiles, ownerAccountId);
    return { success: true, documents };
  } catch (err: unknown) {
    return {
      success: false,
      documents: [],
      error: err instanceof Error ? err.message : "Gagal menandatangani berkas bukti.",
    };
  }
}

export async function getVerificationBundleAction() {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) {
    return {
      success: false,
      queueItems: [],
      organizations: [] as PendingOrganizationItem[],
      error: auth.error,
    };
  }

  const [queueRes, orgRes] = await Promise.all([
    getVerificationQueueAction(),
    getPendingOrganizationsAdminAction(),
  ]);

  return {
    success: queueRes.success || orgRes.success,
    queueItems: queueRes.items || [],
    organizations: orgRes.items || [],
    error: queueRes.error || orgRes.error,
  };
}

export async function getVerificationDetailAction(id: string) {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) {
      return { success: false, currentAdminId: null, item: null, error: auth.error };
    }

    if (!isValidUuid(id)) {
      return {
        success: false,
        currentAdminId: auth.adminId,
        item: null,
        error: "ID permohonan tidak valid.",
      };
    }

    const adminDb = createAdminClient();
    const currentAdminId = auth.adminId;

    const { data: request } = await adminDb
      .from("verification_requests")
      .select("*, profiles(*, regions(name, code), games(name))")
      .or(`id.eq.${id},profile_id.eq.${id}`)
      .maybeSingle();

    const loadPrivateContact = async (
      targetProfId: string
    ): Promise<AdminProfilePrivateSummary | null> => {
      try {
        const { data: pr } = await (adminDb as any)
          .from("profile_private")
          .select(
            "manager_name, manager_role, whatsapp_e164, manager_whatsapp, contact_email, address_street"
          )
          .eq("profile_id", targetProfId)
          .maybeSingle();
        if (!pr) return null;
        return {
          managerName: pr.manager_name || null,
          managerRole: pr.manager_role || null,
          whatsappE164: pr.whatsapp_e164 || null,
          managerWhatsapp: pr.manager_whatsapp || null,
          contactEmail: pr.contact_email || null,
          addressStreet: pr.address_street || null,
        };
      } catch {
        return null;
      }
    };

    if (request) {
      const prof = (request as any).profiles;
      const submittedIso = request.submitted_at || request.created_at || new Date().toISOString();
      const [signedDocs, profilePrivate] = await Promise.all([
        signEvidenceDocuments(
          adminDb,
          Array.isArray(request.evidence_files) ? (request.evidence_files as any[]) : [],
          prof?.account_id
        ),
        loadPrivateContact(request.profile_id),
      ]);
      const validSpecial = isValidSpecialCardType(prof?.special_card_type)
        ? (prof.special_card_type as SpecialCardType)
        : null;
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
          game: prof?.games?.name || (prof?.entity_type === "organizer" ? "Multi-Game" : "Esport"),
          region: prof?.regions?.name || "Sumatera Barat",
          regionCode: prof?.regions?.code || "SB",
          status: request.status,
          submittedDate: submittedIso,
          submittedAtIso: submittedIso,
          notes: request.notes || "",
          evidenceFiles: request.evidence_files || [],
          bio: prof?.bio,
          avatarUrl: sanitizeSafeUrl(prof?.avatar_url || prof?.avatar_path, { requireHttps: true }),
          rarityTier: prof?.rarity_tier || "rookie",
          specialCardType: validSpecial,
          specialCardLabel: validSpecial ? prof?.special_card_label || null : null,
          approvalStatus: prof?.approval_status || null,
          termsAcceptedAt: prof?.terms_accepted_at || null,
          termsVersion: prof?.terms_version || null,
          profilePrivate,
          attributes: prof?.attributes || {},
          documents: signedDocs,
        },
      };
    }

    const { data: profile } = await adminDb
      .from("profiles")
      .select("*, regions(name, code), games(name)")
      .eq("id", id)
      .maybeSingle();

    if (profile) {
      const createdIso = profile.created_at || new Date().toISOString();
      const safeAvatar = sanitizeSafeUrl(profile.avatar_url || profile.avatar_path, {
        requireHttps: true,
      });
      const profilePrivate = await loadPrivateContact(profile.id);
      const profAny = profile as any;
      const validSpecial = isValidSpecialCardType(profAny.special_card_type)
        ? (profAny.special_card_type as SpecialCardType)
        : null;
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
          game:
            (profile.games as any)?.name ||
            (profile.entity_type === "organizer" ? "Multi-Game" : "Esport"),
          region: (profile.regions as any)?.name || "Sumatera Barat",
          regionCode: (profile.regions as any)?.code || "SB",
          status: profile.verification_status || "unverified",
          submittedDate: createdIso,
          submittedAtIso: createdIso,
          notes: "Profil terdaftar baru, verifikasi status langsung.",
          evidenceFiles: [],
          bio: profile.bio,
          avatarUrl: safeAvatar,
          rarityTier: profile.rarity_tier || "rookie",
          specialCardType: validSpecial,
          specialCardLabel: validSpecial ? profAny.special_card_label || null : null,
          approvalStatus: profAny.approval_status || null,
          termsAcceptedAt: profAny.terms_accepted_at || null,
          termsVersion: profAny.terms_version || null,
          profilePrivate,
          attributes: profile.attributes || {},
          documents: safeAvatar
            ? [
                {
                  type: "identitas_resmi",
                  title: "Foto Profil Terdaftar",
                  url: safeAvatar,
                  fileSize: "Data Profil",
                },
              ]
            : [],
        },
      };
    }

    return { success: false, currentAdminId, item: null, error: "Data permohonan tidak ditemukan" };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal memuat detail verifikasi";
    return { success: false, currentAdminId: null, item: null, error: errorMsg };
  }
}
