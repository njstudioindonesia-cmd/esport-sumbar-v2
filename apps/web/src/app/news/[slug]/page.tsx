import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Calendar,
  Clock,
  User,
  ArrowLeft,
  ArrowRight,
  MapPin,
  ExternalLink,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import { AdBannerSlot } from "@/components/ads/AdBannerSlot";
import {
  YouTubeCinemaPlayer,
  InstagramEditorialEmbed,
  getNewsMediaBadgeLabel,
} from "@/components/news/SocialNewsEmbed";
import { getActiveAdsByPlacement } from "@/lib/services/ads";
import { getArticleBySlug, getLatestArticles } from "@/lib/services/news";
import { safeAsync } from "@/lib/resilience/safe-async";
import { BRAND_CONTACT } from "@/lib/config/brand-contact";
import { sanitizeNewsMediaUrl, buildYouTubeEmbedUrl } from "@esport-sumbar/domain";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const dbArticle = await getArticleBySlug(slug);

  if (!dbArticle) {
    return {
      title: "Berita Tidak Ditemukan",
      description: "Artikel berita tidak ditemukan di pangkalan data ESPORT SUMBAR.",
      robots: { index: false, follow: false },
    };
  }

  const mediaType = dbArticle.mediaType || "article";
  const embedId = dbArticle.embedId || null;
  const fallbackYtThumb =
    mediaType === "youtube" && embedId
      ? `https://i.ytimg.com/vi/${embedId}/hqdefault.jpg`
      : undefined;
  const coverImage =
    sanitizeNewsMediaUrl(dbArticle.coverImageUrl) ||
    sanitizeNewsMediaUrl(dbArticle.embedMeta?.thumbnailUrl) ||
    fallbackYtThumb ||
    "/brand/og-image.png";

  const description =
    (dbArticle.summary || dbArticle.content || "").trim().slice(0, 160) ||
    `Berita esport Sumatera Barat: ${dbArticle.title}.`;

  return {
    title: dbArticle.title,
    description,
    alternates: {
      canonical: `/news/${dbArticle.slug}`,
    },
    openGraph: {
      title: dbArticle.title,
      description,
      url: `/news/${dbArticle.slug}`,
      type: "article",
      publishedTime: dbArticle.publishedAt,
      images: [coverImage],
    },
    twitter: {
      card: "summary_large_image",
      title: dbArticle.title,
      description,
      images: [coverImage],
    },
  };
}

export default async function NewsDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const dbArticle = await getArticleBySlug(slug);

  if (!dbArticle) {
    notFound();
  }

  const mediaType = dbArticle.mediaType || "article";
  const embedId = dbArticle.embedId || null;
  const externalMediaUrl = dbArticle.externalMediaUrl || null;
  const embedMeta = dbArticle.embedMeta || null;
  const fallbackYtThumb =
    mediaType === "youtube" && embedId
      ? `https://i.ytimg.com/vi/${embedId}/hqdefault.jpg`
      : undefined;
  const sanitizedCover =
    sanitizeNewsMediaUrl(dbArticle.coverImageUrl) ||
    sanitizeNewsMediaUrl(embedMeta?.thumbnailUrl) ||
    fallbackYtThumb;

  const badgeLabel = getNewsMediaBadgeLabel(mediaType, embedMeta);

  const rawContent = (dbArticle.content || "").trim();
  const rawSummary = (dbArticle.summary || "").trim();
  const isAutoSocialCaption =
    mediaType !== "article" &&
    (!rawContent ||
      rawContent === rawSummary ||
      rawContent === `Postingan Instagram: ${dbArticle.title}` ||
      rawContent === `Video YouTube: ${dbArticle.title}`);

  const article = {
    id: dbArticle.id,
    title: dbArticle.title,
    slug: dbArticle.slug,
    excerpt: rawSummary,
    content: isAutoSocialCaption ? [] : rawContent ? [rawContent] : [],
    category: dbArticle.category,
    region: dbArticle.regionName || "Sumatera Barat",
    author:
      dbArticle.authorName ||
      embedMeta?.authorName ||
      (embedMeta?.authorHandle ? `@${embedMeta.authorHandle}` : "Tim Redaksi ESPORT SUMBAR"),
    date: new Date(dbArticle.publishedAt).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    }),
    readTime:
      mediaType === "youtube"
        ? "Video Tayang"
        : mediaType === "instagram"
        ? "Postingan IG"
        : "3 min baca",
    imageUrl: sanitizedCover || "",
  };

  const [dbRelated, basicAds] = await Promise.all([
    safeAsync(() => getLatestArticles({ limit: 4 }), [], "NewsDetail.related", 4500),
    safeAsync(
      () => getActiveAdsByPlacement(["news_detail_basic"]),
      [],
      "NewsDetail.ads",
      4500
    ),
  ]);
  const relatedArticles = dbRelated
    .filter((n) => n.slug !== article.slug)
    .slice(0, 3)
    .map((r) => ({
      id: r.id,
      title: r.title,
      slug: r.slug,
      category: r.category,
      region: r.regionName || "Sumatera Barat",
      mediaType: r.mediaType || "article",
      embedMeta: r.embedMeta || null,
      date: new Date(r.publishedAt).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      }),
      imageUrl: sanitizeNewsMediaUrl(r.coverImageUrl) || "",
    }));

  const safeExternalSource =
    externalMediaUrl &&
    /^https:\/\/(www\.)?(youtube\.com|youtu\.be|instagram\.com)\//i.test(externalMediaUrl)
      ? externalMediaUrl
      : null;

  const siteUrl = BRAND_CONTACT.siteUrl.replace(/\/$/, "");
  const articleUrl = `${siteUrl}/news/${article.slug}`;
  const articleImage = article.imageUrl || `${siteUrl}/brand/og-image.png`;
  const ytEmbedUrl =
    mediaType === "youtube" && embedId ? buildYouTubeEmbedUrl(embedId) : null;

  const newsJsonLdGraph: Record<string, unknown>[] = [
    {
      "@type": "NewsArticle",
      headline: article.title,
      description: article.excerpt || article.title,
      image: [articleImage],
      datePublished: dbArticle.publishedAt,
      dateModified: dbArticle.publishedAt,
      inLanguage: "id-ID",
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": articleUrl,
      },
      author: {
        "@type": "Organization",
        name: article.author,
      },
      publisher: {
        "@type": "Organization",
        name: BRAND_CONTACT.name,
        logo: {
          "@type": "ImageObject",
          url: `${siteUrl}/brand/logo-lockup-navy.png`,
        },
      },
      articleSection: article.category,
    },
  ];

  if (mediaType === "youtube" && embedId && ytEmbedUrl) {
    newsJsonLdGraph.push({
      "@type": "VideoObject",
      name: article.title,
      description: article.excerpt || article.title,
      thumbnailUrl: [articleImage],
      uploadDate: dbArticle.publishedAt,
      embedUrl: ytEmbedUrl,
      contentUrl: safeExternalSource || `https://www.youtube.com/watch?v=${embedId}`,
      publisher: {
        "@type": "Organization",
        name: BRAND_CONTACT.name,
      },
    });
  }

  const newsJsonLdHtml = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": newsJsonLdGraph,
  }).replace(/</g, "\\u003c");

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: newsJsonLdHtml }}
      />
      <Navbar />

      <main className="flex-1 pb-16 lg:pb-0">
        {/* Band 1: Arena Obsidian Editorial Article Header & Media Stage */}
        <section className="bg-[#0B0C10] border-b border-white/12 py-10 sm:py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-8 text-xs font-mono text-[#A8ABB6]">
              <Link
                href="/news"
                className="inline-flex items-center gap-1.5 hover:text-[#F7F6F2] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kembali ke Berita &amp; Agenda</span>
              </Link>

              <div className="flex flex-wrap items-center gap-2 uppercase tracking-wider">
                <span className="px-2 py-0.5 rounded bg-white/10 text-[#F7F6F2] font-bold text-[10px]">
                  {badgeLabel}
                </span>
                <span className="text-[#FF4D79] font-bold">{article.category}</span>
                <span>/</span>
                <span className="text-[#D8A93A]">{article.region}</span>
              </div>
            </div>

            <header className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono uppercase tracking-widest">
                <span className="text-[#FF4D79] font-bold">{article.category}</span>
                <span className="text-[#A8ABB6]">/</span>
                <span className="inline-flex items-center gap-1.5 text-[#D8A93A]">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  {article.region}
                </span>
              </div>

              <h1 className="font-heading text-3xl sm:text-5xl lg:text-6xl font-black uppercase text-[#F7F6F2] leading-[0.98] tracking-tight">
                {article.title}
              </h1>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-5 border-t border-white/12 text-xs font-mono text-[#A8ABB6]">
                <span className="inline-flex items-center gap-1.5 text-[#F7F6F2] font-semibold">
                  <User className="w-3.5 h-3.5 text-[#D8A93A]" aria-hidden="true" />
                  {article.author}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#A8ABB6]" aria-hidden="true" />
                  {article.date}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#A8ABB6]" aria-hidden="true" />
                  {article.readTime}
                </span>
              </div>
            </header>

            {/* Hero Visual Stage: Playable YouTube / Dark Instagram Showcase / Classic Cover */}
            {mediaType === "youtube" && embedId ? (
              <div className="mt-10">
                <YouTubeCinemaPlayer
                  embedId={embedId}
                  title={article.title}
                  coverImage={article.imageUrl}
                  externalUrl={externalMediaUrl}
                  embedMeta={embedMeta}
                />
              </div>
            ) : mediaType === "instagram" && embedId ? (
              <div className="mt-10">
                <InstagramEditorialEmbed
                  embedId={embedId}
                  title={article.title}
                  externalUrl={externalMediaUrl}
                  embedMeta={embedMeta}
                />
              </div>
            ) : article.imageUrl ? (
              <div className="mt-10 w-full aspect-[16/9] rounded-lg overflow-hidden border border-white/12 bg-[#13151C]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={article.imageUrl}
                  alt={article.title}
                  width={1280}
                  height={720}
                  fetchPriority="high"
                  className="w-full h-full object-cover"
                />
              </div>
            ) : null}
          </div>
        </section>

        {/* Band 2: Warm Chalk Crisp Long-Form Reading & Editorial Notes Canvas */}
        <section className="bg-[#FAF9F5] text-[#111216] py-12 sm:py-16">
          <RevealBlock>
            <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-[17px] sm:text-[18px] leading-[1.85] text-[#22252E] space-y-6">
              {article.excerpt && (
                <p className="text-xl sm:text-2xl font-heading font-bold text-[#111216] leading-snug border-l-[3px] border-[#B80D3B] pl-5">
                  {article.excerpt}
                </p>
              )}

              {article.content.length > 0 ? (
                article.content.map((para, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {para}
                  </p>
                ))
              ) : mediaType !== "article" && !article.excerpt ? (
                <p className="text-base text-[#4E5260]">
                  Publikasi ini ditayangkan langsung melalui saluran resmi{" "}
                  {mediaType === "youtube" ? "YouTube" : "Instagram"} di atas agar tetap ringan dan
                  dapat diakses segera oleh komunitas esport Sumatera Barat.
                </p>
              ) : null}

              {safeExternalSource && (
                <div className="pt-2">
                  <a
                    href={safeExternalSource}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-v5-outline-light text-xs uppercase tracking-wider"
                  >
                    <span>
                      {mediaType === "youtube"
                        ? "Buka Saluran Asli di YouTube"
                        : "Buka Postingan Asli di Instagram"}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}

              <div className="pt-8 mt-10 border-t border-[#111216]/14 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-xs font-mono text-[#4E5260]">
                  Diterbitkan oleh <strong className="text-[#111216]">{article.author}</strong> di{" "}
                  <strong className="text-[#111216]">{article.region}</strong>
                </div>
                <Link
                  href="/news"
                  className="link-editorial text-xs uppercase tracking-wider text-[#B80D3B]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Semua Berita &amp; Agenda</span>
                </Link>
              </div>
            </article>

            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
              <AdBannerSlot
                ads={basicAds}
                tier="basic"
                placementSlot="news_detail_basic"
                tone="light"
              />
            </div>
          </RevealBlock>
        </section>

        {/* Band 3: Warm Editorial Stone Related Articles Hairline Index */}
        {relatedArticles.length > 0 && (
          <section className="bg-[#F3F0E8] text-[#111216] border-t border-[#111216]/14 py-12 sm:py-16">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-baseline justify-between gap-4 pb-5 border-b border-[#111216]/14 mb-6">
                <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#111216]">
                  Berita Terkait
                </h2>
                <Link
                  href="/news"
                  className="link-editorial text-xs uppercase tracking-wider text-[#B80D3B]"
                >
                  <span>Lihat Semua</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#111216]/14">
                {relatedArticles.map((item) => (
                  <Link
                    key={item.id}
                    href={`/news/${item.slug}`}
                    className="group py-5 md:py-0 md:px-6 first:md:pl-0 last:md:pr-0 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider mb-2">
                        <span className="px-1.5 py-0.5 rounded bg-[#111216]/10 text-[#111216] font-bold text-[10px]">
                          {getNewsMediaBadgeLabel(item.mediaType, item.embedMeta)}
                        </span>
                        <span className="font-bold text-[#B80D3B]">{item.category}</span>
                        <span className="text-[#4E5260]">/</span>
                        <span className="text-[#4E5260]">{item.region}</span>
                      </div>
                      <h3 className="font-heading text-xl font-black uppercase text-[#111216] group-hover:text-[#B80D3B] transition-colors leading-snug line-clamp-3">
                        {item.title}
                      </h3>
                    </div>
                    <div className="flex items-center justify-between text-xs font-mono text-[#4E5260] pt-3 border-t border-[#111216]/10">
                      <span>{item.date}</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 text-[#111216] group-hover:text-[#B80D3B] group-hover:translate-x-0.5 transition-all"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
