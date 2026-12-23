import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { verifyRevalidationSignature, RevalidationPayload } from "@esport-sumbar/domain";
import { invalidateContentTags, clearContentCache } from "@/lib/services/content/cache";
import { directoryCache } from "@/lib/services/directory/cache";

export async function POST(request: NextRequest) {
  try {
    const signature = request.headers.get("X-Revalidation-Signature");
    if (!signature) {
      return NextResponse.json(
        { success: false, message: "Header X-Revalidation-Signature wajib disertakan" },
        { status: 401 }
      );
    }

    const payload: RevalidationPayload = await request.json();
    if (!payload.tags || !Array.isArray(payload.tags) || typeof payload.timestamp !== "number") {
      return NextResponse.json(
        { success: false, message: "Payload revalidasi tidak valid (tags array dan timestamp wajib)" },
        { status: 400 }
      );
    }

    const secret =
      process.env.REVALIDATION_SECRET ||
      (process.env.NODE_ENV === "test" ? "test-only-revalidation-secret" : "");
    if (!secret) {
      return NextResponse.json(
        { success: false, message: "Konfigurasi REVALIDATION_SECRET belum diatur di server." },
        { status: 503 }
      );
    }
    const verification = verifyRevalidationSignature(payload, signature, secret, 300);

    if (!verification.valid) {
      return NextResponse.json(
        { success: false, message: verification.reason || "Tanda tangan HMAC tidak sah" },
        { status: 403 }
      );
    }

    // Eksekusi revalidasi tag & path di Next.js + in-memory content & directory cache
    const revalidated: string[] = [];
    for (const tag of payload.tags) {
      if (typeof tag === "string" && tag.trim().length > 0) {
        const cleanTag = tag.trim();
        (revalidateTag as any)(cleanTag, "max");
        revalidated.push(cleanTag);
        if (cleanTag === "news" || cleanTag === "articles" || cleanTag === "content") {
          revalidatePath("/news");
          revalidatePath("/news/[slug]", "page");
          revalidatePath("/regions/[slug]", "page");
          revalidatePath("/");
          clearContentCache();
        } else if (cleanTag === "banners" || cleanTag === "ads" || cleanTag === "sponsors") {
          revalidatePath("/");
          revalidatePath("/tournaments");
          revalidatePath("/leaderboard");
          revalidatePath("/explore");
          revalidatePath("/news");
        } else if (
          cleanTag === "profiles" ||
          cleanTag === "cards" ||
          cleanTag === "leaderboard" ||
          cleanTag === "directory" ||
          cleanTag === "verification"
        ) {
          revalidatePath("/");
          revalidatePath("/leaderboard");
          revalidatePath("/explore");
          revalidatePath("/gallery");
          revalidatePath("/regions");
          revalidatePath("/players");
          revalidatePath("/teams");
          revalidatePath("/coaches");
          revalidatePath("/communities");
          revalidatePath("/venues");
          revalidatePath("/campuses");
          revalidatePath("/schools");
          revalidatePath("/me/card");
          revalidatePath("/me/edit");
          revalidatePath("/me/organizer");
          revalidatePath("/me/organizer/tournaments/new");
          revalidatePath("/me/venue");
          revalidatePath("/regions/[slug]", "page");
          revalidatePath("/player/[slug]", "page");
          revalidatePath("/team/[slug]", "page");
          revalidatePath("/coach/[slug]", "page");
          revalidatePath("/organizer/[slug]", "page");
          revalidatePath("/community/[slug]", "page");
          revalidatePath("/venue/[slug]", "page");
          revalidatePath("/campus/[slug]", "page");
          revalidatePath("/school/[slug]", "page");
          directoryCache.invalidateAll();
        } else if (cleanTag === "tournaments") {
          revalidatePath("/");
          revalidatePath("/tournaments");
          revalidatePath("/leaderboard");
          revalidatePath("/me/organizer");
          revalidatePath("/me/organizer/tournaments/new");
        } else if (cleanTag === "games" || cleanTag === "catalog") {
          revalidatePath("/");
          revalidatePath("/games");
          revalidatePath("/games/[slug]", "page");
          revalidatePath("/explore");
          revalidatePath("/leaderboard");
          revalidatePath("/tournaments");
          revalidatePath("/onboarding");
          revalidatePath("/me/edit");
          revalidatePath("/me/organizer/tournaments/new");
          revalidatePath("/players");
          revalidatePath("/teams");
          revalidatePath("/coaches");
          revalidatePath("/communities");
          revalidatePath("/venues");
          revalidatePath("/campuses");
          revalidatePath("/schools");
          directoryCache.invalidateAll();
        }
      }
    }
    invalidateContentTags(revalidated);

    return NextResponse.json({
      success: true,
      message: `Berhasil merevalidasi ${revalidated.length} tag cache`,
      revalidatedTags: revalidated,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || "Terjadi kesalahan internal saat revalidasi" },
      { status: 500 }
    );
  }
}
