import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ChevronRight,
  Building2,
  UserPlus,
  Newspaper,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EsportCard } from "@/components/card/EsportCard";
import { REGIONS_DETAIL } from "@/data/regions";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";
import { getPublicProfilesList } from "@/lib/services/public-profiles";
import { getLatestArticles } from "@/lib/services/news";

export const instant = false;

export function generateStaticParams() {
  return REGIONS_DETAIL.map((r) => ({ slug: r.slug }));
}

export default async function RegionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const region = REGIONS_DETAIL.find((r) => r.slug === slug);

  if (!region) {
    notFound();
  }

  const profilesResult = await getPublicProfilesList({ regionCode: region.code, limit: 24 });
  const regionProfiles = profilesResult.profiles;
  const localNews = await getLatestArticles({ regionId: region.id, limit: 3 });

  const playerCount = regionProfiles.filter((p) => p.entityType === "player").length;
  const teamCount = regionProfiles.filter((p) => p.entityType === "team").length;
  const coachCount = regionProfiles.filter((p) => p.entityType === "coach").length;

  return (
    <div className="min-h-screen bg-[#05051A] text-[#F5F7FF] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-24 lg:pb-14">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs font-mono text-[#8E97B4] mb-6 overflow-x-auto whitespace-nowrap">
          <Link href="/" className="hover:text-white transition-colors">
            Beranda
          </Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <Link href="/regions" className="hover:text-white transition-colors">
            19 Wilayah
          </Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <span className="text-white font-semibold">{region.name}</span>
        </nav>

        {/* Region Header */}
        <div className="p-6 sm:p-8 rounded-2xl bg-[#0C0C26] border border-[#242456] mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-[#14143A] border border-[#D4AF37]/70 flex flex-col items-center justify-center shrink-0">
              <span className="font-heading font-bold text-lg text-white">{region.code}</span>
              <span className="text-[11px] font-mono text-[#D4AF37]">SUMBAR</span>
            </div>
            <div>
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[#FF4D79]">
                {region.type === "kota" ? "Kota Otonom" : "Kabupaten"} • Direktori Daerah
              </span>
              <h1 className="font-heading text-3xl sm:text-4xl font-bold uppercase text-white mt-0.5">
                {region.name}
              </h1>
            </div>
          </div>

          <Link
            href="/register"
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Daftar di {region.name}</span>
          </Link>
        </div>

        {/* Stats & Regional Service Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-10">
          <div className="lg:col-span-7 grid grid-cols-3 gap-3">
            <div className="p-5 rounded-2xl bg-[#0C0C26] border border-[#242456]">
              <span className="text-xs font-mono text-[#8E97B4] uppercase block">Atlet</span>
              <span className="font-heading text-3xl font-bold text-white block mt-1">
                {playerCount}
              </span>
            </div>
            <div className="p-5 rounded-2xl bg-[#0C0C26] border border-[#242456]">
              <span className="text-xs font-mono text-[#8E97B4] uppercase block">Pelatih</span>
              <span className="font-heading text-3xl font-bold text-white block mt-1">
                {coachCount}
              </span>
            </div>
            <div className="p-5 rounded-2xl bg-[#0C0C26] border border-[#242456]">
              <span className="text-xs font-mono text-[#8E97B4] uppercase block">Klub &amp; Tim</span>
              <span className="font-heading text-3xl font-bold text-[#D4AF37] block mt-1">
                {teamCount}
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 p-5 rounded-2xl bg-[#0C0C26] border border-[#242456] flex flex-col justify-between gap-2">
            <div className="flex items-center gap-2 text-white font-heading text-sm font-bold uppercase">
              <Building2 className="w-4 h-4 text-[#D4AF37]" />
              <span>Layanan Terpadu {region.name}</span>
            </div>
            <p className="text-xs text-[#8E97B4] leading-relaxed">
              Pendaftaran kartu ESPORT ID dan verifikasi satu pintu dilayani langsung melalui
              platform mandiri ESPORT SUMBAR.
            </p>
          </div>
        </div>

        {/* Regional Roster Grid */}
        <section className="mb-12">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-mono uppercase text-[#D4AF37] block">Roster Daerah</span>
              <h2 className="font-heading text-2xl font-bold uppercase text-white">
                Profil Terdaftar di {region.name}
              </h2>
            </div>
            <Link
              href={`/explore?region=${region.code}`}
              className="text-xs font-semibold text-[#FF4D79] hover:text-white transition-colors"
            >
              Filter di Jelajah →
            </Link>
          </div>

          {regionProfiles.length === 0 ? (
            <div className="p-10 rounded-2xl bg-[#0C0C26] border border-[#242456] text-center text-xs text-[#8E97B4]">
              Belum ada profil terdaftar di {region.name}. Jadilah yang pertama mendaftarkan kartu
              Anda.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 justify-items-center">
              {regionProfiles.map((p) => {
                const card = mapProfileToCardVariantItem(p);
                return (
                  <div key={p.id} className="w-[250px] flex flex-col items-center gap-2">
                    <EsportCard
                      type={card.type}
                      rarity={card.rarity}
                      verification={card.verification}
                      data={card.data}
                      size="sm"
                      interactive={true}
                    />
                    <Link
                      href={`/${p.entityType}/${p.slug}`}
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#0C0C26] border border-[#242456] hover:border-[#D91147]/60 text-xs font-semibold text-white flex items-center justify-between transition-colors"
                    >
                      <span className="truncate">{p.ign || p.displayName}</span>
                      <ChevronRight className="w-4 h-4 text-[#FF4D79] shrink-0" />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Local News Section (Wired!) */}
        {localNews && localNews.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-5">
              <Newspaper className="w-5 h-5 text-[#FF4D79]" />
              <h2 className="font-heading text-2xl font-bold uppercase text-white">
                Warta Wilayah {region.name}
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {localNews.map((article) => (
                <Link
                  key={article.id}
                  href={`/news/${article.slug}`}
                  className="p-5 rounded-2xl bg-[#0C0C26] border border-[#242456] hover:border-[#D91147]/60 flex flex-col justify-between gap-3 transition-colors"
                >
                  <div>
                    <span className="text-xs font-mono text-[#FF4D79] uppercase">
                      {article.category}
                    </span>
                    <h3 className="font-heading text-lg font-bold text-white mt-1 line-clamp-2">
                      {article.title}
                    </h3>
                  </div>
                  <span className="text-xs font-mono text-[#8E97B4]">
                    {new Date(article.publishedAt).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      timeZone: "Asia/Jakarta",
                    })}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
