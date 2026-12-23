import { NextResponse } from "next/server";
import { getGamesCatalog } from "@/lib/services/games";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

export async function GET() {
  try {
    const catalog = await getGamesCatalog();
    return NextResponse.json(
      {
        success: true,
        games: catalog,
        total: catalog.length,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Gagal memuat katalog game" },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
