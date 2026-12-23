/**
 * Subdomain Core: Profile (Sub-langkah 7.6)
 * Mengelola 7 entitas profil ESPORT SUMBAR dengan aturan tegas:
 * 1 akun = 1 profil (UNIQUE(account_id)), jenis entitas permanen (immutable),
 * dan pemisahan data sensitif (standar perlindungan privasi).
 */

export type EntityType =
  | "player"
  | "coach"
  | "team"
  | "community"
  | "venue"
  | "school"
  | "campus"
  | "organizer";

export interface ProfileRecord {
  id: string;
  accountId: string; // Foreign ID murni (tanpa foreign key join)
  entityType: EntityType;
  esportId: string;
  slug: string;
  displayName: string;
  ign: string | null;
  regionId: string; // Foreign ID murni
  mainGameId: string | null; // Foreign ID murni
  roleName: string | null;
  avatarUrl: string | null;
  bio: string | null;
  attributes: Record<string, unknown>;
  approvalStatus?: "approved" | "pending_approval";
  verificationStatus: string;
  verifiedBadgeNo: string | null;
  rarityTier: string;
  specialCardType?: string | null;
  specialCardLabel?: string | null;
  specialCardGrantedAt?: string | null;
  completenessScore: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProfileParams {
  accountId: string;
  entityType: EntityType;
  displayName: string;
  slug?: string;
  ign?: string;
  regionId: string;
  mainGameId?: string | null;
  roleName?: string;
  bio?: string;
  attributes?: Record<string, unknown>;
  termsAcceptedAt?: string;
  termsVersion?: string;
}

export interface UpdateProfileParams {
  id: string;
  displayName?: string;
  ign?: string;
  bio?: string;
  avatarUrl?: string;
  mainGameId?: string | null;
  roleName?: string;
  attributes?: Record<string, unknown>;
}
