"use server";

import { createAdminClient } from "@/lib/supabase/server";
import { requirePlatformAdmin } from "@/lib/auth/admin-guard";
import { isValidSpecialCardType } from "@esport-sumbar/domain";

const ORG_APPROVAL_TYPES = ["organizer", "venue", "community", "school", "campus"];

export interface PendingOrgPreview {
  id: string;
  displayName: string;
  esportId: string;
  entityType: string;
  region: string;
  game: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface PendingTournamentPreview {
  id: string;
  slug: string;
  title: string;
  tier: string;
  gameId: string;
  organizerName: string;
  startAt: string;
}

export interface DashboardMetrics {
  pendingVerifications: number;
  pendingOrgApprovals: number;
  pendingTournamentApprovals: number;
  verifiedProfiles: number;
  totalArticles: number;
  totalReports: number;
  totalAccounts: number;
  totalProfiles: number;
  pendingOrgList: PendingOrgPreview[];
  pendingTournamentsList: PendingTournamentPreview[];
  recentQueue: Array<{
    id: string;
    profileId: string;
    name: string;
    ign: string;
    esportId: string;
    type: string;
    game: string;
    region: string;
    status: string;
    approvalStatus?: string;
    specialCardType?: string | null;
    specialCardLabel?: string | null;
    submittedDate: string;
    avatarUrl?: string;
  }>;
}

export interface AdminNavBadges {
  pendingOrgApprovals: number;
  pendingBadgeVerifications: number;
  pendingTournamentApprovals: number;
  openReports: number;
}

const EMPTY_METRICS: DashboardMetrics = {
  pendingVerifications: 0,
  pendingOrgApprovals: 0,
  pendingTournamentApprovals: 0,
  verifiedProfiles: 0,
  totalArticles: 0,
  totalReports: 0,
  totalAccounts: 0,
  totalProfiles: 0,
  pendingOrgList: [],
  pendingTournamentsList: [],
  recentQueue: [],
};

export async function getAdminNavBadgesAction(): Promise<{
  success: boolean;
  data: AdminNavBadges;
}> {
  const empty: AdminNavBadges = {
    pendingOrgApprovals: 0,
    pendingBadgeVerifications: 0,
    pendingTournamentApprovals: 0,
    openReports: 0,
  };

  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) {
      return { success: false, data: empty };
    }

    const admin = createAdminClient() as any;

    const [orgRes, badgeRes, tournRes, reportRes] = await Promise.all([
      admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .in("entity_type", ORG_APPROVAL_TYPES)
        .eq("approval_status", "pending_approval")
        .then((res: any) => res, () => ({ count: 0 })),
      admin
        .from("verification_requests")
        .select("id", { count: "exact", head: true })
        .in("status", ["submitted", "under_review"])
        .then((res: any) => res, () => ({ count: 0 })),
      admin
        .from("tournaments")
        .select("id", { count: "exact", head: true })
        .eq("rating_approval_status", "pending_admin")
        .then((res: any) => res, () => ({ count: 0 })),
      admin
        .from("reports")
        .select("id", { count: "exact", head: true })
        .in("status", ["open", "pending", "in_review"])
        .then((res: any) => res, () => ({ count: 0 })),
    ]);

    return {
      success: true,
      data: {
        pendingOrgApprovals: orgRes.count ?? 0,
        pendingBadgeVerifications: badgeRes.count ?? 0,
        pendingTournamentApprovals: tournRes.count ?? 0,
        openReports: reportRes.count ?? 0,
      },
    };
  } catch {
    return { success: false, data: empty };
  }
}

export async function getDashboardMetricsAction(): Promise<{
  success: boolean;
  data: DashboardMetrics;
  error?: string;
}> {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) {
      return {
        success: false,
        data: EMPTY_METRICS,
        error: auth.error,
      };
    }

    const admin = createAdminClient() as any;

    const [
      accountsRes,
      profilesRes,
      verifiedRes,
      articlesRes,
      reportsRes,
      unverifiedProfilesRes,
      verificationRequestsRes,
      pendingOrgsRes,
      pendingOrgsCountRes,
      pendingTournamentsRes,
      pendingTournamentsCountRes,
    ] = await Promise.all([
      admin
        .from("accounts")
        .select("*", { count: "exact", head: true })
        .neq("is_active", false)
        .then((res: any) => res, () => ({ count: 0 })),
      admin
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .then((res: any) => res, () => ({ count: 0 })),
      admin
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("verification_status", "verified")
        .then((res: any) => res, () => ({ count: 0 })),
      admin
        .from("articles")
        .select("*", { count: "exact", head: true })
        .eq("status", "published")
        .then((res: any) => res, () => ({ count: 0 })),
      admin
        .from("reports")
        .select("*", { count: "exact", head: true })
        .then((res: any) => res, () => ({ count: 0 })),
      admin
        .from("profiles")
        .select(
          "id, esport_id, display_name, ign, entity_type, verification_status, approval_status, special_card_type, special_card_label, avatar_url, created_at, regions(name, code), games(name)"
        )
        .neq("verification_status", "verified")
        .order("created_at", { ascending: false })
        .limit(10)
        .then(
          async (res: any) => {
            if (res.error && res.error.code === "42703") {
              return admin
                .from("profiles")
                .select(
                  "id, esport_id, display_name, ign, entity_type, verification_status, approval_status, avatar_url, created_at, regions(name, code), games(name)"
                )
                .neq("verification_status", "verified")
                .order("created_at", { ascending: false })
                .limit(10);
            }
            return res;
          },
          () => ({ data: [] })
        ),
      admin
        .from("verification_requests")
        .select("id", { count: "exact", head: true })
        .in("status", ["submitted", "under_review"])
        .then((res: any) => res, () => ({ count: 0 })),
      admin
        .from("profiles")
        .select(
          "id, esport_id, display_name, entity_type, avatar_url, created_at, regions(name), games(name)"
        )
        .in("entity_type", ORG_APPROVAL_TYPES)
        .eq("approval_status", "pending_approval")
        .order("created_at", { ascending: false })
        .limit(12)
        .then((res: any) => res, () => ({ data: [] })),
      admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .in("entity_type", ORG_APPROVAL_TYPES)
        .eq("approval_status", "pending_approval")
        .then((res: any) => res, () => ({ count: 0 })),
      admin
        .from("tournaments")
        .select("id, slug, title, tier, game_id, start_at, organizer_profile_id")
        .eq("rating_approval_status", "pending_admin")
        .order("created_at", { ascending: false })
        .limit(8)
        .then((res: any) => res, () => ({ data: [] })),
      admin
        .from("tournaments")
        .select("id", { count: "exact", head: true })
        .eq("rating_approval_status", "pending_admin")
        .then((res: any) => res, () => ({ count: 0 })),
    ]);

    const totalAccounts = accountsRes.count ?? 0;
    const totalProfiles = profilesRes.count ?? 0;
    const verifiedProfiles = verifiedRes.count ?? 0;
    const totalArticles = articlesRes.count ?? 0;
    const totalReports = reportsRes.count ?? 0;
    const unverifiedProfiles = unverifiedProfilesRes.data ?? [];
    const pendingBadgeCount = verificationRequestsRes.count ?? 0;
    const pendingOrgApprovals = pendingOrgsCountRes.count ?? (pendingOrgsRes.data?.length ?? 0);
    const pendingTournamentApprovals =
      pendingTournamentsCountRes.count ?? (pendingTournamentsRes.data?.length ?? 0);

    const pendingOrgList: PendingOrgPreview[] = (pendingOrgsRes.data || []).map((o: any) => ({
      id: o.id,
      displayName: o.display_name || "Organisasi",
      esportId: o.esport_id || "-",
      entityType: o.entity_type || "organizer",
      region: (o.regions && typeof o.regions === "object" ? o.regions.name : null) || "Sumatera Barat",
      game: (o.games && typeof o.games === "object" ? o.games.name : null) || "Multi-Game",
      avatarUrl: o.avatar_url || undefined,
      createdAt: o.created_at || new Date().toISOString(),
    }));

    // Resolve organizer display names for pending tournaments
    const rawPendingTournaments = pendingTournamentsRes.data || [];
    const orgNameMap = new Map<string, string>();
    if (rawPendingTournaments.length > 0) {
      const orgIds = Array.from(
        new Set(rawPendingTournaments.map((t: any) => t.organizer_profile_id).filter(Boolean))
      );
      if (orgIds.length > 0) {
        const { data: orgProfiles } = await admin
          .from("profiles")
          .select("id, display_name")
          .in("id", orgIds);
        for (const op of orgProfiles || []) {
          orgNameMap.set(op.id, op.display_name || "Event Organizer");
        }
      }
    }

    const pendingTournamentsList: PendingTournamentPreview[] = rawPendingTournaments.map(
      (t: any) => ({
        id: t.id,
        slug: t.slug,
        title: t.title,
        tier: t.tier,
        gameId: t.game_id,
        organizerName: orgNameMap.get(t.organizer_profile_id) || "Event Organizer",
        startAt: t.start_at,
      })
    );

    const recentQueue = (unverifiedProfiles || []).map((p: any) => ({
      id: p.id || Math.random().toString(),
      profileId: p.id || "",
      name: p.display_name || "Tanpa Nama",
      ign: p.ign || "-",
      esportId: p.esport_id || "-",
      type: p.entity_type || "player",
      game: (p.games && typeof p.games === "object" ? p.games.name : null) || "Esport",
      region: (p.regions && typeof p.regions === "object" ? p.regions.name : null) || "Sumatera Barat",
      status: p.verification_status || "unverified",
      approvalStatus: p.approval_status || "approved",
      specialCardType: isValidSpecialCardType(p.special_card_type)
        ? String(p.special_card_type)
        : null,
      specialCardLabel: p.special_card_label ? String(p.special_card_label) : null,
      submittedDate: p.created_at || new Date().toISOString(),
      avatarUrl: p.avatar_url || undefined,
    }));

    return {
      success: true,
      data: {
        pendingVerifications: pendingBadgeCount,
        pendingOrgApprovals,
        pendingTournamentApprovals,
        verifiedProfiles,
        totalArticles,
        totalReports,
        totalAccounts,
        totalProfiles,
        pendingOrgList,
        pendingTournamentsList,
        recentQueue,
      },
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Terjadi kesalahan internal";
    console.error("Dashboard metrics error:", errorMsg);
    return {
      success: false,
      data: EMPTY_METRICS,
      error: errorMsg,
    };
  }
}
