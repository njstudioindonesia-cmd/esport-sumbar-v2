import { createAdminClient } from "@/lib/supabase/server";
import type { EntityType } from "@/lib/supabase/database.types";

export const PERSONAL_ENTITY_TYPES: readonly EntityType[] = ["player", "coach"];
export const ORGANIZATION_ENTITY_TYPES: readonly EntityType[] = [
  "team",
  "community",
  "venue",
  "campus",
  "school",
  "organizer",
];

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
  completenessScore: number;
  verificationStatus: string;
  managerRole: "owner" | "manager";
  isPersonal: boolean;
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
    completenessScore: row.completeness_score || 50,
    verificationStatus: row.verification_status || "unverified",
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

  // 1. Profil yang dimiliki langsung oleh account_id
  const { data: ownedRows } = await admin
    .from("profiles")
    .select(
      "id, account_id, entity_type, display_name, ign, esport_id, slug, avatar_url, main_game_id, region_id, rarity_tier, completeness_score, verification_status, created_at"
    )
    .eq("account_id", accountId)
    .order("created_at", { ascending: true });

  (ownedRows || []).forEach((row: any) => {
    byId.set(row.id, mapProfileRow(row, "owner"));
  });

  // 2. Profil organisasi yang dikelola melalui tabel profile_managers (graceful fallback bila belum dimigrasi)
  try {
    const { data: managerRows, error: mgrErr } = await (admin as any)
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

    if (!mgrErr && Array.isArray(managerRows)) {
      managerRows.forEach((m: any) => {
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
