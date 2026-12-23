"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePlatformAdmin } from "@/lib/auth/admin-guard";
import {
  recordAuditLog,
  triggerTagRevalidation,
  parseInstagramPostUrl,
  parseYouTubeVideoUrl,
  parseSocialNewsUrl,
  sanitizeNewsMediaUrl,
  isValidNewsMediaType,
  type NewsMediaType,
  type NewsEmbedMeta,
} from "@esport-sumbar/domain";
import { REGIONS_DETAIL } from "@esport-sumbar/contracts";
import { checkAdminRateLimit, isValidUuid } from "@/lib/security/hardening";

export type ArticleStatus = "draft" | "published" | "archived";

export interface ArticleInput {
  id?: string;
  title: string;
  slug?: string;
  summary?: string;
  content?: string;
  category: string;
  coverImageUrl?: string;
  regionId?: string | null;
  status?: ArticleStatus;
  mediaType?: NewsMediaType;
  externalMediaUrl?: string | null;
  embedId?: string | null;
  embedMeta?: NewsEmbedMeta | null;
}

export interface SocialNewsPreview {
  mediaType: "instagram" | "youtube";
  kind: "post" | "reel" | "tv" | "video" | "shorts" | "live";
  embedId: string;
  canonicalUrl: string;
  embedUrl: string;
  title: string;
  authorName: string | null;
  authorHandle: string | null;
  thumbnailUrl: string | null;
  summary: string;
  aspectRatio: "16:9" | "9:16" | "4:5";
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

function appendRandomSlugSuffix(slug: string): string {
  const suffix = Date.now().toString(36).slice(-4);
  return `${slug}-${suffix}`;
}

function normalizeArticleStatus(status?: string): ArticleStatus {
  if (status === "draft" || status === "published" || status === "archived") {
    return status;
  }
  return "draft";
}

function isMissingSocialColumnError(err: unknown): boolean {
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

function isUniqueConstraintError(err: unknown): boolean {
  const e = err as { code?: string; message?: string } | null;
  if (!e) return false;
  return e.code === "23505" || (e.message || "").toLowerCase().includes("duplicate key");
}

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number.parseInt(code, 10);
      return Number.isFinite(n) ? String.fromCharCode(n) : "";
    })
    .trim();
}

function extractMetaContent(html: string, property: string): string | null {
  const escaped = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(
      `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["'][^>]*>`,
      "i"
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["'][^>]*>`,
      "i"
    ),
  ];
  for (const re of patterns) {
    const match = html.match(re);
    if (match?.[1]) {
      const decoded = decodeHtmlEntities(match[1]);
      if (decoded) return decoded;
    }
  }
  return null;
}

const MAX_PREVIEW_RESPONSE_BYTES = 512 * 1024; // 512 KB hard cap against SSRF memory DoS

async function readResponseTextBounded(
  response: Response,
  maxBytes: number = MAX_PREVIEW_RESPONSE_BYTES
): Promise<string | null> {
  const contentLengthHeader = response.headers.get("content-length");
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return null;
    }
  }

  if (!response.body) {
    const text = await response.text();
    return text.slice(0, maxBytes);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let totalBytes = 0;
  let result = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        const overflow = totalBytes - maxBytes;
        const sliceLen = Math.max(0, value.byteLength - overflow);
        if (sliceLen > 0) {
          result += decoder.decode(value.subarray(0, sliceLen), { stream: false });
        }
        await reader.cancel().catch(() => {});
        break;
      }
      result += decoder.decode(value, { stream: true });
    }
    result += decoder.decode();
    return result;
  } finally {
    reader.releaseLock();
  }
}

async function revalidateWebNewsBestEffort() {
  try {
    await triggerTagRevalidation({ tags: ["news", "articles"] });
  } catch {
    // Best-effort cross-app revalidation
  }
}

export async function fetchSocialNewsPreviewAction(rawUrl: string): Promise<{
  success: boolean;
  preview?: SocialNewsPreview;
  warning?: string;
  error?: string;
}> {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) {
      return { success: false, error: auth.error };
    }

    if (!checkAdminRateLimit(`social-preview:${auth.adminId}`, 30, 60_000)) {
      return {
        success: false,
        error: "Terlalu banyak permintaan pratinjau. Tunggu beberapa detik lalu coba lagi.",
      };
    }

    const parsed = parseSocialNewsUrl(rawUrl || "");
    if (!parsed) {
      return {
        success: false,
        error:
          "Tautan tidak valid. Masukkan link Postingan/Reel Instagram (instagram.com/p/... atau /reel/...) atau Video/Shorts YouTube (youtube.com/watch?v=..., youtu.be/..., youtube.com/shorts/...).",
      };
    }

    if (parsed.mediaType === "youtube") {
      let title = "";
      let authorName: string | null = null;
      let thumbnailUrl: string | null = parsed.defaultThumbnailUrl;
      let warning: string | undefined;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
          parsed.canonicalUrl
        )}&format=json`;
        const response = await fetch(oembedUrl, {
          signal: controller.signal,
          redirect: "manual",
          headers: { Accept: "application/json" },
          cache: "no-store",
        });

        if (response.ok && response.status >= 200 && response.status < 300) {
          const rawJsonText = await readResponseTextBounded(response, 128 * 1024);
          if (rawJsonText) {
            const json = JSON.parse(rawJsonText) as {
              title?: string;
              author_name?: string;
              thumbnail_url?: string;
            };
            title = typeof json.title === "string" ? json.title.trim().slice(0, 200) : "";
            authorName =
              typeof json.author_name === "string" && json.author_name.trim()
                ? json.author_name.trim().slice(0, 120)
                : null;
            const sanitizedThumb = sanitizeNewsMediaUrl(json.thumbnail_url);
            if (sanitizedThumb) {
              thumbnailUrl = sanitizedThumb;
            }
          }
        } else {
          warning =
            "Judul otomatis YouTube tidak tersedia (video mungkin belum publik). Anda tetap dapat mengisi judul secara manual.";
        }
      } catch {
        warning =
          "Koneksi oEmbed YouTube melewati batas waktu. Tautan dan thumbnail tetap siap digunakan.";
      } finally {
        clearTimeout(timer);
      }

      return {
        success: true,
        warning,
        preview: {
          mediaType: "youtube",
          kind: parsed.kind,
          embedId: parsed.embedId,
          canonicalUrl: parsed.canonicalUrl,
          embedUrl: parsed.embedUrl,
          title,
          authorName,
          authorHandle: null,
          thumbnailUrl,
          summary: authorName ? `Tayangan resmi dari kanal ${authorName}.` : "",
          aspectRatio: parsed.aspectRatio,
        },
      };
    }

    // Instagram: best-effort lightweight OG metadata extraction with strict 4s timeout
    let ogTitle = "";
    let ogDescription = "";
    let ogImage: string | null = null;
    let extractedHandle: string | null = parsed.authorHandle;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const response = await fetch(parsed.canonicalUrl, {
        signal: controller.signal,
        redirect: "manual",
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; EsportSumbarEditorial/1.0)",
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "id-ID,id;q=0.9,en;q=0.8",
        },
        cache: "no-store",
      });

      if (response.ok && response.status >= 200 && response.status < 300) {
        const boundedHtml = await readResponseTextBounded(response, MAX_PREVIEW_RESPONSE_BYTES);
        const html = (boundedHtml || "").slice(0, 80_000);
        const rawOgTitle = extractMetaContent(html, "og:title");
        const rawOgDesc = extractMetaContent(html, "og:description");
        const rawOgImg = extractMetaContent(html, "og:image");

        if (rawOgTitle && !/^(instagram|login|masuk)/i.test(rawOgTitle)) {
          const handleMatch = rawOgTitle.match(/\(@([A-Za-z0-9._]{1,40})\)/);
          if (!extractedHandle && handleMatch?.[1]) {
            extractedHandle = handleMatch[1];
          }
          ogTitle = rawOgTitle.replace(/\s+on Instagram:?/i, "").trim().slice(0, 180);
        }

        if (rawOgDesc && !/create an account or log in/i.test(rawOgDesc)) {
          ogDescription = rawOgDesc.trim().slice(0, 260);
        }

        if (rawOgImg) {
          ogImage = sanitizeNewsMediaUrl(rawOgImg) || null;
        }
      }
    } catch {
      // Gracefully continue with canonical embed data even if Instagram blocks bot requests
    } finally {
      clearTimeout(timer);
    }

    const defaultLabel =
      parsed.kind === "reel" ? "Reel Instagram" : "Postingan Instagram";
    const fallbackTitle = extractedHandle
      ? `${defaultLabel} @${extractedHandle}`
      : "";

    return {
      success: true,
      preview: {
        mediaType: "instagram",
        kind: parsed.kind,
        embedId: parsed.embedId,
        canonicalUrl: parsed.canonicalUrl,
        embedUrl: parsed.embedUrl,
        title: ogTitle || fallbackTitle,
        authorName: extractedHandle ? `@${extractedHandle}` : null,
        authorHandle: extractedHandle,
        thumbnailUrl: ogImage,
        summary: ogDescription,
        aspectRatio: parsed.aspectRatio,
      },
    };
  } catch (err: unknown) {
    const errorMsg =
      err instanceof Error ? err.message : "Gagal memproses pratinjau tautan media sosial.";
    return { success: false, error: errorMsg };
  }
}

export async function saveArticleAction(data: ArticleInput) {
  try {
    const auth = await requirePlatformAdmin({ fresh: true });
    if (!auth.ok) {
      return { success: false, error: auth.error };
    }

    const mediaType: NewsMediaType = data.mediaType ?? "article";
    if (!isValidNewsMediaType(mediaType)) {
      return { success: false, error: "Jenis media publikasi tidak valid." };
    }

    const cleanTitle = (data.title || "").trim();
    const cleanSummary = (data.summary || "").trim();
    let cleanContent = (data.content || "").trim();

    if (!cleanTitle) {
      return { success: false, error: "Judul warta wajib diisi." };
    }

    let safeExternalMediaUrl: string | null = null;
    let safeEmbedId: string | null = null;
    let safeEmbedMeta: NewsEmbedMeta = {};
    let defaultSocialThumb: string | null = null;

    if (mediaType === "instagram") {
      const parsed = parseInstagramPostUrl(data.externalMediaUrl || "");
      if (!parsed) {
        return {
          success: false,
          error:
            "Tautan Instagram tidak valid. Gunakan URL resmi instagram.com/p/... atau instagram.com/reel/...",
        };
      }
      safeExternalMediaUrl = parsed.canonicalUrl;
      safeEmbedId = parsed.embedId;
      const incomingHandle =
        parsed.authorHandle ||
        (data.embedMeta?.authorHandle || "").trim().replace(/^@/, "").slice(0, 40) ||
        null;
      const incomingAuthor = (data.embedMeta?.authorName || "").trim().slice(0, 120) || null;
      safeEmbedMeta = {
        kind: parsed.kind,
        authorName: incomingAuthor || (incomingHandle ? `@${incomingHandle}` : null),
        authorHandle: incomingHandle,
        aspectRatio: parsed.aspectRatio,
        captionPreview: cleanSummary ? cleanSummary.slice(0, 240) : null,
      };
      if (!cleanContent) {
        cleanContent = cleanSummary || `Postingan Instagram: ${cleanTitle}`;
      }
    } else if (mediaType === "youtube") {
      const parsed = parseYouTubeVideoUrl(data.externalMediaUrl || "");
      if (!parsed) {
        return {
          success: false,
          error:
            "Tautan YouTube tidak valid. Gunakan URL resmi youtube.com/watch?v=..., youtu.be/..., atau youtube.com/shorts/...",
        };
      }
      safeExternalMediaUrl = parsed.canonicalUrl;
      safeEmbedId = parsed.embedId;
      defaultSocialThumb = parsed.defaultThumbnailUrl;
      const incomingAuthor = (data.embedMeta?.authorName || "").trim().slice(0, 120) || null;
      safeEmbedMeta = {
        kind: parsed.kind,
        authorName: incomingAuthor,
        authorHandle: null,
        aspectRatio: parsed.aspectRatio,
        thumbnailUrl: parsed.defaultThumbnailUrl,
        captionPreview: cleanSummary ? cleanSummary.slice(0, 240) : null,
      };
      if (!cleanContent) {
        cleanContent = cleanSummary || `Video YouTube: ${cleanTitle}`;
      }
    } else {
      if (!cleanContent) {
        return { success: false, error: "Judul dan isi artikel wajib diisi." };
      }
    }

    const rawCover = (data.coverImageUrl || "").trim();
    let safeCoverUrl: string | null = null;
    if (rawCover) {
      const validated = sanitizeNewsMediaUrl(rawCover);
      if (!validated) {
        return {
          success: false,
          error:
            "URL gambar sampul tidak diizinkan. Gunakan foto unggahan Supabase Storage atau thumbnail resmi YouTube/Instagram.",
        };
      }
      safeCoverUrl = validated;
    } else if (mediaType === "youtube" && defaultSocialThumb) {
      safeCoverUrl = defaultSocialThumb;
    }

    if (mediaType !== "article" && safeCoverUrl) {
      safeEmbedMeta.thumbnailUrl = safeCoverUrl;
    }

    const nextStatus = normalizeArticleStatus(data.status || "published");
    const baseSlug = (data.slug || "").trim() || generateSlug(cleanTitle);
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

      const baseUpdatePayload = {
        title: cleanTitle,
        slug: baseSlug,
        summary: cleanSummary,
        content: cleanContent,
        category: data.category,
        cover_image_url: safeCoverUrl,
        region_id: regionId,
        author_id: existing?.author_id || auth.adminId,
        status: nextStatus,
        published_at: nextPublishedAt,
        updated_at: now,
      };

      const fullUpdatePayload = {
        ...baseUpdatePayload,
        media_type: mediaType,
        external_media_url: safeExternalMediaUrl,
        embed_id: safeEmbedId,
        embed_meta_jsonb: mediaType === "article" ? {} : safeEmbedMeta,
      };

      let result = await adminDb
        .from("articles")
        .update(fullUpdatePayload as any)
        .eq("id", data.id)
        .select()
        .single();

      if (result.error && isUniqueConstraintError(result.error)) {
        result = await adminDb
          .from("articles")
          .update({ ...fullUpdatePayload, slug: appendRandomSlugSuffix(baseSlug) } as any)
          .eq("id", data.id)
          .select()
          .single();
      }

      if (result.error && isMissingSocialColumnError(result.error)) {
        if (mediaType !== "article") {
          return {
            success: false,
            error:
              "Kolom berita media sosial belum tersedia di database. Jalankan migrasi SQL V13 (20261223000006_v13_social_news_embeds_and_articles_rls.sql) di Supabase terlebih dahulu.",
          };
        }
        result = await adminDb
          .from("articles")
          .update(baseUpdatePayload as any)
          .eq("id", data.id)
          .select()
          .single();

        if (result.error && isUniqueConstraintError(result.error)) {
          result = await adminDb
            .from("articles")
            .update({ ...baseUpdatePayload, slug: appendRandomSlugSuffix(baseSlug) } as any)
            .eq("id", data.id)
            .select()
            .single();
        }
      }

      if (result.error) throw result.error;

      await recordAuditLog(adminDb as any, {
        actorId: auth.adminId,
        actorRole: "platform_admin",
        action: "article_updated",
        entityType: "article",
        entityId: data.id,
        previousStatus: existing?.status || null,
        newStatus: nextStatus,
        details: {
          title: cleanTitle,
          category: data.category,
          regionId,
          status: nextStatus,
          mediaType,
          embedId: safeEmbedId,
        },
      });

      revalidatePath("/news");
      await revalidateWebNewsBestEffort();
      return { success: true, article: result.data };
    } else {
      const baseInsertPayload = {
        title: cleanTitle,
        slug: baseSlug,
        summary: cleanSummary,
        content: cleanContent,
        category: data.category,
        cover_image_url: safeCoverUrl,
        region_id: regionId,
        author_id: auth.adminId,
        status: nextStatus,
        published_at: nextStatus === "published" ? now : null,
      };

      const fullInsertPayload = {
        ...baseInsertPayload,
        media_type: mediaType,
        external_media_url: safeExternalMediaUrl,
        embed_id: safeEmbedId,
        embed_meta_jsonb: mediaType === "article" ? {} : safeEmbedMeta,
      };

      let result = await adminDb
        .from("articles")
        .insert(fullInsertPayload as any)
        .select()
        .single();

      if (result.error && isUniqueConstraintError(result.error)) {
        result = await adminDb
          .from("articles")
          .insert({ ...fullInsertPayload, slug: appendRandomSlugSuffix(baseSlug) } as any)
          .select()
          .single();
      }

      if (result.error && isMissingSocialColumnError(result.error)) {
        if (mediaType !== "article") {
          return {
            success: false,
            error:
              "Kolom berita media sosial belum tersedia di database. Jalankan migrasi SQL V13 (20261223000006_v13_social_news_embeds_and_articles_rls.sql) di Supabase terlebih dahulu.",
          };
        }
        result = await adminDb
          .from("articles")
          .insert(baseInsertPayload as any)
          .select()
          .single();

        if (result.error && isUniqueConstraintError(result.error)) {
          result = await adminDb
            .from("articles")
            .insert({ ...baseInsertPayload, slug: appendRandomSlugSuffix(baseSlug) } as any)
            .select()
            .single();
        }
      }

      if (result.error) throw result.error;

      await recordAuditLog(adminDb as any, {
        actorId: auth.adminId,
        actorRole: "platform_admin",
        action: "article_created",
        entityType: "article",
        entityId: result.data?.id || baseSlug,
        newStatus: nextStatus,
        details: {
          title: cleanTitle,
          category: data.category,
          regionId,
          status: nextStatus,
          mediaType,
          embedId: safeEmbedId,
        },
      });

      revalidatePath("/news");
      await revalidateWebNewsBestEffort();
      return { success: true, article: result.data };
    }
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal menyimpan artikel";
    return { success: false, error: errorMsg };
  }
}

export async function deleteArticleAction(id: string) {
  try {
    const auth = await requirePlatformAdmin({ fresh: true });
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
