import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { getArticleBySlug } from "@/lib/services/content";

async function isActiveVerifiedAdmin(): Promise<boolean> {
  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData?.user?.id;
    if (!userId) return false;

    const adminDb = createAdminClient();
    const { data: account } = await adminDb
      .from("accounts")
      .select("role, is_active")
      .eq("id", userId)
      .maybeSingle();

    return Boolean(
      account && account.role === "platform_admin" && (account as any).is_active !== false
    );
  } catch {
    return false;
  }
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const isAdmin = await isActiveVerifiedAdmin();
    const article = await getArticleBySlug(slug, { includeUnpublished: isAdmin });

    if (!article || (!isAdmin && article.status !== "published")) {
      return NextResponse.json(
        { error: `Artikel dengan slug "${slug}" tidak ditemukan.` },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      article,
    });
  } catch (error: any) {
    console.error("API /api/content/[slug] error:", error);
    return NextResponse.json(
      { error: "Gagal memuat detail artikel" },
      { status: 500 }
    );
  }
}
