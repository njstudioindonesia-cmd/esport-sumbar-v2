import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Calendar,
  Clock,
  User,
  ArrowLeft,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import { AdBannerSlot } from "@/components/ads/AdBannerSlot";
import { getActiveAdsByPlacement } from "@/lib/services/ads";
import { getArticleBySlug, getLatestArticles } from "@/lib/services/news";
import { safeAsync } from "@/lib/resilience/safe-async";

export const instant = false;

function sanitizeNewsCoverUrl(url?: string | null): string | undefined {
  if (!url || typeof url !== "string") return undefined;
  const trimmed = url.trim();
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" && parsed.hostname.endsWith(".supabase.co")) {
      return trimmed;
    }
  } catch {
    return undefined;
  }
  return undefined;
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

  const sanitizedCover = sanitizeNewsCoverUrl(dbArticle.coverImageUrl);
  const article = {
    id: dbArticle.id,
    title: dbArticle.title,
    slug: dbArticle.slug,
    excerpt: dbArticle.summary || "",
    content: dbArticle.content ? [dbArticle.content] : [],
    category: dbArticle.category,
    region: dbArticle.regionName || "Sumatera Barat",
    author: dbArticle.authorName || "Tim Redaksi ESPORT SUMBAR",
    date: new Date(dbArticle.publishedAt).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    }),
    readTime: "3 min baca",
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
      date: new Date(r.publishedAt).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      }),
      imageUrl: sanitizeNewsCoverUrl(r.coverImageUrl) || "",
    }));

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 pb-16 lg:pb-0">
        {/* Band 1: Arena Obsidian Editorial Article Header */}
        <section className="bg-[#0B0C10] border-b border-white/12 py-10 sm:py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-8 text-xs font-mono text-[#A8ABB6]">
              <Link
                href="/news"
                className="inline-flex items-center gap-1.5 hover:text-[#F7F6F2] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Berita &amp; Agenda</span>
              </Link>

              <div className="flex items-center gap-2 uppercase tracking-wider">
                <span className="text-[#FF4D79] font-bold">{article.category}</span>
                <span>/</span>
                <span className="text-[#D8A93A]">{article.region}</span>
              </div>
            </div>

            <header className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono uppercase tracking-widest">
                <span className="text-[#FF4D79] font-bold">{article.category}</span>
                <span className="text-[#8B8F9C]">/</span>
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
                  <Calendar className="w-3.5 h-3.5 text-[#8B8F9C]" aria-hidden="true" />
                  {article.date}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#8B8F9C]" aria-hidden="true" />
                  {article.readTime}
                </span>
              </div>
            </header>

            {article.imageUrl && (
              <div className="mt-10 w-full aspect-[16/9] rounded-lg overflow-hidden border border-white/12 bg-[#13151C]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={article.imageUrl}
                  alt={article.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>
        </section>

        {/* Band 2: Warm Chalk Crisp Long-Form Reading Canvas */}
        <section className="bg-[#FAF9F5] text-[#111216] py-12 sm:py-16">
          <RevealBlock>
            <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-[17px] sm:text-[18px] leading-[1.85] text-[#22252E] space-y-6">
              {article.excerpt && (
                <p className="text-xl sm:text-2xl font-heading font-bold text-[#111216] leading-snug border-l-[3px] border-[#B80D3B] pl-5">
                  {article.excerpt}
                </p>
              )}

              {article.content.map((para, i) => (
                <p key={i} className="whitespace-pre-line">
                  {para}
                </p>
              ))}

              <div className="pt-8 mt-10 border-t border-[#111216]/14 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-xs font-mono text-[#4E5260]">
                  Diterbitkan oleh <strong className="text-[#111216]">{article.author}</strong> di{" "}
                  <strong className="text-[#111216]">{article.region}</strong>
                </div>
                <Link
                  href="/news"
                  className="link-editorial text-xs uppercase tracking-wider text-[#B80D3B]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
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
                  <ArrowRight className="w-3.5 h-3.5" />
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
                      <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider mb-2">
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
                      <ArrowRight className="w-3.5 h-3.5 text-[#111216] group-hover:text-[#B80D3B] group-hover:translate-x-0.5 transition-all" />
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
