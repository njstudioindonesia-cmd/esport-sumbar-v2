"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePlatformAdmin } from "@/lib/auth/admin-guard";
import { triggerTagRevalidation } from "@esport-sumbar/domain";

export interface AdminTournamentRow {
  id: string;
  slug: string;
  title: string;
  gameId: string;
  tier: string;
  entryType: string;
  format: string;
  mode: string;
  prizePoolIdr: number;
  maxParticipants: number;
  startAt: string;
  status: string;
  isRated: boolean;
  ratingApprovalStatus: string;
  organizerName: string;
  organizerVerified: boolean;
  organizerApprovalStatus: string;
}

export async function listAdminTournamentsAction(): Promise<{
  success: boolean;
  data: AdminTournamentRow[];
  error?: string;
}> {
  const guard = await requirePlatformAdmin();
  if (!guard.ok) {
    return { success: false, data: [], error: guard.error };
  }

  try {
    const admin = createAdminClient() as any;
    const { data: rows, error } = await admin
      .from("tournaments")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      return { success: true, data: [] };
    }

    const orgIds = Array.from(new Set((rows || []).map((r: any) => r.organizer_profile_id)));
    const orgMap = new Map<string, any>();
    if (orgIds.length > 0) {
      const { data: orgs } = await admin
        .from("profiles")
        .select("id, display_name, verification_status, approval_status")
        .in("id", orgIds);
      for (const o of orgs || []) orgMap.set(o.id, o);
    }

    const mapped: AdminTournamentRow[] = (rows || []).map((r: any) => {
      const o = orgMap.get(r.organizer_profile_id);
      return {
        id: r.id,
        slug: r.slug,
        title: r.title,
        gameId: r.game_id,
        tier: r.tier,
        entryType: r.entry_type,
        format: r.format,
        mode: r.mode,
        prizePoolIdr: Number(r.prize_pool_idr) || 0,
        maxParticipants: Number(r.max_participants) || 0,
        startAt: r.start_at,
        status: r.status,
        isRated: Boolean(r.is_rated),
        ratingApprovalStatus: r.rating_approval_status || "not_applicable",
        organizerName: o?.display_name || "Event Organizer",
        organizerVerified: o?.verification_status === "verified",
        organizerApprovalStatus: o?.approval_status || "approved",
      };
    });

    return { success: true, data: mapped };
  } catch (err: any) {
    return { success: false, data: [], error: err?.message };
  }
}

export async function decideTournamentRatingApprovalAction(
  tournamentId: string,
  decision: "approved" | "rejected"
): Promise<{ success: boolean; error?: string }> {
  const guard = await requirePlatformAdmin({ fresh: true });
  if (!guard.ok) {
    return { success: false, error: guard.error };
  }

  try {
    const admin = createAdminClient() as any;
    const nowIso = new Date().toISOString();
    const { error } = await admin
      .from("tournaments")
      .update({
        is_rated: decision === "approved",
        rating_approval_status: decision,
        approved_by_admin_id: guard.adminId,
        approved_at: nowIso,
        updated_at: nowIso,
      })
      .eq("id", tournamentId);

    if (error) return { success: false, error: error.message };

    await admin.from("audit_logs").insert({
      actor_account_id: guard.adminId,
      actor_role: "platform_admin",
      action:
        decision === "approved"
          ? "TOURNAMENT_RATING_APPROVED"
          : "TOURNAMENT_RATING_REJECTED",
      target_type: "tournaments",
      target_id: tournamentId,
      new_status: decision,
      reason: `Keputusan pengesahan rating turnamen ESBR: ${decision}`,
    });

    try {
      await triggerTagRevalidation({ tags: ["tournaments"] });
    } catch {
      // Best-effort cross-app revalidation
    }

    revalidatePath("/tournaments");
    revalidatePath("/");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Gagal memperbarui pengesahan turnamen." };
  }
}
