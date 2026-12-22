import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
      return NextResponse.json(
        { profiles: [], managedProfiles: [], user: null },
        { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    const managed = await getManagedProfilesForAccount(authData.user.id);
    const admin = createAdminClient();

    let regionMap = new Map<string, { name: string; code: string }>();
    let gameMap = new Map<string, { name: string; short_name: string }>();
    let extraProfileMap = new Map<string, { role_name: string | null; attributes: Record<string, any>; is_demo: boolean; created_at: string }>();

    if (managed.length > 0) {
      const ids = managed.map((m) => m.id);
      const { data: fullRows } = await admin
        .from("profiles")
        .select("id, role_name, attributes, is_demo, created_at, regions(name, code), games(name, short_name)")
        .in("id", ids);

      (fullRows || []).forEach((r: any) => {
        if (r.regions) regionMap.set(r.id, r.regions);
        if (r.games) gameMap.set(r.id, r.games);
        extraProfileMap.set(r.id, {
          role_name: r.role_name,
          attributes: r.attributes || {},
          is_demo: Boolean(r.is_demo),
          created_at: r.created_at,
        });
      });
    }

    const mappedProfiles = managed.map((m) => {
      const extra = extraProfileMap.get(m.id);
      const reg = regionMap.get(m.id);
      const gm = gameMap.get(m.id);
      return {
        id: m.id,
        entityType: m.entityType,
        esportId: m.esportId,
        slug: m.slug,
        displayName: m.displayName,
        ign: m.ign,
        regionName: reg?.name || "Sumatera Barat",
        regionCode: reg?.code || "SB",
        mainGameId: m.mainGameId,
        mainGameName: gm?.name || "Esport",
        roleName: extra?.role_name || null,
        avatarUrl: m.avatarUrl,
        verificationStatus: m.verificationStatus,
        approvalStatus: m.approvalStatus,
        approvedAt: m.approvedAt,
        approvalNotes: m.approvalNotes,
        rarityTier: m.rarityTier,
        completenessScore: m.completenessScore,
        attributes: extra?.attributes || {},
        isDemo: extra?.is_demo || false,
        createdAt: extra?.created_at || "",
        managerRole: m.managerRole,
        isPersonal: m.isPersonal,
      };
    });

    const { data: account } = await supabase
      .from("accounts")
      .select("role, assigned_region_id")
      .eq("id", authData.user.id)
      .maybeSingle();

    return NextResponse.json(
      {
        profiles: mappedProfiles,
        managedProfiles: managed,
        user: {
          id: authData.user.id,
          email: authData.user.email,
          fullName: authData.user.user_metadata?.full_name || authData.user.email?.split("@")[0],
          role: account?.role || "user",
          assignedRegionId: account?.assigned_region_id || null,
        },
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error: any) {
    console.error("API /api/me/profiles error:", error);
    return NextResponse.json(
      { profiles: [], managedProfiles: [], user: null },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}
