import { NextRequest, NextResponse } from "next/server";
import { createPublicServerClient } from "@/lib/supabase/server";
import { normalizeProfileSnippet, type NormalizedProfileSnippet } from "@/lib/services/relations";
import { isValidUuid } from "@/lib/security/hardening";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

interface OtherGameMatchSample {
  id: string;
  displayName: string;
  slug: string;
  mainGameId: string | null;
  mainGameName: string;
  mainGameShort: string | null;
}

function sanitizeTargetQuery(raw: string): string {
  return raw
    .replace(/[\\%_(),*;]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

function isStrictTeamGamePair(
  sourceType: string,
  targetType: string,
  relationType: string
): boolean {
  if (
    relationType === "anggota" &&
    ((sourceType === "player" && targetType === "team") ||
      (sourceType === "team" && targetType === "player"))
  ) {
    return true;
  }
  if (
    relationType === "pelatih" &&
    ((sourceType === "coach" && targetType === "team") ||
      (sourceType === "team" && targetType === "coach"))
  ) {
    return true;
  }
  return false;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const targetType = (searchParams.get("type") || "").trim();
    const sourceType = (searchParams.get("source_type") || "").trim();
    const relationType = (searchParams.get("relation_type") || "").trim();
    const strictFlag = (searchParams.get("strict_game") || "").trim().toLowerCase();
    const preferredGameId =
      (searchParams.get("preferred_game_id") || searchParams.get("game_id") || "").trim() || null;
    const rawExclude = (searchParams.get("exclude") || "").trim();
    const excludeProfileId = isValidUuid(rawExclude) ? rawExclude : null;
    const safeQ = sanitizeTargetQuery(searchParams.get("q") || "");

    if (!targetType) {
      return NextResponse.json(
        { error: "Parameter type target entitas diperlukan" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const requireStrictSameGame =
      strictFlag === "1" ||
      strictFlag === "true" ||
      isStrictTeamGamePair(sourceType, targetType, relationType);

    if (requireStrictSameGame && !preferredGameId) {
      return NextResponse.json(
        {
          targets: [],
          strictGameMatch: true,
          missingSourceGame: true,
          otherGameMatches: { count: 0, samples: [] },
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    const supabase = createPublicServerClient() as any;

    const runTargetsQuery = async (
      mode: "full" | "no_special_approval" | "minimal",
      gameFilterMode: "exact" | "other" | "none"
    ) => {
      const cols =
        mode === "full"
          ? "id, display_name, ign, entity_type, esport_id, slug, avatar_url, main_game_id, main_game_name, main_game_short, team_group_id, division_label, region_id, region_name, rarity_tier, special_card_type, special_card_label, verification_status, approval_status"
          : mode === "no_special_approval"
          ? "id, display_name, ign, entity_type, esport_id, slug, avatar_url, main_game_id, main_game_name, main_game_short, region_id, region_name, rarity_tier, verification_status"
          : "id, display_name, ign, entity_type, esport_id, slug, avatar_url, main_game_id, region_id, rarity_tier, verification_status";

      let query = supabase
        .from("public_profiles")
        .select(cols)
        .eq("entity_type", targetType as any)
        .neq("verification_status", "suspended")
        .order("display_name", { ascending: true })
        .limit(gameFilterMode === "other" ? 20 : 100);

      if (mode === "full") {
        query = query.or("approval_status.is.null,approval_status.eq.approved");
      }

      if (excludeProfileId) {
        query = query.neq("id", excludeProfileId);
      }

      if (gameFilterMode === "exact" && preferredGameId) {
        query = query.eq("main_game_id", preferredGameId);
      } else if (gameFilterMode === "other" && preferredGameId) {
        query = query.neq("main_game_id", preferredGameId);
      }

      if (safeQ) {
        const searchExpr =
          mode === "minimal"
            ? `display_name.ilike.%${safeQ}%,ign.ilike.%${safeQ}%,esport_id.ilike.%${safeQ}%,slug.ilike.%${safeQ}%`
            : `display_name.ilike.%${safeQ}%,ign.ilike.%${safeQ}%,esport_id.ilike.%${safeQ}%,slug.ilike.%${safeQ}%,region_name.ilike.%${safeQ}%`;
        query = query.or(searchExpr);
      }

      return query;
    };

    const executeWithFallback = async (gameFilterMode: "exact" | "other" | "none") => {
      let res = await runTargetsQuery("full", gameFilterMode);
      if (
        res.error &&
        (res.error.code === "42703" || String(res.error.message || "").includes("column"))
      ) {
        res = await runTargetsQuery("no_special_approval", gameFilterMode);
        if (
          res.error &&
          (res.error.code === "42703" || String(res.error.message || "").includes("column"))
        ) {
          res = await runTargetsQuery("minimal", gameFilterMode);
        }
      }
      return res;
    };

    const primaryRes = await executeWithFallback(
      requireStrictSameGame ? "exact" : "none"
    );

    if (primaryRes.error) {
      return NextResponse.json(
        { error: primaryRes.error.message },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    const normalized: NormalizedProfileSnippet[] = (primaryRes.data || [])
      .filter((row: any) => {
        if (row.verification_status === "suspended") return false;
        if (row.approval_status && row.approval_status !== "approved") return false;
        if (requireStrictSameGame && preferredGameId && row.main_game_id !== preferredGameId) {
          return false;
        }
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

    // Jika strict same-game aktif dan hasil kosong atau pengguna sedang mencari nama spesifik,
    // periksa apakah ada profil serupa di cabang game lain agar UI memberi petunjuk jelas.
    let otherGameMatches: { count: number; samples: OtherGameMatchSample[] } = {
      count: 0,
      samples: [],
    };

    if (
      requireStrictSameGame &&
      preferredGameId &&
      (normalized.length === 0 || safeQ.length > 0)
    ) {
      const otherRes = await executeWithFallback("other");
      if (!otherRes.error && Array.isArray(otherRes.data)) {
        const approvedOthers = otherRes.data.filter(
          (row: any) =>
            row.verification_status !== "suspended" &&
            (!row.approval_status || row.approval_status === "approved") &&
            row.main_game_id &&
            row.main_game_id !== preferredGameId
        );

        otherGameMatches = {
          count: approvedOthers.length,
          samples: approvedOthers.slice(0, 3).map((row: any) => ({
            id: row.id,
            displayName: row.display_name || "Profil",
            slug: row.slug || "",
            mainGameId: row.main_game_id || null,
            mainGameName: row.main_game_name || row.main_game_id || "Cabang Lain",
            mainGameShort: row.main_game_short || null,
          })),
        };
      }
    }

    return NextResponse.json(
      {
        targets: normalized.slice(0, 50),
        strictGameMatch: requireStrictSameGame,
        otherGameMatches,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Gagal mengambil daftar profil tujuan" },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
