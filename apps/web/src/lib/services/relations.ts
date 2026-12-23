import { createAdminClient, createPublicServerClient } from "@/lib/supabase/server";
import type { EntityType } from "@/lib/supabase/database.types";
import { isValidSpecialCardType, type SpecialCardType } from "@esport-sumbar/domain";

export interface RelationRuleItem {
  id: string;
  sourceEntityType: EntityType;
  targetEntityType: EntityType;
  relationType: string;
  requiresApproval: boolean;
  maxActiveLimit: number;
  targetMaxActiveLimit: number | null;
  gameMatchRequired: boolean;
  isActive: boolean;
}

export interface ApplicableRelationOption {
  ruleId: string;
  relationType: string;
  mode: "request" | "invite";
  actingEntityType: EntityType;
  counterpartyEntityType: EntityType;
  canonicalSourceType: EntityType;
  canonicalTargetType: EntityType;
  maxActiveLimit: number;
  targetMaxActiveLimit: number | null;
  gameMatchRequired: boolean;
  requiresApproval: boolean;
  actionLabel: string;
  description: string;
}

export interface NormalizedProfileSnippet {
  id: string;
  displayName: string;
  ign: string | null;
  entityType: EntityType;
  esportId: string;
  slug: string;
  avatarUrl: string | null;
  mainGameId: string | null;
  mainGameName?: string | null;
  mainGameShort?: string | null;
  teamGroupId?: string | null;
  divisionLabel?: string | null;
  regionId: string;
  regionName?: string | null;
  sameGame?: boolean;
  rarityTier: string;
  specialCardType?: SpecialCardType | null;
  specialCardLabel?: string | null;
  verificationStatus: string;
}

export interface ActiveRelationItem {
  id: string;
  relationType: string;
  gameId: string | null;
  status: "pending" | "active" | "rejected" | "cancelled" | "expired" | "ended";
  startedAt: string | null;
  endedAt: string | null;
  createdAt: string;
  initiatedByProfileId?: string | null;
  notes?: string | null;
  rejectionReason?: string | null;
  otherProfile: NormalizedProfileSnippet;
  direction: "outgoing" | "incoming";
  isInitiator?: boolean;
}

export function normalizeProfileSnippet(raw: any): NormalizedProfileSnippet | null {
  if (!raw || typeof raw !== "object") return null;
  const rawSpecialType = raw.specialCardType ?? raw.special_card_type ?? null;
  const snippet: NormalizedProfileSnippet = {
    id: raw.id,
    displayName: raw.displayName ?? raw.display_name ?? "Tanpa Nama",
    ign: raw.ign ?? null,
    entityType: (raw.entityType ?? raw.entity_type ?? "player") as EntityType,
    esportId: raw.esportId ?? raw.esport_id ?? "",
    slug: raw.slug ?? "",
    avatarUrl: raw.avatarUrl ?? raw.avatar_url ?? null,
    mainGameId: raw.mainGameId ?? raw.main_game_id ?? null,
    mainGameName: raw.mainGameName ?? raw.main_game_name ?? null,
    mainGameShort: raw.mainGameShort ?? raw.main_game_short ?? null,
    teamGroupId: raw.teamGroupId ?? raw.team_group_id ?? null,
    divisionLabel: raw.divisionLabel ?? raw.division_label ?? null,
    regionId: raw.regionId ?? raw.region_id ?? "reg-pdg",
    regionName: raw.regionName ?? raw.region_name ?? null,
    rarityTier: raw.rarityTier ?? raw.rarity_tier ?? "rookie",
    specialCardType: isValidSpecialCardType(rawSpecialType)
      ? (rawSpecialType as SpecialCardType)
      : null,
    specialCardLabel: raw.specialCardLabel ?? raw.special_card_label ?? null,
    verificationStatus: raw.verificationStatus ?? raw.verification_status ?? "unverified",
  };
  if (typeof raw.sameGame === "boolean") {
    snippet.sameGame = raw.sameGame;
  }
  return snippet;
}

const DEFAULT_TARGET_QUOTAS: Record<string, number> = {
  "player:team:anggota": 7,
};

export function getTargetQuotaForRule(
  sourceType: string,
  targetType: string,
  relationType: string,
  dbValue?: number | null
): number | null {
  if (typeof dbValue === "number" && dbValue > 0) return dbValue;
  return DEFAULT_TARGET_QUOTAS[`${sourceType}:${targetType}:${relationType}`] ?? null;
}

const STRICT_SAME_GAME_TEAM_KEYS = new Set([
  "player:team:anggota",
  "coach:team:pelatih",
]);

const FALLBACK_ORGANIZER_RULES: RelationRuleItem[] = [
  {
    id: "fallback-organizer-venue-kerja_sama",
    sourceEntityType: "organizer",
    targetEntityType: "venue",
    relationType: "kerja_sama",
    requiresApproval: true,
    maxActiveLimit: 20,
    targetMaxActiveLimit: null,
    gameMatchRequired: false,
    isActive: true,
  },
  {
    id: "fallback-organizer-community-kerja_sama",
    sourceEntityType: "organizer",
    targetEntityType: "community",
    relationType: "kerja_sama",
    requiresApproval: true,
    maxActiveLimit: 20,
    targetMaxActiveLimit: null,
    gameMatchRequired: false,
    isActive: true,
  },
  {
    id: "fallback-organizer-team-kerja_sama",
    sourceEntityType: "organizer",
    targetEntityType: "team",
    relationType: "kerja_sama",
    requiresApproval: true,
    maxActiveLimit: 30,
    targetMaxActiveLimit: null,
    gameMatchRequired: false,
    isActive: true,
  },
  {
    id: "fallback-organizer-campus-kerja_sama",
    sourceEntityType: "organizer",
    targetEntityType: "campus",
    relationType: "kerja_sama",
    requiresApproval: true,
    maxActiveLimit: 15,
    targetMaxActiveLimit: null,
    gameMatchRequired: false,
    isActive: true,
  },
  {
    id: "fallback-organizer-school-kerja_sama",
    sourceEntityType: "organizer",
    targetEntityType: "school",
    relationType: "kerja_sama",
    requiresApproval: true,
    maxActiveLimit: 15,
    targetMaxActiveLimit: null,
    gameMatchRequired: false,
    isActive: true,
  },
];

function mergeWithCanonicalRules(rules: RelationRuleItem[]): RelationRuleItem[] {
  const seen = new Set<string>();
  const merged: RelationRuleItem[] = [];

  for (const r of rules) {
    if (!r.isActive) continue;
    const key = `${r.sourceEntityType}:${r.targetEntityType}:${r.relationType}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push({
      ...r,
      gameMatchRequired: STRICT_SAME_GAME_TEAM_KEYS.has(key) ? true : r.gameMatchRequired,
    });
  }

  for (const fb of FALLBACK_ORGANIZER_RULES) {
    const key = `${fb.sourceEntityType}:${fb.targetEntityType}:${fb.relationType}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(fb);
    }
  }

  return merged;
}

const ACTION_LABEL_MAP: Record<string, { request: string; invite: string; desc: string }> = {
  "player:team:anggota": {
    request: "Ajukan Gabung Tim",
    invite: "Undang Pemain ke Roster",
    desc: "Wajib satu cabang game yang sama dengan divisi tim (maks. 3 tim/atlet, 7 roster/divisi tim).",
  },
  "player:community:anggota": {
    request: "Gabung Komunitas",
    invite: "Undang Anggota Komunitas",
    desc: "Keanggotaan terbuka dalam wadah komunitas esport daerah.",
  },
  "player:school:siswa": {
    request: "Hubungkan ke Sekolah",
    invite: "Undang Siswa Ekskul",
    desc: "Afiliasi pelajar pada ekstrakurikuler esport sekolah.",
  },
  "player:campus:mahasiswa": {
    request: "Hubungkan ke UKM Kampus",
    invite: "Undang Mahasiswa UKM",
    desc: "Afiliasi mahasiswa pada UKM esport perguruan tinggi.",
  },
  "coach:team:pelatih": {
    request: "Ajukan Jadi Pelatih Tim",
    invite: "Undang Pelatih Tim",
    desc: "Wajib satu cabang game yang sama dengan divisi tim (maks. 5 tim/pelatih).",
  },
  "coach:school:pembina": {
    request: "Ajukan Pembina Sekolah",
    invite: "Undang Pembina Sekolah",
    desc: "Pelatih pembina kegiatan ekstrakurikuler sekolah.",
  },
  "coach:campus:pembina": {
    request: "Ajukan Pembina Kampus",
    invite: "Undang Pembina UKM Kampus",
    desc: "Pelatih pembina unit kegiatan mahasiswa kampus.",
  },
  "coach:community:penasihat": {
    request: "Ajukan Penasihat Komunitas",
    invite: "Undang Penasihat Komunitas",
    desc: "Pendampingan teknis dan taktik bagi komunitas.",
  },
  "team:community:naungan": {
    request: "Ajukan Naungan Komunitas",
    invite: "Undang Tim di Bawah Naungan",
    desc: "Tim bertanding di bawah naungan komunitas resmi.",
  },
  "team:school:mewakili": {
    request: "Mewakili Sekolah",
    invite: "Tetapkan Tim Perwakilan Sekolah",
    desc: "Tim resmi yang membawa nama sekolah (maks. 1 sekolah).",
  },
  "team:campus:mewakili": {
    request: "Mewakili Kampus",
    invite: "Tetapkan Tim Perwakilan Kampus",
    desc: "Tim resmi yang membawa nama UKM kampus (maks. 1 kampus).",
  },
  "team:venue:basecamp": {
    request: "Jadikan Basecamp Tim",
    invite: "Undang Tim Jadikan Basecamp",
    desc: "Lokasi latihan resmi (basecamp) bagi tim.",
  },
  "community:venue:markas": {
    request: "Jadikan Markas Komunitas",
    invite: "Undang Komunitas Jadikan Markas",
    desc: "Arena kumpul rutin dan kegiatan komunitas.",
  },
  "community:school:kerja_sama": {
    request: "Ajukan Kerja Sama Sekolah",
    invite: "Undang Kerja Sama Komunitas",
    desc: "Kemitraan pembinaan atau turnamen antar komunitas dan sekolah.",
  },
  "community:campus:kerja_sama": {
    request: "Ajukan Kerja Sama Kampus",
    invite: "Undang Kerja Sama Komunitas",
    desc: "Kemitraan pembinaan atau turnamen antar komunitas dan kampus.",
  },
  "school:venue:tempat_latihan": {
    request: "Hubungkan Tempat Latihan",
    invite: "Undang Sekolah Mitra Latihan",
    desc: "Arena latihan mitra resmi untuk ekstrakurikuler sekolah.",
  },
  "campus:venue:tempat_latihan": {
    request: "Hubungkan Tempat Latihan",
    invite: "Undang Kampus Mitra Latihan",
    desc: "Arena latihan mitra resmi untuk UKM kampus.",
  },
  "organizer:venue:kerja_sama": {
    request: "Ajukan Kemitraan Venue",
    invite: "Undang Kemitraan Event Organizer",
    desc: "Kemitraan resmi penyelenggaraan turnamen antara Event Organizer dan Venue.",
  },
  "organizer:community:kerja_sama": {
    request: "Ajukan Kemitraan Komunitas",
    invite: "Undang Kemitraan Event Organizer",
    desc: "Kolaborasi turnamen dan acara resmi bersama komunitas esport daerah.",
  },
  "organizer:team:kerja_sama": {
    request: "Ajukan Kemitraan Tim",
    invite: "Undang Kemitraan Event Organizer",
    desc: "Kemitraan resmi atau kolaborasi kompetisi antara Event Organizer dan Tim.",
  },
  "organizer:campus:kerja_sama": {
    request: "Ajukan Kemitraan Kampus",
    invite: "Undang Kemitraan Event Organizer",
    desc: "Kolaborasi penyelenggaraan turnamen mahasiswa bersama UKM Kampus.",
  },
  "organizer:school:kerja_sama": {
    request: "Ajukan Kemitraan Sekolah",
    invite: "Undang Kemitraan Event Organizer",
    desc: "Kolaborasi penyelenggaraan liga pelajar bersama ekstrakurikuler Sekolah.",
  },
};

export function getApplicableRulesForEntity(
  rules: RelationRuleItem[],
  actingEntityType: EntityType,
  counterpartyFilter?: EntityType
): ApplicableRelationOption[] {
  const options: ApplicableRelationOption[] = [];
  const effectiveRules = mergeWithCanonicalRules(rules);

  for (const r of effectiveRules) {
    if (!r.isActive || r.sourceEntityType === r.targetEntityType) continue;
    const key = `${r.sourceEntityType}:${r.targetEntityType}:${r.relationType}`;
    const copy = ACTION_LABEL_MAP[key] || {
      request: `Ajukan ${r.relationType.replace(/_/g, " ")}`,
      invite: `Undang ${r.relationType.replace(/_/g, " ")}`,
      desc: "Koneksi ekosistem dua arah terkonfirmasi.",
    };

    if (r.sourceEntityType === actingEntityType) {
      if (!counterpartyFilter || r.targetEntityType === counterpartyFilter) {
        options.push({
          ruleId: r.id,
          relationType: r.relationType,
          mode: "request",
          actingEntityType,
          counterpartyEntityType: r.targetEntityType,
          canonicalSourceType: r.sourceEntityType,
          canonicalTargetType: r.targetEntityType,
          maxActiveLimit: r.maxActiveLimit,
          targetMaxActiveLimit: r.targetMaxActiveLimit,
          gameMatchRequired: r.gameMatchRequired,
          requiresApproval: r.requiresApproval,
          actionLabel: copy.request,
          description: copy.desc,
        });
      }
    }

    if (r.targetEntityType === actingEntityType) {
      if (!counterpartyFilter || r.sourceEntityType === counterpartyFilter) {
        options.push({
          ruleId: r.id,
          relationType: r.relationType,
          mode: "invite",
          actingEntityType,
          counterpartyEntityType: r.sourceEntityType,
          canonicalSourceType: r.sourceEntityType,
          canonicalTargetType: r.targetEntityType,
          maxActiveLimit: r.maxActiveLimit,
          targetMaxActiveLimit: r.targetMaxActiveLimit,
          gameMatchRequired: r.gameMatchRequired,
          requiresApproval: r.requiresApproval,
          actionLabel: copy.invite,
          description: copy.desc,
        });
      }
    }
  }

  return options;
}

/**
 * Mengambil seluruh aturan relasi aktif dari pangkalan data.
 */
export async function getRelationRules(): Promise<RelationRuleItem[]> {
  const supabase = createPublicServerClient();
  const { data, error } = await supabase
    .from("relation_rules")
    .select("*")
    .eq("is_active", true);

  if (error || !data) return mergeWithCanonicalRules([]);

  const mapped: RelationRuleItem[] = data.map((r: any) => ({
    id: r.id,
    sourceEntityType: r.source_entity_type as EntityType,
    targetEntityType: r.target_entity_type as EntityType,
    relationType: r.relation_type,
    requiresApproval: r.requires_approval,
    maxActiveLimit: r.max_active_limit,
    targetMaxActiveLimit: getTargetQuotaForRule(
      r.source_entity_type,
      r.target_entity_type,
      r.relation_type,
      r.target_max_active_limit
    ),
    gameMatchRequired: r.game_match_required,
    isActive: r.is_active,
  }));

  return mergeWithCanonicalRules(mapped);
}

/**
 * Mengambil hubungan aktif untuk profil publik tertentu (sudah dinormalisasi camelCase).
 */
export async function getPublicProfileRelations(
  profileId: string
): Promise<Record<string, ActiveRelationItem[]>> {
  const supabase = createPublicServerClient() as any;

  const runPair = async (withSpecialCols: boolean) => {
    const profileCols = withSpecialCols
      ? "id, display_name, ign, entity_type, esport_id, slug, avatar_url, main_game_id, region_id, rarity_tier, special_card_type, special_card_label, verification_status"
      : "id, display_name, ign, entity_type, esport_id, slug, avatar_url, main_game_id, region_id, rarity_tier, verification_status";
    return Promise.all([
      supabase
        .from("entity_relations")
        .select(`
          id, relation_type, game_id, status, started_at, ended_at, created_at, metadata_jsonb,
          target_profile:profiles!entity_relations_target_profile_id_fkey(${profileCols})
        `)
        .eq("source_profile_id", profileId)
        .eq("status", "active"),
      supabase
        .from("entity_relations")
        .select(`
          id, relation_type, game_id, status, started_at, ended_at, created_at, metadata_jsonb,
          source_profile:profiles!entity_relations_source_profile_id_fkey(${profileCols})
        `)
        .eq("target_profile_id", profileId)
        .eq("status", "active"),
    ]);
  };

  let [outgoingRes, incomingRes] = await runPair(true);
  if (
    (outgoingRes.error && outgoingRes.error.code === "42703") ||
    (incomingRes.error && incomingRes.error.code === "42703")
  ) {
    [outgoingRes, incomingRes] = await runPair(false);
  }

  const grouped: Record<string, ActiveRelationItem[]> = {};

  (outgoingRes.data || []).forEach((row: any) => {
    const normalized = normalizeProfileSnippet(row.target_profile);
    if (!normalized) return;
    const item: ActiveRelationItem = {
      id: row.id,
      relationType: row.relation_type,
      gameId: row.game_id,
      status: row.status,
      startedAt: row.started_at,
      endedAt: row.ended_at,
      createdAt: row.created_at,
      notes: row.metadata_jsonb?.notes ?? null,
      otherProfile: normalized,
      direction: "outgoing",
    };
    grouped[row.relation_type] = grouped[row.relation_type] || [];
    grouped[row.relation_type].push(item);
  });

  (incomingRes.data || []).forEach((row: any) => {
    const normalized = normalizeProfileSnippet(row.source_profile);
    if (!normalized) return;
    const item: ActiveRelationItem = {
      id: row.id,
      relationType: row.relation_type,
      gameId: row.game_id,
      status: row.status,
      startedAt: row.started_at,
      endedAt: row.ended_at,
      createdAt: row.created_at,
      notes: row.metadata_jsonb?.notes ?? null,
      otherProfile: normalized,
      direction: "incoming",
    };
    grouped[row.relation_type] = grouped[row.relation_type] || [];
    grouped[row.relation_type].push(item);
  });

  return grouped;
}

/**
 * Mengambil ringkasan relasi aktif massal untuk sekumpulan profileIds
 * (dipakai oleh /explore dan Beranda agar EsportCard menampilkan tim & jumlah roster asli).
 */
export async function getBulkActiveRelationsMap(
  profileIds: string[]
): Promise<Map<string, ActiveRelationItem[]>> {
  const result = new Map<string, ActiveRelationItem[]>();
  if (!profileIds || profileIds.length === 0) return result;

  try {
    const supabase = createPublicServerClient() as any;
    const runBulk = async (withSpecialCols: boolean) => {
      const profileCols = withSpecialCols
        ? "id, display_name, ign, entity_type, esport_id, slug, avatar_url, main_game_id, region_id, rarity_tier, special_card_type, special_card_label, verification_status"
        : "id, display_name, ign, entity_type, esport_id, slug, avatar_url, main_game_id, region_id, rarity_tier, verification_status";
      return Promise.all([
        supabase
          .from("entity_relations")
          .select(`
            id, source_profile_id, target_profile_id, relation_type, game_id, status, started_at, ended_at, created_at,
            target_profile:profiles!entity_relations_target_profile_id_fkey(${profileCols})
          `)
          .in("source_profile_id", profileIds)
          .eq("status", "active"),
        supabase
          .from("entity_relations")
          .select(`
            id, source_profile_id, target_profile_id, relation_type, game_id, status, started_at, ended_at, created_at,
            source_profile:profiles!entity_relations_source_profile_id_fkey(${profileCols})
          `)
          .in("target_profile_id", profileIds)
          .eq("status", "active"),
      ]);
    };

    let [outRes, inRes] = await runBulk(true);
    if (
      (outRes.error && outRes.error.code === "42703") ||
      (inRes.error && inRes.error.code === "42703")
    ) {
      [outRes, inRes] = await runBulk(false);
    }

    (outRes.data || []).forEach((row: any) => {
      const other = normalizeProfileSnippet(row.target_profile);
      if (!other) return;
      const list = result.get(row.source_profile_id) || [];
      list.push({
        id: row.id,
        relationType: row.relation_type,
        gameId: row.game_id,
        status: row.status,
        startedAt: row.started_at,
        endedAt: row.ended_at,
        createdAt: row.created_at,
        otherProfile: other,
        direction: "outgoing",
      });
      result.set(row.source_profile_id, list);
    });

    (inRes.data || []).forEach((row: any) => {
      const other = normalizeProfileSnippet(row.source_profile);
      if (!other) return;
      const list = result.get(row.target_profile_id) || [];
      list.push({
        id: row.id,
        relationType: row.relation_type,
        gameId: row.game_id,
        status: row.status,
        startedAt: row.started_at,
        endedAt: row.ended_at,
        createdAt: row.created_at,
        otherProfile: other,
        direction: "incoming",
      });
      result.set(row.target_profile_id, list);
    });
  } catch (err) {
    console.warn("getBulkActiveRelationsMap warning:", err);
  }

  return result;
}

/**
 * Mengambil seluruh relasi untuk profil yang dikelola pengguna (mendukung Request & Invite dua arah).
 */
export async function getUserEcosystem(profileId: string) {
  const admin = createAdminClient() as any;

  const runEcoQuery = async (withSpecialCols: boolean) => {
    const profileCols = withSpecialCols
      ? "id, display_name, ign, entity_type, esport_id, slug, avatar_url, main_game_id, region_id, rarity_tier, special_card_type, special_card_label, verification_status"
      : "id, display_name, ign, entity_type, esport_id, slug, avatar_url, main_game_id, region_id, rarity_tier, verification_status";
    return admin
      .from("entity_relations")
      .select(`
        id, relation_type, game_id, status, started_at, ended_at, created_at,
        source_profile_id, target_profile_id, rejection_reason, metadata_jsonb,
        source_profile:profiles!entity_relations_source_profile_id_fkey(${profileCols}),
        target_profile:profiles!entity_relations_target_profile_id_fkey(${profileCols})
      `)
      .or(`source_profile_id.eq.${profileId},target_profile_id.eq.${profileId}`)
      .order("created_at", { ascending: false });
  };

  let { data: allRelations, error } = await runEcoQuery(true);
  if (error && error.code === "42703") {
    const retry = await runEcoQuery(false);
    allRelations = retry.data;
    error = retry.error;
  }

  if (error || !allRelations) {
    return {
      incomingPending: [] as ActiveRelationItem[],
      outgoingPending: [] as ActiveRelationItem[],
      active: [] as ActiveRelationItem[],
      history: [] as ActiveRelationItem[],
    };
  }

  const incomingPending: ActiveRelationItem[] = [];
  const outgoingPending: ActiveRelationItem[] = [];
  const active: ActiveRelationItem[] = [];
  const history: ActiveRelationItem[] = [];

  allRelations.forEach((r: any) => {
    const isSource = r.source_profile_id === profileId;
    const rawOther = isSource ? r.target_profile : r.source_profile;
    const otherProfile = normalizeProfileSnippet(rawOther);
    if (!otherProfile) return;

    // Deteksi pihak penginisiasi dua arah (kolom baru ATAU metadata_jsonb fallback sebelum migrasi)
    const initiatorId: string =
      r.initiated_by_profile_id ||
      r.metadata_jsonb?.initiated_by_profile_id ||
      r.source_profile_id;
    const isInitiator = initiatorId === profileId;

    const formatted: ActiveRelationItem = {
      id: r.id,
      relationType: r.relation_type,
      gameId: r.game_id,
      status: r.status,
      startedAt: r.started_at,
      endedAt: r.ended_at,
      createdAt: r.created_at,
      initiatedByProfileId: initiatorId,
      notes: r.metadata_jsonb?.notes ?? null,
      rejectionReason: r.rejection_reason ?? null,
      otherProfile,
      direction: isInitiator ? "outgoing" : "incoming",
      isInitiator,
    };

    if (r.status === "pending") {
      if (isInitiator) {
        outgoingPending.push(formatted);
      } else {
        incomingPending.push(formatted);
      }
    } else if (r.status === "active") {
      active.push(formatted);
    } else {
      history.push(formatted);
    }
  });

  return { incomingPending, outgoingPending, active, history };
}

/**
 * Menghitung metrik ringkasan ekosistem seluruh Sumatera Barat.
 */
export async function getEcosystemStats() {
  const supabase = createPublicServerClient();

  const [
    { count: totalActiveRelations },
    { count: totalTeams },
    { count: totalCommunities },
    { count: totalVenues },
    { count: totalSchools },
    { count: totalCampuses },
    { count: totalPlayers },
  ] = await Promise.all([
    supabase.from("entity_relations").select("*", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("entity_type", "team"),
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("entity_type", "community"),
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("entity_type", "venue"),
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("entity_type", "school"),
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("entity_type", "campus"),
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("entity_type", "player"),
  ]);

  return {
    totalActiveRelations: totalActiveRelations || 0,
    totalTeams: totalTeams || 0,
    totalCommunities: totalCommunities || 0,
    totalVenues: totalVenues || 0,
    totalSchools: totalSchools || 0,
    totalCampuses: totalCampuses || 0,
    totalPlayers: totalPlayers || 0,
  };
}
