import { NextRequest, NextResponse } from "next/server";
import { createPublicServerClient } from "@/lib/supabase/server";
import { normalizeProfileSnippet, type NormalizedProfileSnippet } from "@/lib/services/relations";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const targetType = (searchParams.get("type") || "").trim();
    const preferredGameId =
      (searchParams.get("preferred_game_id") || searchParams.get("game_id") || "").trim() || null;
    const excludeProfileId = (searchParams.get("exclude") || "").trim() || null;
    const q = (searchParams.get("q") || "").trim();

    if (!targetType) {
      return NextResponse.json(
        { error: "Parameter type target entitas diperlukan" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const supabase = createPublicServerClient() as any;

    const runTargetsQuery = async (mode: "full" | "no_special_approval" | "minimal") => {
      const cols =
        mode === "full"
          ? "id, display_name, ign, entity_type, esport_id, slug, avatar_url, main_game_id, main_game_name, main_game_short, region_id, region_name, rarity_tier, special_card_type, special_card_label, verification_status, approval_status"
          : mode === "no_special_approval"
          ? "id, display_name, ign, entity_type, esport_id, slug, avatar_url, main_game_id, main_game_name, main_game_short, region_id, region_name, rarity_tier, verification_status"
          : "id, display_name, ign, entity_type, esport_id, slug, avatar_url, main_game_id, region_id, rarity_tier, verification_status";

      let query = supabase
        .from("public_profiles")
        .select(cols)
        .eq("entity_type", targetType as any)
        .neq("verification_status", "suspended")
        .order("display_name", { ascending: true })
        .limit(100);

      if (mode === "full") {
        query = query.or("approval_status.is.null,approval_status.eq.approved");
      }

      if (excludeProfileId) {
        query = query.neq("id", excludeProfileId);
      }

      if (q) {
        const safe = q.replace(/[%_(),]/g, "").trim();
        if (safe) {
          const searchExpr =
            mode === "minimal"
              ? `display_name.ilike.%${safe}%,ign.ilike.%${safe}%,esport_id.ilike.%${safe}%,slug.ilike.%${safe}%`
              : `display_name.ilike.%${safe}%,ign.ilike.%${safe}%,esport_id.ilike.%${safe}%,slug.ilike.%${safe}%,region_name.ilike.%${safe}%`;
          query = query.or(searchExpr);
        }
      }

      return query;
    };

    let { data: targets, error } = await runTargetsQuery("full");
    if (error && (error.code === "42703" || String(error.message || "").includes("column"))) {
      const retry = await runTargetsQuery("no_special_approval");
      targets = retry.data;
      error = retry.error;
      if (error && (error.code === "42703" || String(error.message || "").includes("column"))) {
        const minimalRetry = await runTargetsQuery("minimal");
        targets = minimalRetry.data;
        error = minimalRetry.error;
      }
    }

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    const normalized: NormalizedProfileSnippet[] = (targets || [])
      .filter((row: any) => {
        if (row.verification_status === "suspended") return false;
        if (row.approval_status && row.approval_status !== "approved") return false;
        return true;
      })
      .map((row: any) => {
        const snippet = normalizeProfileSnippet(row);
        if (!snippet) return null;
        return {
          ...snippet,
          sameGame: Boolean(preferredGameId && snippet.mainGameId === preferredGameId),
        };
      })
      .filter(Boolean) as NormalizedProfileSnippet[];

    normalized.sort((a, b) => {
      const aSame = a.sameGame ? 1 : 0;
      const bSame = b.sameGame ? 1 : 0;
      if (aSame !== bSame) return bSame - aSame;
      return a.displayName.localeCompare(b.displayName, "id", { sensitivity: "base" });
    });

    return NextResponse.json(
      { targets: normalized.slice(0, 50) },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Gagal mengambil daftar profil tujuan" },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
