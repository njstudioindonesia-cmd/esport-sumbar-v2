"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePlatformAdmin } from "@/lib/auth/admin-guard";
import { recordAuditLog, triggerTagRevalidation } from "@esport-sumbar/domain";
import { REGIONS_DETAIL } from "@esport-sumbar/contracts";
import { isValidUuid, sanitizeSafeUrl } from "@/lib/security/hardening";

export type ArticleStatus = "draft" | "published" | "archived";

export interface ArticleInput {
  id?: string;
  title: string;
  slug?: string;
  summary?: string;
  content: string;
  category: string;
  coverImageUrl?: string;
  regionId?: string | null;
  status?: ArticleStatus;
}

function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `artikel-${Date.now()}`;
}

function normalizeArticleStatus(status?: string): ArticleStatus {
  if (status === "draft" || status === "published" || status === "archived") {
    return status;
  }
  return "draft";
}

async function revalidateWebNewsBestEffort() {
  try {
    await triggerTagRevalidation({ tags: ["news", "articles"] });
  } catch {
    // Best-effort cross-app revalidation
  }
}

export async function saveArticleAction(data: ArticleInput) {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) {
      return { success: false, error: auth.error };
    }

    const cleanTitle = (data.title || "").trim();
    const cleanContent = (data.content || "").trim();
    if (!cleanTitle || !cleanContent) {
      return { success: false, error: "Judul dan isi artikel wajib diisi." };
    }

    const rawCover = (data.coverImageUrl || "").trim();
    let safeCoverUrl: string | null = null;
    if (rawCover) {
      const validated = sanitizeSafeUrl(rawCover, { allowRelative: false, requireHttps: true });
      if (!validated) {
        return {
          success: false,
          error: "URL gambar sampul tidak valid. Gunakan tautan HTTPS yang aman atau unggah foto langsung.",
        };
      }
      safeCoverUrl = validated;
    }

    const nextStatus = normalizeArticleStatus(data.status || "published");
    const slug = (data.slug || "").trim() || generateSlug(cleanTitle);
    const regionId = data.regionId && data.regionId.trim() ? data.regionId.trim() : null;
    const now = new Date().toISOString();
    const adminDb = createAdminClient();

    if (data.id) {
      if (!isValidUuid(data.id)) {
        return { success: false, error: "ID artikel tidak valid." };
      }

      const { data: existing } = await adminDb
        .from("articles")
        .select("id, status, published_at, author_id")
        .eq("id", data.id)
        .maybeSingle();

      const nextPublishedAt =
        nextStatus === "published"
          ? existing?.published_at || now
          : nextStatus === "draft"
          ? null
          : existing?.published_at ?? null;

      const { data: updated, error } = await adminDb
        .from("articles")
        .update({
          title: cleanTitle,
          slug,
          summary: (data.summary || "").trim(),
          content: cleanContent,
          category: data.category,
          cover_image_url: safeCoverUrl,
          region_id: regionId,
          author_id: existing?.author_id || auth.adminId,
          status: nextStatus,
          published_at: nextPublishedAt,
          updated_at: now,
        } as any)
        .eq("id", data.id)
        .select()
        .single();

      if (error) throw error;

      await recordAuditLog(adminDb as any, {
        actorId: auth.adminId,
        actorRole: "platform_admin",
        action: "article_updated",
        entityType: "article",
        entityId: data.id,
        previousStatus: existing?.status || null,
        newStatus: nextStatus,
        details: { title: cleanTitle, category: data.category, regionId, status: nextStatus },
      });

      revalidatePath("/news");
      await revalidateWebNewsBestEffort();
      return { success: true, article: updated };
    } else {
      const { data: inserted, error } = await adminDb
        .from("articles")
        .insert({
          title: cleanTitle,
          slug,
          summary: (data.summary || "").trim(),
          content: cleanContent,
          category: data.category,
          cover_image_url: safeCoverUrl,
          region_id: regionId,
          author_id: auth.adminId,
          status: nextStatus,
          published_at: nextStatus === "published" ? now : null,
        } as any)
        .select()
        .single();

      if (error) throw error;

      await recordAuditLog(adminDb as any, {
        actorId: auth.adminId,
        actorRole: "platform_admin",
        action: "article_created",
        entityType: "article",
        entityId: inserted?.id || slug,
        newStatus: nextStatus,
        details: { title: cleanTitle, category: data.category, regionId, status: nextStatus },
      });

      revalidatePath("/news");
      await revalidateWebNewsBestEffort();
      return { success: true, article: inserted };
    }
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal menyimpan artikel";
    return { success: false, error: errorMsg };
  }
}

export async function deleteArticleAction(id: string) {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) {
      return { success: false, error: auth.error };
    }
    if (!isValidUuid(id)) {
      return { success: false, error: "ID artikel tidak valid." };
    }

    const adminDb = createAdminClient();
    const { error } = await adminDb.from("articles").delete().eq("id", id);
    if (error) throw error;

    await recordAuditLog(adminDb as any, {
      actorId: auth.adminId,
      actorRole: "platform_admin",
      action: "article_deleted",
      entityType: "article",
      entityId: id,
    });

    revalidatePath("/news");
    await revalidateWebNewsBestEffort();
    return { success: true };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal menghapus artikel";
    return { success: false, error: errorMsg };
  }
}

export async function getArticlesAction() {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) {
      return { success: false, articles: [], regions: [], error: auth.error };
    }

    const adminDb = createAdminClient();
    const [{ data: articles, error }, { data: dbRegions }] = await Promise.all([
      adminDb
        .from("articles")
        .select("*, regions(id, name, code)")
        .order("created_at", { ascending: false }),
      adminDb
        .from("regions")
        .select("id, name, code, type")
        .order("name", { ascending: true }),
    ]);

    if (error) throw error;

    const regions =
      dbRegions && dbRegions.length > 0
        ? dbRegions
        : REGIONS_DETAIL.map((r) => ({
            id: r.id,
            name: r.name,
            code: r.code,
            type: r.type.toLowerCase(),
          }));

    return { success: true, articles: articles || [], regions };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal memuat artikel";
    return { success: false, articles: [], regions: [], error: errorMsg };
  }
}
