import { createAdminClient } from "@/lib/supabase/server";
import type { EntityType } from "@/lib/supabase/database.types";
import { isValidSpecialCardType, type SpecialCardType } from "@esport-sumbar/domain";

export const PERSONAL_ENTITY_TYPES: readonly EntityType[] = ["player", "coach"];
export const ORGANIZATION_ENTITY_TYPES: readonly EntityType[] = [
  "team",
  "community",
  "venue",
  "campus",
  "school",
  "organizer",
];

export type ProfileApprovalStatus = "approved" | "pending_approval" | "rejected";

export interface ManagedProfileSummary {
  id: string;
  accountId: string;
  entityType: EntityType;
  displayName: string;
  ign: string | null;
  esportId: string;
  slug: string;
  avatarUrl: string | null;
  mainGameId: string | null;
  regionId: string;
  rarityTier: string;
  specialCardType: SpecialCardType | null;
  specialCardLabel: string | null;
  specialCardGrantedAt: string | null;
  completenessScore: number;
  verificationStatus: string;
  approvalStatus: ProfileApprovalStatus;
  approvedAt: string | null;
  approvalNotes: string | null;
  managerRole: "owner" | "manager";
  isPersonal: boolean;
}

function normalizeApprovalStatus(raw: unknown): ProfileApprovalStatus {
  if (raw === "pending_approval" || raw === "rejected") return raw;
  return "approved";
}

function mapProfileRow(row: any, managerRole: "owner" | "manager"): ManagedProfileSummary {
  const entityType = (row.entity_type || "player") as EntityType;
  return {
    id: row.id,
    accountId: row.account_id,
    entityType,
    displayName: row.display_name || "Profil Tanpa Nama",
    ign: row.ign || null,
    esportId: row.esport_id || "",
    slug: row.slug || "",
    avatarUrl: row.avatar_url || null,
    mainGameId: row.main_game_id || null,
    regionId: row.region_id || "reg-pdg",
    rarityTier: row.rarity_tier || "rookie",
    specialCardType: isValidSpecialCardType(row.special_card_type)
      ? (row.special_card_type as SpecialCardType)
      : null,
    specialCardLabel: row.special_card_label ? String(row.special_card_label) : null,
    specialCardGrantedAt: row.special_card_granted_at
      ? String(row.special_card_granted_at)
      : null,
    completenessScore: row.completeness_score || 50,
    verificationStatus: row.verification_status || "unverified",
    approvalStatus: normalizeApprovalStatus(row.approval_status),
    approvedAt: row.approved_at ? String(row.approved_at) : null,
    approvalNotes: row.approval_notes ? String(row.approval_notes) : null,
    managerRole,
    isPersonal: PERSONAL_ENTITY_TYPES.includes(entityType),
  };
}

/**
 * Mengambil seluruh profil yang dimiliki (owner) atau dikelola (Co-Manager) oleh satu akun.
 * Profil pribadi (player/coach) selalu diurutkan pertama, diikuti profil organisasi.
 */
export async function getManagedProfilesForAccount(
  accountId: string
): Promise<ManagedProfileSummary[]> {
  if (!accountId) return [];

  const admin = createAdminClient();
  const byId = new Map<string, ManagedProfileSummary>();

  // 1. Profil yang dimiliki langsung oleh account_id (termasuk approval_status & special_card_* V10 dengan fallback aman)
  const ownedV10 = await (admin as any)
    .from("profiles")
    .select(
      "id, account_id, entity_type, display_name, ign, esport_id, slug, avatar_url, main_game_id, region_id, rarity_tier, special_card_type, special_card_label, special_card_granted_at, completeness_score, verification_status, approval_status, approved_at, approval_notes, created_at"
    )
    .eq("account_id", accountId)
    .order("created_at", { ascending: true });

  let ownedRows: any[] = ownedV10.data || [];
  if (ownedV10.error && ownedV10.error.code === "42703") {
    const ownedV6 = await (admin as any)
      .from("profiles")
      .select(
        "id, account_id, entity_type, display_name, ign, esport_id, slug, avatar_url, main_game_id, region_id, rarity_tier, completeness_score, verification_status, approval_status, approved_at, approval_notes, created_at"
      )
      .eq("account_id", accountId)
      .order("created_at", { ascending: true });
    if (ownedV6.error && ownedV6.error.code === "42703") {
      const ownedFallback = await admin
        .from("profiles")
        .select(
          "id, account_id, entity_type, display_name, ign, esport_id, slug, avatar_url, main_game_id, region_id, rarity_tier, completeness_score, verification_status, created_at"
        )
        .eq("account_id", accountId)
        .order("created_at", { ascending: true });
      ownedRows = ownedFallback.data || [];
    } else {
      ownedRows = ownedV6.data || [];
    }
  }

  ownedRows.forEach((row: any) => {
    byId.set(row.id, mapProfileRow(row, "owner"));
  });

  // 2. Profil organisasi yang dikelola melalui tabel profile_managers (termasuk special_card_* V10 dengan fallback aman)
  try {
    let mgrRes = await (admin as any)
      .from("profile_managers")
      .select(
        `
        role,
        profile:profiles!profile_managers_profile_id_fkey(
          id, account_id, entity_type, display_name, ign, esport_id, slug, avatar_url, main_game_id, region_id, rarity_tier, special_card_type, special_card_label, special_card_granted_at, completeness_score, verification_status, approval_status, approved_at, approval_notes
        )
      `
      )
      .eq("account_id", accountId);

    if (mgrRes.error && mgrRes.error.code === "42703") {
      mgrRes = await (admin as any)
        .from("profile_managers")
        .select(
          `
          role,
          profile:profiles!profile_managers_profile_id_fkey(
            id, account_id, entity_type, display_name, ign, esport_id, slug, avatar_url, main_game_id, region_id, rarity_tier, completeness_score, verification_status, approval_status, approved_at, approval_notes
          )
        `
        )
        .eq("account_id", accountId);
    }

    if (
      mgrRes.error &&
      (mgrRes.error.code === "42703" ||
        String(mgrRes.error.message || "").toLowerCase().includes("approval_status"))
    ) {
      mgrRes = await (admin as any)
        .from("profile_managers")
        .select(
          `
          role,
          profile:profiles!profile_managers_profile_id_fkey(
            id, account_id, entity_type, display_name, ign, esport_id, slug, avatar_url, main_game_id, region_id, rarity_tier, completeness_score, verification_status
          )
        `
        )
        .eq("account_id", accountId);
    }

    if (!mgrRes.error && Array.isArray(mgrRes.data)) {
      mgrRes.data.forEach((m: any) => {
        if (!m.profile || byId.has(m.profile.id)) return;
        const role = m.role === "owner" ? "owner" : "manager";
        byId.set(m.profile.id, mapProfileRow(m.profile, role));
      });
    }
  } catch {
    // Graceful fallback sebelum migrasi SQL W2 diterapkan
  }

  return Array.from(byId.values()).sort((a, b) => {
    if (a.isPersonal && !b.isPersonal) return -1;
    if (!a.isPersonal && b.isPersonal) return 1;
    if (a.managerRole === "owner" && b.managerRole !== "owner") return -1;
    if (a.managerRole !== "owner" && b.managerRole === "owner") return 1;
    return a.displayName.localeCompare(b.displayName);
  });
}

/**
 * Memeriksa apakah accountId berwenang mengelola profileId (sebagai Pemilik atau Co-Manager).
 */
export async function getProfileManagerRole(
  accountId: string,
  profileId: string
): Promise<"owner" | "manager" | null> {
  if (!accountId || !profileId) return null;
  const admin = createAdminClient();

  const { data: prof } = await admin
    .from("profiles")
    .select("account_id")
    .eq("id", profileId)
    .maybeSingle();

  if (prof?.account_id === accountId) {
    return "owner";
  }

  try {
    const { data: mgr } = await (admin as any)
      .from("profile_managers")
      .select("role")
      .eq("profile_id", profileId)
      .eq("account_id", accountId)
      .maybeSingle();

    if (mgr) {
      return mgr.role === "owner" ? "owner" : "manager";
    }
  } catch {
    // Graceful fallback sebelum migrasi SQL W2 diterapkan
  }

  return null;
}
