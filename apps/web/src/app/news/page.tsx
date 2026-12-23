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
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import { AdBannerSlot } from "@/components/ads/AdBannerSlot";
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
}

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

const CATEGORIES = [
  { id: "all", label: "Semua Kategori" },
  { id: "Agenda Platform", label: "Agenda Platform" },
  { id: "Turnamen Daerah", label: "Turnamen Daerah" },
  { id: "Prestasi & Atlet", label: "Prestasi & Atlet" },
  { id: "Komunitas & Klub", label: "Komunitas & Klub" },
  { id: "Ekosistem & Verifikasi", label: "Ekosistem & Verifikasi" },
];

const REGIONS = [
  { id: "all", label: "Semua Wilayah" },
  { id: "Sumatera Barat", label: "Sumbar" },
  { id: "Kota Padang", label: "Padang" },
  { id: "Kota Bukittinggi", label: "Bukittinggi" },
  { id: "Kota Payakumbuh", label: "Payakumbuh" },
];

export default function NewsIndexPage() {
  const prefersReduced = useReducedMotion();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedRegion, setSelectedRegion] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [articles, setArticles] = useState<NewsCardItem[]>([]);
  const [newsAds, setNewsAds] = useState<AdBannerItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadNews = useCallback(async () => {
    try {
      const res = await fetch("/api/news?limit=30");
      if (res.ok) {
        const json = await res.json();
        if (json.articles && Array.isArray(json.articles) && json.articles.length > 0) {
          setArticles(
            json.articles.map((a: any, idx: number) => ({
              id: a.id,
              title: a.title,
              slug: a.slug,
              excerpt: a.summary || (a.content ? a.content.slice(0, 160) + "..." : ""),
              content: a.content ? [a.content] : [],
              category: a.category,
              region: a.regionName || "Sumatera Barat",
              author: a.authorName || "Redaksi ESPORT SUMBAR",
              date: new Date(a.publishedAt).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone: "Asia/Jakarta",
              }),
              readTime: "3 min baca",
              imageUrl: sanitizeNewsCoverUrl(a.coverImageUrl) || "",
              coverImage: sanitizeNewsCoverUrl(a.coverImageUrl),
              isHeadline: idx === 0,
            }))
          );
        } else {
          setArticles([]);
        }
      } else {
        setArticles([]);
      }
    } catch {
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
    return articles.filter((item) => {
      const matchCat =
        selectedCategory === "all" || item.category === selectedCategory;
      const matchReg =
        selectedRegion === "all" || item.region === selectedRegion;
      const matchSearch =
        !searchQuery.trim() ||
        item.title.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
        item.excerpt.toLowerCase().includes(searchQuery.toLowerCase().trim());
      return matchCat && matchReg && matchSearch;
    });
  }, [articles, selectedCategory, selectedRegion, searchQuery]);

  const headline = filteredNews.find((n) => n.isHeadline) || filteredNews[0];
  const listItems = headline ? filteredNews.filter((n) => n.id !== headline.id) : [];

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 pb-16 lg:pb-0">
        {/* Band 1: Full-Bleed Arena Obsidian Masthead */}
        <section className="bg-[#0B0C10] border-b border-white/12 py-12 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav
              aria-label="Navigasi halaman"
              className="flex items-center gap-2 text-xs font-mono text-[#8B8F9C] mb-6"
            >
              <Link href="/" className="hover:text-[#F7F6F2] transition-colors">
                Beranda
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-[#D8A93A] font-bold">Berita &amp; Agenda</span>
            </nav>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              <div className="lg:col-span-8">
                <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                  <Newspaper className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Kabar &amp; Warta Esport Sumatera Barat</span>
                </span>
                <h1 className="font-heading text-4xl sm:text-6xl font-black uppercase tracking-tight text-[#F7F6F2] mt-2 leading-[0.95]">
                  Berita &amp; Agenda
                </h1>
                <p className="text-sm sm:text-base text-[#A8ABB6] max-w-2xl mt-4 leading-relaxed">
                  Laporan turnamen daerah, pengumuman regulasi rating ESBR, profil prestasi atlet,
                  dan pembaruan ekosistem dari 19 kota dan kabupaten di Ranah Minang.
                </p>
              </div>

              <div className="lg:col-span-4 flex lg:justify-end">
                <div className="grid grid-cols-2 divide-x divide-white/12 border-t lg:border-t-0 border-white/12 pt-4 lg:pt-0 w-full lg:w-auto">
                  <div className="pr-6">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#8B8F9C] block">
                      Total Publikasi
                    </span>
                    <span className="font-heading text-3xl font-black text-[#F7F6F2] tabular-nums">
                      {articles.length}
                    </span>
                  </div>
                  <div className="pl-6">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#8B8F9C] block">
                      Pembaruan
                    </span>
                    <span className="font-heading text-3xl font-black text-[#D8A93A] uppercase">
                      Live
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
            {/* Sliding-Underline Category Tabs + Region & Hairline Search */}
            <div className="border-b border-[#111216]/14 pb-4 mb-10 flex flex-col gap-5">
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

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                {/* Inline Region Filter Strip */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#4E5260]">
                    Wilayah:
                  </span>
                  {REGIONS.map((reg) => {
                    const active = selectedRegion === reg.id;
                    return (
                      <button
                        key={reg.id}
                        type="button"
                        onClick={() => setSelectedRegion(reg.id)}
                        className={`text-xs font-mono uppercase tracking-wide py-1.5 border-b-2 transition-colors cursor-pointer ${
                          active
                            ? "border-[#8A6208] text-[#111216] font-bold"
                            : "border-transparent text-[#4E5260] hover:text-[#111216]"
                        }`}
                      >
                        {reg.label}
                      </button>
                    );
                  })}
                </div>

                {/* Hairline Search Input */}
                <div className="relative w-full md:w-72">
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
                    className="w-full min-h-[42px] bg-transparent border-b border-[#111216]/25 focus:border-[#B80D3B] pl-7 pr-2 text-sm text-[#111216] placeholder:text-[#4E5260]/70 outline-none transition-colors"
                  />
                </div>
              </div>
            </div>

            {/* State 1: Loading */}
            {isLoading && (
              <div className="py-24 flex flex-col items-center justify-center text-center">
                <Loader2 className="w-7 h-7 text-[#B80D3B] animate-spin mb-3" />
                <p className="text-xs font-mono text-[#4E5260] tracking-widest uppercase">
                  Memuat Warta ESPORT SUMBAR...
                </p>
              </div>
            )}

            {/* State 2: Clean Empty Database */}
            {!isLoading && articles.length === 0 && (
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
                        Seluruh siaran pers, laporan turnamen daerah, dan agenda ekosistem sedang
                        dipersiapkan dan dikurasi oleh tim redaksi ESPORT SUMBAR.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <Link href="/explore" className="btn-v5-primary text-xs uppercase tracking-wider">
                        <span>Jelajahi Ekosistem</span>
                        <ArrowRight className="w-4 h-4" />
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
            {!isLoading && articles.length > 0 && filteredNews.length === 0 && (
              <div className="py-16 border-y border-[#111216]/14 flex flex-col items-start sm:flex-row sm:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                  <Inbox className="w-7 h-7 text-[#4E5260] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h2 className="font-heading text-2xl font-black uppercase text-[#111216]">
                      Tidak Ada Berita yang Cocok
                    </h2>
                    <p className="text-sm text-[#4E5260] mt-1">
                      Tidak ditemukan warta yang sesuai dengan kategori, wilayah, atau kata kunci
                      yang Anda pilih.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("all");
                    setSelectedRegion("all");
                    setSearchQuery("");
                  }}
                  className="btn-v5-outline-light text-xs uppercase tracking-wider shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Filter</span>
                </button>
              </div>
            )}

            {/* State 4: Editorial Magazine Layout (1 Prominent Lead Feature + Hairline Index) */}
            {!isLoading && headline && (
              <div className="flex flex-col gap-12">
                {/* Lead Feature Story */}
                <RevealBlock>
                  <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pb-12 border-b border-[#111216]/14 items-center">
                    <Link
                      href={`/news/${headline.slug}`}
                      className="lg:col-span-7 group block overflow-hidden rounded-lg bg-[#0B0C10] aspect-[16/10] relative"
                    >
                      {headline.imageUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={headline.imageUrl}
                          alt={headline.title}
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

                    <div className="lg:col-span-5 flex flex-col gap-4">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono uppercase tracking-wider">
                        <span className="font-bold text-[#B80D3B]">Laporan Utama</span>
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

                      <div className="pt-2">
                        <Link
                          href={`/news/${headline.slug}`}
                          className="link-editorial text-xs uppercase tracking-wider text-[#111216] hover:text-[#B80D3B]"
                        >
                          <span>Baca Laporan Lengkap</span>
                          <ArrowRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
                  </article>
                </RevealBlock>

                {/* Standard Mid-Page Ad Slot (Active ad or SPACE AVAILABLE) */}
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
                          {listItems.length} artikel lainnya
                        </span>
                      </div>

                      <div className="divide-y divide-[#111216]/14 border-y border-[#111216]/14">
                        {listItems.map((news, idx) => (
                          <Link
                            key={news.id}
                            href={`/news/${news.slug}`}
                            className="group py-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-center hover:bg-[#111216]/[0.025] transition-colors px-2 -mx-2"
                          >
                            <div className="md:col-span-1 hidden md:block">
                              <span className="font-heading text-2xl font-black text-[#4E5260]/60 group-hover:text-[#B80D3B] transition-colors tabular-nums">
                                {String(idx + 2).padStart(2, "0")}
                              </span>
                            </div>

                            <div className="md:col-span-3">
                              <div className="aspect-[16/10] w-full overflow-hidden rounded-md bg-[#13151C]">
                                {news.imageUrl ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={news.imageUrl}
                                    alt={news.title}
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
                              </div>
                            </div>

                            <div className="md:col-span-6 flex flex-col gap-1.5">
                              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider">
                                <span className="font-bold text-[#B80D3B]">{news.category}</span>
                                <span className="text-[#4E5260]">/</span>
                                <span className="text-[#4E5260]">{news.region}</span>
                              </div>
                              <h4 className="font-heading text-2xl font-black uppercase text-[#111216] group-hover:text-[#B80D3B] transition-colors leading-snug line-clamp-2">
                                {news.title}
                              </h4>
                              {news.excerpt && (
                                <p className="text-sm text-[#4E5260] line-clamp-2 leading-relaxed">
                                  {news.excerpt}
                                </p>
                              )}
                            </div>

                            <div className="md:col-span-2 flex md:flex-col items-center md:items-end justify-between gap-2 text-xs font-mono text-[#4E5260]">
                              <span className="tabular-nums">{news.date}</span>
                              <span className="inline-flex items-center gap-1 text-[#111216] font-bold group-hover:text-[#B80D3B] transition-colors">
                                <span>Baca</span>
                                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                              </span>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </RevealBlock>
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
