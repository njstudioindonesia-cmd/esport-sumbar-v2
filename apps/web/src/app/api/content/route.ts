import { NextRequest, NextResponse } from "next/server";
import { searchArticles } from "@/lib/services/content";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") || undefined;
    const regionId = searchParams.get("region_id") || undefined;
    const primaryGameId = searchParams.get("game_id") || undefined;
    const tag = searchParams.get("tag") || undefined;
    const q = searchParams.get("q") || undefined;

    const rawPage = Number.parseInt(searchParams.get("page") || "1", 10);
    const rawLimit = Number.parseInt(searchParams.get("limit") || "20", 10);
    const page = Number.isFinite(rawPage) ? Math.min(Math.max(rawPage, 1), 500) : 1;
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 20;

    // Public content API strictly enforces published status only (fixes M-08)
    const result = await searchArticles({
      category: category as any,
      regionId: regionId as any,
      primaryGameId,
      status: "published",
      tag,
      q,
      page,
      limit,
    });

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    console.error("API /api/content error:", error);
    return NextResponse.json(
      { error: "Gagal memuat artikel konten", articles: [], total: 0 },
      { status: 500 }
    );
  }
}
