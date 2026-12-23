import { NextRequest, NextResponse } from "next/server";
import { getActiveAdsByPlacement } from "@/lib/services/ads";

const ALLOWED_PLACEMENTS = new Set([
  "home_premium_prime",
  "tournaments_premium_top",
  "leaderboard_premium_top",
  "home_standard_mid",
  "explore_standard_mid",
  "news_standard_mid",
  "news_detail_basic",
  "profile_basic_footer",
  "directory_basic_inline",
  "home_top",
  "home_middle",
  "explore",
  "news",
  "profile_sidebar",
]);

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const raw = searchParams.get("placements") || searchParams.get("placement") || "";
    const placements = raw
      .split(",")
      .map((s) => s.trim())
      .filter((s) => ALLOWED_PLACEMENTS.has(s))
      .slice(0, 6);

    if (placements.length === 0) {
      return NextResponse.json(
        { ads: [] },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    const ads = await getActiveAdsByPlacement(placements);
    return NextResponse.json(
      { ads },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("API /api/ads error:", err);
    return NextResponse.json(
      { ads: [] },
      { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}
