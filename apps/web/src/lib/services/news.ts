import { createPublicServerClient } from "@/lib/supabase/server";
import { FLAGS } from "@/lib/config/flags";
import {
  searchArticles,
  getArticleBySlug as getContentArticleBySlug,
} from "@/lib/services/content";
import {
  isValidNewsMediaType,
  type NewsMediaType,
  type NewsEmbedMeta,
} from "@esport-sumbar/domain";

export interface PublicArticle {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  content: string;
  category: string;
  coverImageUrl: string | null;
  mediaType?: NewsMediaType;
  externalMediaUrl?: string | null;
  embedId?: string | null;
  embedMeta?: NewsEmbedMeta | null;
  regionId: string | null;
  regionName?: string;
  authorName?: string;
  status?: string;
  publishedAt: string;
}

const PUBLIC_ARTICLE_SELECT_V13 =
  "id, title, slug, summary, content, category, cover_image_url, media_type, external_media_url, embed_id, embed_meta_jsonb, region_id, status, published_at, regions(name)";
const PUBLIC_ARTICLE_SELECT_LEGACY =
  "id, title, slug, summary, content, category, cover_image_url, region_id, status, published_at, regions(name)";

function normalizeMediaType(raw: unknown): NewsMediaType {
  return isValidNewsMediaType(raw) ? raw : "article";
}

function normalizeEmbedMeta(raw: unknown): NewsEmbedMeta | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (Object.keys(obj).length === 0) return null;
  return obj as NewsEmbedMeta;
}

function isMissingSocialColumnsError(err: unknown): boolean {
  const e = err as { code?: string; message?: string; details?: string } | null;
  if (!e) return false;
  if (e.code === "42703") return true;
  const msg = `${e.message || ""} ${e.details || ""}`.toLowerCase();
  return (
    msg.includes("media_type") ||
    msg.includes("external_media_url") ||
    msg.includes("embed_id") ||
    msg.includes("embed_meta_jsonb")
  );
}

function mapRawArticle(item: any): PublicArticle {
  return {
    id: item.id,
    title: item.title,
    slug: item.slug,
    summary: item.summary,
    content: item.content,
    category: item.category,
    coverImageUrl: item.cover_image_url,
    mediaType: normalizeMediaType(item.media_type),
    externalMediaUrl: item.external_media_url || null,
    embedId: item.embed_id || null,
    embedMeta: normalizeEmbedMeta(item.embed_meta_jsonb),
    regionId: item.region_id,
    regionName: item.regions?.name,
    status: item.status,
    publishedAt: item.published_at || new Date().toISOString(),
  };
}

/**
 * Mengambil daftar berita dan pengumuman publik ESPORT SUMBAR yang telah dipublikasikan
 */
export async function getLatestArticles(options?: {
  limit?: number;
  category?: string;
  regionId?: string;
  status?: "draft" | "editorial_review" | "published" | "archived" | "all";
}): Promise<PublicArticle[]> {
  // Sub-langkah 7.5: Rute melalui Layanan Konten jika Feature Flag aktif
  if (FLAGS.USE_CONTENT_SERVICE) {
    try {
      const searchResult = await searchArticles({
        limit: options?.limit,
        category: (options?.category as any) || "all",
        regionId: (options?.regionId as any) || "all",
        status: (options?.status as any) || "published",
      });

      return searchResult.articles.map((item) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        summary: item.summary,
        content: item.content,
        category: item.category,
        coverImageUrl: item.coverImageUrl,
        mediaType: normalizeMediaType(item.mediaType),
        externalMediaUrl: item.externalMediaUrl || null,
        embedId: item.embedId || null,
        embedMeta: item.embedMeta || null,
        regionId: item.regionId,
        regionName: item.regionName,
        authorName: item.authorName,
        status: item.status,
        publishedAt: item.publishedAt || item.createdAt,
      }));
    } catch (err) {
      console.warn("Layanan Konten gagal, fallback ke kueri Supabase langsung:", err);
    }
  }

  // Jalur Monolitik Warisan (Rollback Path)
  try {
    const supabase = createPublicServerClient();
    const buildQuery = (columns: string) => {
      let query = (supabase.from("articles") as any)
        .select(columns)
        .order("published_at", { ascending: false });

      if (options?.status && options.status !== "all") {
        query = query.eq("status", options.status);
      } else if (!options?.status) {
        query = query.eq("status", "published");
      }

      if (options?.category && options.category !== "all") {
        query = query.eq("category", options.category);
      }

      if (options?.regionId && options.regionId !== "all") {
        query = query.eq("region_id", options.regionId);
      }

      if (options?.limit) {
        query = query.limit(options.limit);
      }

      return query;
    };

    let { data, error } = await buildQuery(PUBLIC_ARTICLE_SELECT_V13);
    if (error && isMissingSocialColumnsError(error)) {
      const fallbackRes = await buildQuery(PUBLIC_ARTICLE_SELECT_LEGACY);
      data = fallbackRes.data;
      error = fallbackRes.error;
    }

    if (!error && data && data.length > 0) {
      return data.map(mapRawArticle);
    }
  } catch (err) {
    console.warn("Database articles query warning:", err);
  }

  return [];
}

/**
 * Mengambil detail satu artikel berdasarkan slug
 */
export async function getArticleBySlug(slug: string): Promise<PublicArticle | null> {
  // Sub-langkah 7.5: Rute melalui Layanan Konten jika Feature Flag aktif
  if (FLAGS.USE_CONTENT_SERVICE) {
    try {
      const article = await getContentArticleBySlug(slug);
      if (article && (article.status === "published" || !FLAGS.USE_CONTENT_SERVICE)) {
        return {
          id: article.id,
          title: article.title,
          slug: article.slug,
          summary: article.summary,
          content: article.content,
          category: article.category,
          coverImageUrl: article.coverImageUrl,
          mediaType: normalizeMediaType(article.mediaType),
          externalMediaUrl: article.externalMediaUrl || null,
          embedId: article.embedId || null,
          embedMeta: article.embedMeta || null,
          regionId: article.regionId,
          regionName: article.regionName,
          authorName: article.authorName,
          status: article.status,
          publishedAt: article.publishedAt || article.createdAt,
        };
      }
    } catch (err) {
      console.warn("Layanan Konten gagal untuk getArticleBySlug, fallback:", err);
    }
  }

  // Jalur Monolitik Warisan (Rollback Path)
  try {
    const supabase = createPublicServerClient();
    let { data, error } = await (supabase.from("articles") as any)
      .select(PUBLIC_ARTICLE_SELECT_V13)
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (error && isMissingSocialColumnsError(error)) {
      const fallbackRes = await (supabase.from("articles") as any)
        .select(PUBLIC_ARTICLE_SELECT_LEGACY)
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle();
      data = fallbackRes.data;
      error = fallbackRes.error;
    }

    if (!error && data) {
      return mapRawArticle(data);
    }
  } catch (err) {
    console.warn("Database article by slug warning:", err);
  }

  return null;
}
