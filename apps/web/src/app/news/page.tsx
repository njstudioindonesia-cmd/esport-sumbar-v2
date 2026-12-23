"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Newspaper,
  Calendar,
  ArrowRight,
  Search,
  MapPin,
  ChevronRight,
  Inbox,
  RotateCcw,
  Loader2,
  Clock,
  Play,
  Camera,
  Film,
  AlertCircle,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import { EditorialBackdrop } from "@/components/ui/EditorialBackdrop";
import { AdBannerSlot } from "@/components/ads/AdBannerSlot";
import {
  YouTubeCinemaPlayer,
  InstagramEditorialPreviewCard,
  SocialNewsQuickModal,
  getNewsMediaBadgeLabel,
  type SocialNewsModalItem,
} from "@/components/news/SocialNewsEmbed";
import { REGIONS_DETAIL } from "@/data/regions";
import {
  sanitizeNewsMediaUrl,
  isValidNewsMediaType,
  type NewsMediaType,
  type NewsEmbedMeta,
} from "@esport-sumbar/domain";
import type { AdBannerItem } from "@/lib/services/ads";
import { createClient } from "@/lib/supabase/client";

export interface NewsCardItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string[];
  category: string;
  region: string;
  author: string;
  date: string;
  readTime: string;
  imageUrl: string;
  coverImage?: string;
  isHeadline?: boolean;
  mediaType: NewsMediaType;
  externalMediaUrl?: string | null;
  embedId?: string | null;
  embedMeta?: NewsEmbedMeta | null;
}

const CATEGORIES = [
  { id: "all", label: "Semua Kategori" },
  { id: "Agenda Platform", label: "Agenda Platform" },
  { id: "Turnamen Daerah", label: "Turnamen Daerah" },
  { id: "Prestasi & Atlet", label: "Prestasi & Atlet" },
  { id: "Komunitas & Klub", label: "Komunitas & Klub" },
  { id: "Ekosistem & Verifikasi", label: "Ekosistem & Verifikasi" },
];

const MEDIA_FILTERS: Array<{ id: "all" | NewsMediaType; label: string }> = [
  { id: "all", label: "Semua" },
  { id: "article", label: "Artikel" },
  { id: "instagram", label: "Instagram" },
  { id: "youtube", label: "Video YouTube" },
];

const REGION_OPTIONS = [
  { id: "all", label: "Semua 19 Wilayah Sumbar" },
  { id: "Sumatera Barat", label: "Sumatera Barat (Provinsi)" },
  ...REGIONS_DETAIL.map((r) => ({ id: r.name, label: r.name })),
];

function mediaBadgePillClass(mediaType: NewsMediaType): string {
  if (mediaType === "youtube") {
    return "bg-[#B80D3B] text-white";
  }
  if (mediaType === "instagram") {
    return "bg-[#111216] text-[#F6D776]";
  }
  return "bg-[#111216]/10 text-[#111216]";
}

export default function NewsIndexPage() {
  const prefersReduced = useReducedMotion();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedMediaType, setSelectedMediaType] = useState<"all" | NewsMediaType>("all");
  const [selectedRegion, setSelectedRegion] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [articles, setArticles] = useState<NewsCardItem[]>([]);
  const [newsAds, setNewsAds] = useState<AdBannerItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [quickModalItem, setQuickModalItem] = useState<SocialNewsModalItem | null>(null);

  const loadNews = useCallback(async () => {
    setFetchError(null);
    try {
      const res = await fetch("/api/news?limit=50");
      if (!res.ok) {
        setFetchError("Gagal memuat daftar berita dari server. Silakan coba muat ulang.");
        setArticles([]);
        return;
      }
      const json = await res.json();
      if (json.articles && Array.isArray(json.articles) && json.articles.length > 0) {
        setArticles(
          json.articles.map((a: any, idx: number) => {
            const mediaType: NewsMediaType = isValidNewsMediaType(a.mediaType)
              ? a.mediaType
              : "article";
            const embedId: string | null = a.embedId || null;
            const embedMeta: NewsEmbedMeta | null =
              a.embedMeta && typeof a.embedMeta === "object" ? a.embedMeta : null;
            const fallbackYtThumb =
              mediaType === "youtube" && embedId
                ? `https://i.ytimg.com/vi/${embedId}/hqdefault.jpg`
                : undefined;
            const safeCover =
              sanitizeNewsMediaUrl(a.coverImageUrl) ||
              sanitizeNewsMediaUrl(embedMeta?.thumbnailUrl) ||
              fallbackYtThumb;

            return {
              id: a.id,
              title: a.title,
              slug: a.slug,
              excerpt: a.summary || (a.content ? a.content.slice(0, 160) + "..." : ""),
              content: a.content ? [a.content] : [],
              category: a.category,
              region: a.regionName || "Sumatera Barat",
              author: a.authorName || embedMeta?.authorName || "Redaksi ESPORT SUMBAR",
              date: new Date(a.publishedAt).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone: "Asia/Jakarta",
              }),
              readTime:
                mediaType === "youtube"
                  ? "Video Tayang"
                  : mediaType === "instagram"
                  ? "Postingan IG"
                  : "3 min baca",
              imageUrl: safeCover || "",
              coverImage: safeCover,
              isHeadline: idx === 0,
              mediaType,
              externalMediaUrl: a.externalMediaUrl || null,
              embedId,
              embedMeta,
            };
          })
        );
      } else {
        setArticles([]);
      }
    } catch {
      setFetchError("Koneksi ke layanan berita terganggu. Periksa jaringan Anda lalu coba lagi.");
      setArticles([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNews();

    const supabase = createClient() as any;

    const loadNewsAds = async () => {
      try {
        const res = await fetch("/api/ads?placements=news_standard_mid,news");
        if (!res.ok) {
          setNewsAds([]);
          return;
        }
        const json = await res.json();
        setNewsAds(Array.isArray(json.ads) ? json.ads : []);
      } catch {
        setNewsAds([]);
      }
    };

    loadNewsAds();

    const channel = supabase
      .channel("public-articles-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "articles" },
        () => {
          loadNews();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadNews]);

  const filteredNews = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return articles.filter((item) => {
      const matchCat =
        selectedCategory === "all" || item.category === selectedCategory;
      const matchMedia =
        selectedMediaType === "all" || item.mediaType === selectedMediaType;
      const matchReg =
        selectedRegion === "all" || item.region === selectedRegion;
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.excerpt.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q);
      return matchCat && matchMedia && matchReg && matchSearch;
    });
  }, [articles, selectedCategory, selectedMediaType, selectedRegion, searchQuery]);

  const headline = filteredNews[0] ?? null;
  const listItems = headline ? filteredNews.slice(1) : [];

  const openQuickModal = (item: NewsCardItem) => {
    setQuickModalItem({
      title: item.title,
      slug: item.slug,
      category: item.category,
      region: item.region,
      date: item.date,
      summary: item.excerpt,
      coverImage: item.coverImage || item.imageUrl || null,
      mediaType: item.mediaType,
      embedId: item.embedId,
      externalMediaUrl: item.externalMediaUrl,
      embedMeta: item.embedMeta,
    });
  };

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 pb-16 lg:pb-0">
        {/* Band 1: Full-Bleed Arena Obsidian Masthead */}
        <section className="relative overflow-hidden bg-[#0B0C10] border-b border-white/12 py-12 sm:py-16">
          <EditorialBackdrop variant="media" opacityClass="opacity-[0.20]" />
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav
              aria-label="Navigasi halaman"
              className="flex items-center gap-2 text-xs font-mono text-[#C4C8D4] mb-6 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
            >
              <Link href="/" className="hover:text-[#F7F6F2] transition-colors">
                Beranda
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-[#D8A93A] font-bold">Berita &amp; Agenda</span>
            </nav>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              <div className="lg:col-span-8">
                <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                  <Newspaper className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Kabar, Liputan Video &amp; Sorotan Sosial Sumbar</span>
                </span>
                <h1 className="font-heading text-4xl sm:text-6xl font-black uppercase tracking-tight text-[#F7F6F2] mt-2 leading-[0.95] drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                  Berita &amp; Agenda
                </h1>
                <p className="text-sm sm:text-base text-[#C4C8D4] max-w-2xl mt-4 leading-relaxed drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                  Laporan turnamen daerah, tayangan video YouTube yang dapat diputar langsung,
                  sorotan Instagram resmi, dan pembaruan ekosistem dari 19 kota dan kabupaten di
                  Ranah Minang.
                </p>
              </div>

              <div className="lg:col-span-4 flex lg:justify-end">
                <div className="grid grid-cols-2 divide-x divide-white/12 border-t lg:border-t-0 border-white/12 pt-4 lg:pt-0 w-full lg:w-auto">
                  <div className="pr-6">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#C4C8D4] block drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                      Total Publikasi
                    </span>
                    <span className="font-heading text-3xl font-black text-[#F7F6F2] tabular-nums drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                      {articles.length}
                    </span>
                  </div>
                  <div className="pl-6">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#C4C8D4] block drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                      Cakupan Daerah
                    </span>
                    <span className="font-heading text-3xl font-black text-[#D8A93A] uppercase tabular-nums drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                      19 Wilayah
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Band 2: Warm Editorial Stone Magazine & Hairline Filter Bar */}
        <section className="bg-[#F3F0E8] text-[#111216] py-10 sm:py-14 min-h-[60vh]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Sliding-Underline Category Tabs + Media Pills + 19-Region Filter + Hairline Search */}
            <div className="border-b border-[#111216]/14 pb-5 mb-10 flex flex-col gap-5">
              <div
                role="tablist"
                aria-label="Filter kategori berita"
                className="flex items-center gap-6 overflow-x-auto scrollbar-none border-b border-[#111216]/12"
              >
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`relative pb-3.5 text-sm font-heading font-bold uppercase tracking-wider whitespace-nowrap transition-colors min-h-[44px] flex items-center cursor-pointer ${
                        active
                          ? "text-[#111216]"
                          : "text-[#4E5260] hover:text-[#111216]"
                      }`}
                    >
                      <span>{cat.label}</span>
                      {active &&
                        (prefersReduced ? (
                          <span className="absolute left-0 right-0 bottom-0 h-[2.5px] bg-[#B80D3B]" />
                        ) : (
                          <motion.span
                            layoutId="news-category-underline"
                            transition={{ type: "spring", stiffness: 420, damping: 34 }}
                            className="absolute left-0 right-0 bottom-0 h-[2.5px] bg-[#B80D3B]"
                          />
                        ))}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Media Type Filter Pills */}
                <div
                  role="group"
                  aria-label="Filter format media berita"
                  className="flex flex-wrap items-center gap-2"
                >
                  {MEDIA_FILTERS.map((mf) => {
                    const active = selectedMediaType === mf.id;
                    return (
                      <button
                        key={mf.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedMediaType(mf.id)}
                        className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer border ${
                          active
                            ? "bg-[#111216] text-[#F7F6F2] border-[#111216]"
                            : "bg-transparent text-[#4E5260] border-[#111216]/20 hover:border-[#111216] hover:text-[#111216]"
                        }`}
                      >
                        {mf.label}
                      </button>
                    );
                  })}
                </div>

                {/* All 19 Sumbar Regions Selector + Hairline Search */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full lg:w-auto">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="news-region-filter"
                      className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4E5260] shrink-0"
                    >
                      Wilayah:
                    </label>
                    <select
                      id="news-region-filter"
                      value={selectedRegion}
                      onChange={(e) => setSelectedRegion(e.target.value)}
                      className="min-h-[42px] px-3 py-1.5 rounded-lg bg-[#FAF9F5] border border-[#111216]/25 focus:border-[#B80D3B] text-xs font-semibold text-[#111216] outline-none w-full sm:w-52 cursor-pointer"
                    >
                      {REGION_OPTIONS.map((reg) => (
                        <option key={reg.id} value={reg.id}>
                          {reg.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search
                      className="w-4 h-4 text-[#4E5260] absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari judul atau topik warta..."
                      aria-label="Cari berita"
                      className="w-full min-h-[42px] bg-transparent border-b border-[#111216]/25 focus:border-[#B80D3B] pl-7 pr-2 text-sm text-[#111216] placeholder:text-[#4E5260]/75 outline-none transition-colors"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* State 1: Loading */}
            {isLoading && (
              <div className="py-24 flex flex-col items-center justify-center text-center">
                <Loader2 className="w-7 h-7 text-[#B80D3B] animate-spin mb-3" aria-hidden="true" />
                <p className="text-xs font-mono text-[#4E5260] tracking-widest uppercase">
                  Memuat Warta ESPORT SUMBAR...
                </p>
              </div>
            )}

            {/* State 1B: Error */}
            {!isLoading && fetchError && (
              <div className="py-16 border-y border-[#111216]/14 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                  <AlertCircle className="w-6 h-6 text-[#B80D3B] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h2 className="font-heading text-2xl font-black uppercase text-[#111216]">
                      Gagal Memuat Berita
                    </h2>
                    <p className="text-sm text-[#4E5260] mt-1">{fetchError}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsLoading(true);
                    void loadNews();
                  }}
                  className="btn-v5-primary text-xs uppercase tracking-wider shrink-0"
                >
                  Muat Ulang
                </button>
              </div>
            )}

            {/* State 2: Clean Empty Database */}
            {!isLoading && !fetchError && articles.length === 0 && (
              <RevealBlock>
                <div className="flex flex-col gap-10">
                  <div className="py-16 border-y border-[#111216]/14 flex flex-col md:flex-row md:items-center justify-between gap-8">
                    <div className="max-w-xl">
                      <span className="font-mono text-xs uppercase tracking-widest text-[#8A6208] font-bold block mb-2">
                        Portal Publikasi Warta ESPORT SUMBAR
                      </span>
                      <h2 className="font-heading text-3xl sm:text-4xl font-black uppercase text-[#111216] tracking-tight">
                        Belum Ada Warta Diterbitkan
                      </h2>
                      <p className="text-sm sm:text-base text-[#4E5260] mt-3 leading-relaxed">
                        Seluruh siaran pers, laporan turnamen daerah, video YouTube, dan sorotan
                        Instagram sedang dipersiapkan oleh tim redaksi ESPORT SUMBAR.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <Link href="/explore" className="btn-v5-primary text-xs uppercase tracking-wider">
                        <span>Jelajahi Ekosistem</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                      <Link href="/" className="btn-v5-outline-light text-xs uppercase tracking-wider">
                        Kembali ke Beranda
                      </Link>
                    </div>
                  </div>

                  <AdBannerSlot
                    ads={newsAds}
                    tier="standard"
                    placementSlot="news_standard_mid"
                    fallbackPlacements={["news"]}
                    tone="light"
                  />
                </div>
              </RevealBlock>
            )}

            {/* State 3: No Filter Results */}
            {!isLoading && !fetchError && articles.length > 0 && filteredNews.length === 0 && (
              <div className="py-16 border-y border-[#111216]/14 flex flex-col items-start sm:flex-row sm:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                  <Inbox className="w-7 h-7 text-[#4E5260] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h2 className="font-heading text-2xl font-black uppercase text-[#111216]">
                      Tidak Ada Berita yang Cocok
                    </h2>
                    <p className="text-sm text-[#4E5260] mt-1">
                      Tidak ditemukan warta yang sesuai dengan kategori, format media, wilayah,
                      atau kata kunci yang Anda pilih.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("all");
                    setSelectedMediaType("all");
                    setSelectedRegion("all");
                    setSearchQuery("");
                  }}
                  className="btn-v5-outline-light text-xs uppercase tracking-wider shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Filter</span>
                </button>
              </div>
            )}

            {/* State 4: Editorial Magazine Layout (Media-Aware Lead + Hairline Index) */}
            {!isLoading && !fetchError && headline && (
              <div className="flex flex-col gap-12">
                {/* Lead Feature Story */}
                <RevealBlock>
                  <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pb-12 border-b border-[#111216]/14 items-center">
                    <div className="lg:col-span-7">
                      {headline.mediaType === "youtube" && headline.embedId ? (
                        <YouTubeCinemaPlayer
                          embedId={headline.embedId}
                          title={headline.title}
                          coverImage={headline.coverImage}
                          externalUrl={headline.externalMediaUrl}
                          embedMeta={headline.embedMeta}
                          compact={true}
                        />
                      ) : headline.mediaType === "instagram" && headline.embedId ? (
                        <InstagramEditorialPreviewCard
                          title={headline.title}
                          slug={headline.slug}
                          coverImage={headline.coverImage}
                          summary={headline.excerpt}
                          embedMeta={headline.embedMeta}
                          onOpenQuickView={() => openQuickModal(headline)}
                        />
                      ) : (
                        <Link
                          href={`/news/${headline.slug}`}
                          className="group block overflow-hidden rounded-lg bg-[#0B0C10] aspect-[16/10] relative"
                        >
                          {headline.imageUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={headline.imageUrl}
                              alt={headline.title}
                              width={960}
                              height={600}
                              fetchPriority="high"
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                            />
                          ) : (
                            <div className="w-full h-full bg-[#13151C] flex flex-col justify-between p-8">
                              <div className="w-full h-[3px] marawa-top-stripe" />
                              <div>
                                <span className="font-mono text-xs uppercase tracking-widest text-[#D8A93A]">
                                  Laporan Utama Redaksi
                                </span>
                                <p className="font-heading text-3xl sm:text-4xl font-black uppercase text-[#F7F6F2] mt-2 leading-tight line-clamp-3">
                                  {headline.title}
                                </p>
                              </div>
                              <span className="font-mono text-xs text-[#A8ABB6] uppercase">
                                ESPORT SUMBAR / {headline.region}
                              </span>
                            </div>
                          )}
                        </Link>
                      )}
                    </div>

                    <div className="lg:col-span-5 flex flex-col gap-4">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-wider">
                        <span
                          className={`px-2 py-0.5 rounded font-bold text-[10px] ${mediaBadgePillClass(
                            headline.mediaType
                          )}`}
                        >
                          {getNewsMediaBadgeLabel(headline.mediaType, headline.embedMeta)}
                        </span>
                        <span className="text-[#4E5260]">/</span>
                        <span className="font-bold text-[#8A6208]">{headline.category}</span>
                      </div>

                      <Link href={`/news/${headline.slug}`} className="group">
                        <h2 className="font-heading text-3xl sm:text-5xl font-black uppercase text-[#111216] group-hover:text-[#B80D3B] transition-colors leading-[0.98] tracking-tight">
                          {headline.title}
                        </h2>
                      </Link>

                      {headline.excerpt && (
                        <p className="text-sm sm:text-base text-[#4E5260] leading-relaxed line-clamp-3">
                          {headline.excerpt}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-mono text-[#4E5260] pt-2 border-t border-[#111216]/12">
                        <span className="inline-flex items-center gap-1.5 text-[#111216] font-semibold">
                          <MapPin className="w-3.5 h-3.5 text-[#B80D3B]" aria-hidden="true" />
                          {headline.region}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#8A6208]" aria-hidden="true" />
                          {headline.date}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          {headline.readTime}
                        </span>
                      </div>

                      <div className="pt-2 flex flex-wrap items-center gap-4">
                        {headline.mediaType === "youtube" && headline.embedId ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openQuickModal(headline)}
                              className="btn-v5-primary text-xs uppercase tracking-wider"
                            >
                              <Play className="w-3.5 h-3.5 fill-white" aria-hidden="true" />
                              <span>Putar Mode Layar Penuh</span>
                            </button>
                            <Link
                              href={`/news/${headline.slug}`}
                              className="link-editorial text-xs uppercase tracking-wider text-[#111216] hover:text-[#B80D3B]"
                            >
                              <span>Buka Detail</span>
                              <ArrowRight className="w-4 h-4" aria-hidden="true" />
                            </Link>
                          </>
                        ) : headline.mediaType === "instagram" && headline.embedId ? (
                          <Link
                            href={`/news/${headline.slug}`}
                            className="link-editorial text-xs uppercase tracking-wider text-[#111216] hover:text-[#B80D3B]"
                          >
                            <span>Buka Halaman Berita</span>
                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                          </Link>
                        ) : (
                          <Link
                            href={`/news/${headline.slug}`}
                            className="link-editorial text-xs uppercase tracking-wider text-[#111216] hover:text-[#B80D3B]"
                          >
                            <span>Baca Laporan Lengkap</span>
                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </article>
                </RevealBlock>

                {/* Standard Mid-Page Ad Slot */}
                <AdBannerSlot
                  ads={newsAds}
                  tier="standard"
                  placementSlot="news_standard_mid"
                  fallbackPlacements={["news"]}
                  tone="light"
                />

                {/* Crisp Borderless Hairline Headline Index for Remaining Stories */}
                {listItems.length > 0 && (
                  <RevealBlock delay={0.08}>
                    <div>
                      <div className="flex items-baseline justify-between mb-6">
                        <h3 className="font-heading text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#111216]">
                          Indeks Warta Terbaru
                        </h3>
                        <span className="font-mono text-xs text-[#4E5260] tabular-nums">
                          {listItems.length} publikasi lainnya
                        </span>
                      </div>

                      <div className="divide-y divide-[#111216]/14 border-y border-[#111216]/14">
                        {listItems.map((news, idx) => {
                          const isYt = news.mediaType === "youtube" && Boolean(news.embedId);
                          const isIg = news.mediaType === "instagram" && Boolean(news.embedId);
                          const badgeLabel = getNewsMediaBadgeLabel(news.mediaType, news.embedMeta);

                          return (
                            <article
                              key={news.id}
                              className="group py-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-center hover:bg-[#111216]/[0.025] transition-colors px-2 -mx-2"
                            >
                              <div className="md:col-span-1 hidden md:block">
                                <span className="font-heading text-2xl font-black text-[#4E5260]/60 group-hover:text-[#B80D3B] transition-colors tabular-nums">
                                  {String(idx + 2).padStart(2, "0")}
                                </span>
                              </div>

                              <div className="md:col-span-3">
                                {isYt ? (
                                  <button
                                    type="button"
                                    onClick={() => openQuickModal(news)}
                                    aria-label={`Putar video YouTube: ${news.title}`}
                                    className="relative aspect-[16/10] w-full overflow-hidden rounded-md bg-[#0B0C10] block cursor-pointer group/thumb"
                                  >
                                    {news.imageUrl && (
                                      /* eslint-disable-next-line @next/next/no-img-element */
                                      <img
                                        src={news.imageUrl}
                                        alt={news.title}
                                        width={480}
                                        height={300}
                                        className="w-full h-full object-cover group-hover/thumb:scale-[1.04] transition-transform duration-500"
                                      />
                                    )}
                                    <div
                                      aria-hidden="true"
                                      className="absolute inset-0 bg-black/40 group-hover/thumb:bg-black/25 transition-colors flex items-center justify-center"
                                    >
                                      <span className="w-11 h-11 rounded-lg bg-[#D91147] text-white flex items-center justify-center shadow-lg">
                                        <Play className="w-5 h-5 fill-white translate-x-[1px]" />
                                      </span>
                                    </div>
                                    <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-[#0B0C10]/90 text-[9px] font-mono font-bold uppercase text-[#F7F6F2]">
                                      {badgeLabel}
                                    </span>
                                  </button>
                                ) : isIg ? (
                                  <button
                                    type="button"
                                    onClick={() => openQuickModal(news)}
                                    aria-label={`Lihat postingan Instagram: ${news.title}`}
                                    className="relative aspect-[16/10] w-full overflow-hidden rounded-md bg-[#0E1016] border border-[#D8A93A]/35 block text-left cursor-pointer group/thumb"
                                  >
                                    <div className="h-[2.5px] w-full marawa-top-stripe" aria-hidden="true" />
                                    {news.imageUrl ? (
                                      <div className="relative w-full h-full">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                          src={news.imageUrl}
                                          alt={news.title}
                                          width={480}
                                          height={300}
                                          className="w-full h-full object-cover group-hover/thumb:scale-[1.04] transition-transform duration-500"
                                        />
                                        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-[#0B0C10]/90 text-[9px] font-mono font-bold uppercase text-[#F6D776]">
                                          {badgeLabel}
                                        </span>
                                      </div>
                                    ) : (
                                      <div className="w-full h-full p-3.5 flex flex-col justify-between">
                                        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase text-[#FF4D79]">
                                          <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                                          <span>{badgeLabel}</span>
                                        </span>
                                        <span className="font-mono text-xs font-bold text-[#D8A93A] truncate">
                                          {news.embedMeta?.authorHandle
                                            ? `@${news.embedMeta.authorHandle}`
                                            : "Sorotan Resmi IG"}
                                        </span>
                                      </div>
                                    )}
                                  </button>
                                ) : (
                                  <Link
                                    href={`/news/${news.slug}`}
                                    className="block aspect-[16/10] w-full overflow-hidden rounded-md bg-[#13151C]"
                                  >
                                    {news.imageUrl ? (
                                      /* eslint-disable-next-line @next/next/no-img-element */
                                      <img
                                        src={news.imageUrl}
                                        alt={news.title}
                                        width={480}
                                        height={300}
                                        className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                                      />
                                    ) : (
                                      <div className="w-full h-full bg-[#13151C] p-4 flex flex-col justify-between">
                                        <span className="w-8 h-[2px] bg-[#D91147]" />
                                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#D8A93A]">
                                          {news.category}
                                        </span>
                                      </div>
                                    )}
                                  </Link>
                                )}
                              </div>

                              <div className="md:col-span-6 flex flex-col gap-1.5">
                                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider">
                                  <span
                                    className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${mediaBadgePillClass(
                                      news.mediaType
                                    )}`}
                                  >
                                    {badgeLabel}
                                  </span>
                                  <span className="font-bold text-[#B80D3B]">{news.category}</span>
                                  <span className="text-[#4E5260]">/</span>
                                  <span className="text-[#4E5260]">{news.region}</span>
                                </div>
                                <Link href={`/news/${news.slug}`}>
                                  <h4 className="font-heading text-2xl font-black uppercase text-[#111216] group-hover:text-[#B80D3B] transition-colors leading-snug line-clamp-2">
                                    {news.title}
                                  </h4>
                                </Link>
                                {news.excerpt && (
                                  <p className="text-sm text-[#4E5260] line-clamp-2 leading-relaxed">
                                    {news.excerpt}
                                  </p>
                                )}
                              </div>

                              <div className="md:col-span-2 flex md:flex-col items-center md:items-end justify-between gap-2 text-xs font-mono text-[#4E5260]">
                                <span className="tabular-nums">{news.date}</span>
                                <div className="flex items-center gap-3">
                                  {isYt && (
                                    <button
                                      type="button"
                                      onClick={() => openQuickModal(news)}
                                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#B80D3B] hover:bg-[#960930] text-white text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                                    >
                                      <Film className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>Putar</span>
                                    </button>
                                  )}
                                  {isIg && (
                                    <button
                                      type="button"
                                      onClick={() => openQuickModal(news)}
                                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#111216] hover:bg-[#252936] text-[#F6D776] text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                                    >
                                      <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>Lihat</span>
                                    </button>
                                  )}
                                  <Link
                                    href={`/news/${news.slug}`}
                                    className="inline-flex items-center gap-1 text-[#111216] font-bold hover:text-[#B80D3B] transition-colors min-h-[38px]"
                                  >
                                    <span>{isYt || isIg ? "Detail" : "Baca"}</span>
                                    <ArrowRight
                                      className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform"
                                      aria-hidden="true"
                                    />
                                  </Link>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </div>
                  </RevealBlock>
                )}
              </div>
            )}
          </div>
        </section>

        <SocialNewsQuickModal
          item={quickModalItem}
          onClose={() => setQuickModalItem(null)}
        />
      </main>

      <Footer />
    </div>
  );
}
