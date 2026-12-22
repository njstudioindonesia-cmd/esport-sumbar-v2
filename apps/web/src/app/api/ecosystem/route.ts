import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  getUserEcosystem,
  getRelationRules,
  getApplicableRulesForEntity,
} from "@/lib/services/relations";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const requestedProfileId = searchParams.get("profile_id");

    const managedProfiles = await getManagedProfilesForAccount(authData.user.id);

    if (managedProfiles.length === 0) {
      return NextResponse.json({
        profile: null,
        managedProfiles: [],
        rules: [],
        allRules: [],
        active: [],
        incomingPending: [],
        outgoingPending: [],
        history: [],
      });
    }

    const activeProfile =
      (requestedProfileId
        ? managedProfiles.find((m) => m.id === requestedProfileId)
        : null) || managedProfiles[0];

    const [allRules, ecosystem] = await Promise.all([
      getRelationRules(),
      getUserEcosystem(activeProfile.id),
    ]);

    const applicableOptions = getApplicableRulesForEntity(
      allRules,
      activeProfile.entityType
    );

    return NextResponse.json({
      profile: activeProfile,
      managedProfiles,
      rules: applicableOptions,
      allRules,
      active: ecosystem.active,
      incomingPending: ecosystem.incomingPending,
      outgoingPending: ecosystem.outgoingPending,
      history: ecosystem.history,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Gagal memuat pusat ekosistem" },
      { status: 500 }
    );
  }
}
