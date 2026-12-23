import { NextRequest, NextResponse } from "next/server";
import { createPublicServerClient } from "@/lib/supabase/server";
import { normalizeProfileSnippet } from "@/lib/services/relations";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const targetType = searchParams.get("type");
    const gameId = searchParams.get("game_id");
    const excludeProfileId = searchParams.get("exclude");
    const q = (searchParams.get("q") || "").trim();

    if (!targetType) {
      return NextResponse.json(
        { error: "Parameter type target entitas diperlukan" },
        { status: 400 }
      );
    }

    const supabase = createPublicServerClient() as any;
    const runTargetsQuery = async (withSpecialCols: boolean) => {
      const cols = withSpecialCols
        ? "id, display_name, ign, entity_type, esport_id, slug, avatar_url, main_game_id, region_id, rarity_tier, special_card_type, special_card_label, verification_status"
        : "id, display_name, ign, entity_type, esport_id, slug, avatar_url, main_game_id, region_id, rarity_tier, verification_status";
      let query = supabase
        .from("public_profiles")
        .select(cols)
        .eq("entity_type", targetType as any)
        .neq("verification_status", "suspended")
        .order("display_name", { ascending: true })
        .limit(30);

      if (gameId) {
        query = query.eq("main_game_id", gameId);
      }

      if (excludeProfileId) {
        query = query.neq("id", excludeProfileId);
      }

      if (q) {
        const safe = q.replace(/[%_(),]/g, "");
        query = query.or(
          `display_name.ilike.%${safe}%,ign.ilike.%${safe}%,esport_id.ilike.%${safe}%`
        );
      }

      return query;
    };

    let { data: targets, error } = await runTargetsQuery(true);
    if (error && error.code === "42703") {
      const retry = await runTargetsQuery(false);
      targets = retry.data;
      error = retry.error;
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const normalized = (targets || [])
      .map((row: any) => normalizeProfileSnippet(row))
      .filter(Boolean);

    return NextResponse.json({ targets: normalized });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Gagal mengambil daftar profil tujuan" },
      { status: 500 }
    );
  }
}
