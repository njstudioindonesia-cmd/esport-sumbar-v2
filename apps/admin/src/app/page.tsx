"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { AdminNavbar } from "@/components/AdminNavbar";
import {
  ShieldCheck,
  Users,
  FileText,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  Megaphone,
  Trophy,
  History,
  ArrowUpRight,
} from "lucide-react";
import { StatusBadge } from "@esport-sumbar/ui";
import {
  getDashboardMetricsAction,
  type DashboardMetrics,
} from "@/app/actions/dashboard";
import { getAdminCache, setAdminCache } from "@/lib/cache/client-cache";

const EMPTY_METRICS: DashboardMetrics = {
  pendingVerifications: 0,
  verifiedProfiles: 0,
  totalArticles: 0,
  totalReports: 0,
  totalAccounts: 0,
  totalProfiles: 0,
  recentQueue: [],
};

const CACHE_KEY = "admin:dashboard:metrics";

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics>(
    () => getAdminCache<DashboardMetrics>(CACHE_KEY) || EMPTY_METRICS
  );
  const [isLoading, setIsLoading] = useState(() => !getAdminCache<DashboardMetrics>(CACHE_KEY));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  const loadMetrics = useCallback(async (force = false) => {
    const cached = !force ? getAdminCache<DashboardMetrics>(CACHE_KEY) : null;
    if (cached) {
      setMetrics(cached);
      setIsLoading(false);
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setErrorNotice(null);

    try {
      const res = await getDashboardMetricsAction();
      if (res.success && res.data) {
        setMetrics(res.data);
        setAdminCache(CACHE_KEY, res.data);
      } else if (res.error) {
        setErrorNotice(res.error);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal memuat metrik admin";
      setErrorNotice(msg);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadMetrics(false);
  }, [loadMetrics]);

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col lg:flex-row">
      <AdminNavbar />

      <main className="flex-1 min-w-0 px-5 py-6 sm:px-8 sm:py-8 flex flex-col gap-8 max-w-[1440px] w-full mx-auto">
        {/* Editorial Page Masthead */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.09] pb-6">
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-mono font-bold uppercase tracking-[0.16em] text-[#D8A93A]">
              OPERASIONAL SATU PINTU · RANAH MINANG
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[#F7F6F2] tracking-tight leading-none">
              Ringkasan Operasional Platform
            </h1>
            <p className="text-xs sm:text-sm text-[#A8ABB6] max-w-2xl">
              Sistem Pengurus &amp; Verifikasi Satu Pintu ESPORT SUMBAR. Terhubung langsung ke Supabase.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => loadMetrics(true)}
              disabled={isLoading || isRefreshing}
              className="admin-btn-secondary disabled:opacity-50 whitespace-nowrap"
              title="Segarkan Data"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#D8A93A] ${isLoading || isRefreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Segarkan</span>
            </button>
            <span className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#2BB673]/12 border border-[#2BB673]/30 text-[#2BB673] text-xs font-bold flex items-center gap-2 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-[#2BB673]" />
              <span>Supabase Terhubung</span>
            </span>
          </div>
        </div>

        {errorNotice && (
          <div className="p-4 rounded-lg bg-[#E59A2D]/12 border border-[#E59A2D]/35 flex items-center justify-between gap-3 text-xs text-[#FCD34D]">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Peringatan sistem: {errorNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => loadMetrics(true)}
              className="underline hover:text-white font-semibold shrink-0 cursor-pointer"
            >
              Coba lagi
            </button>
          </div>
        )}

        {/* Anti-Box Editorial Divided KPI Strip (Zero 4 Floating Boxes!) */}
        <section
          aria-label="Ringkasan Metrik Utama"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-white/[0.09] bg-[#111319] divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]"
        >
          <Link
            href="/verification"
            prefetch={false}
            className="p-5 sm:p-6 flex flex-col gap-2 hover:bg-white/[0.025] transition-colors group"
          >
            <div className="flex items-center justify-between text-[#8B8F9C]">
              <span className="text-[11px] font-mono uppercase tracking-[0.12em] font-semibold">
                Antrean Verifikasi
              </span>
              <ShieldCheck className="w-4 h-4 text-[#D8A93A]" aria-hidden="true" />
            </div>
            <div className="font-display text-4xl font-extrabold text-[#F7F6F2] tabular-nums leading-none mt-1">
              {isLoading ? (
                <div className="h-9 w-16 rounded admin-skeleton" />
              ) : (
                metrics.pendingVerifications
              )}
            </div>
            <div className="flex items-center justify-between text-xs text-[#8B8F9C] mt-1">
              <span>Menunggu pemeriksaan tim</span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100 group-hover:text-[#D8A93A] transition-opacity" />
            </div>
          </Link>

          <Link
            href="/users"
            prefetch={false}
            className="p-5 sm:p-6 flex flex-col gap-2 hover:bg-white/[0.025] transition-colors group"
          >
            <div className="flex items-center justify-between text-[#8B8F9C]">
              <span className="text-[11px] font-mono uppercase tracking-[0.12em] font-semibold">
                Profil Terdaftar
              </span>
              <Users className="w-4 h-4 text-[#2BB673]" aria-hidden="true" />
            </div>
            <div className="font-display text-4xl font-extrabold text-[#F7F6F2] tabular-nums leading-none mt-1 flex items-baseline gap-2">
              {isLoading ? (
                <div className="h-9 w-28 rounded admin-skeleton" />
              ) : (
                <>
                  <span>{metrics.totalProfiles}</span>
                  <span className="text-xs font-mono font-semibold text-[#2BB673]">
                    ({metrics.verifiedProfiles} terverifikasi)
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center justify-between text-xs text-[#8B8F9C] mt-1">
              <span>{metrics.totalAccounts} akun pengguna aktif</span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100 group-hover:text-[#2BB673] transition-opacity" />
            </div>
          </Link>

          <Link
            href="/news"
            prefetch={false}
            className="p-5 sm:p-6 flex flex-col gap-2 hover:bg-white/[0.025] transition-colors group"
          >
            <div className="flex items-center justify-between text-[#8B8F9C]">
              <span className="text-[11px] font-mono uppercase tracking-[0.12em] font-semibold">
                Artikel Warta Terbit
              </span>
              <FileText className="w-4 h-4 text-[#D91147]" aria-hidden="true" />
            </div>
            <div className="font-display text-4xl font-extrabold text-[#F7F6F2] tabular-nums leading-none mt-1">
              {isLoading ? (
                <div className="h-9 w-16 rounded admin-skeleton" />
              ) : (
                metrics.totalArticles
              )}
            </div>
            <div className="flex items-center justify-between text-xs text-[#8B8F9C] mt-1">
              <span>Berita resmi ESPORT SUMBAR</span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100 group-hover:text-[#D91147] transition-opacity" />
            </div>
          </Link>

          <Link
            href="/reports"
            prefetch={false}
            className="p-5 sm:p-6 flex flex-col gap-2 hover:bg-white/[0.025] transition-colors group"
          >
            <div className="flex items-center justify-between text-[#8B8F9C]">
              <span className="text-[11px] font-mono uppercase tracking-[0.12em] font-semibold">
                Laporan UGC
              </span>
              <AlertTriangle className="w-4 h-4 text-[#E59A2D]" aria-hidden="true" />
            </div>
            <div className="font-display text-4xl font-extrabold text-[#F7F6F2] tabular-nums leading-none mt-1">
              {isLoading ? (
                <div className="h-9 w-16 rounded admin-skeleton" />
              ) : (
                metrics.totalReports
              )}
            </div>
            <div className="flex items-center justify-between text-xs text-[#8B8F9C] mt-1">
              <span>Laporan konten aktif</span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100 group-hover:text-[#E59A2D] transition-opacity" />
            </div>
          </Link>
        </section>

        {/* Open Asymmetric Split: Queue List (8 cols) + Command Rail (4 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 8 Cols: Open Hairline Verification Queue */}
          <section className="lg:col-span-8 flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-white/[0.09]">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#D8A93A]" aria-hidden="true" />
                <h2 className="font-display text-xl font-bold uppercase tracking-wide text-[#F7F6F2]">
                  Antrean Verifikasi &amp; Profil Terbaru
                </h2>
              </div>
              <Link
                href="/verification"
                prefetch={false}
                className="text-xs font-bold text-[#FF4D79] hover:text-white inline-flex items-center gap-1 transition-colors"
              >
                <span>Lihat Semua ({metrics.recentQueue?.length ?? 0})</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            {isLoading ? (
              <div className="divide-y divide-white/[0.06]">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-lg admin-skeleton shrink-0" />
                      <div className="flex flex-col gap-2">
                        <div className="h-3.5 w-40 rounded admin-skeleton" />
                        <div className="h-3 w-56 rounded admin-skeleton" />
                      </div>
                    </div>
                    <div className="h-8 w-20 rounded-lg admin-skeleton" />
                  </div>
                ))}
              </div>
            ) : !metrics.recentQueue || metrics.recentQueue.length === 0 ? (
              <div className="py-14 text-center border-b border-white/[0.07] text-sm text-[#8B8F9C]">
                Tidak ada pengajuan verifikasi yang tertunda saat ini.
              </div>
            ) : (
              <div className="divide-y divide-white/[0.07] border-b border-white/[0.07]">
                {metrics.recentQueue.map((item) => (
                  <div
                    key={item.id}
                    className="py-3.5 px-2 -mx-2 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.025] transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {item.avatarUrl ? (
                        <img
                          src={item.avatarUrl}
                          alt={item.name || "Avatar"}
                          loading="lazy"
                          className="w-10 h-10 rounded-lg object-cover border border-white/[0.12] shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-[#161922] border border-white/[0.10] flex items-center justify-center text-sm font-bold text-[#A8ABB6] shrink-0">
                          {(item.name || "U").charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-[#F7F6F2] truncate">
                            {item.name || "Tanpa Nama"}
                          </span>
                          {item.ign && item.ign !== "-" && (
                            <span className="text-xs font-mono text-[#D8A93A]">
                              &quot;{item.ign}&quot;
                            </span>
                          )}
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#1C1F29] border border-white/[0.08] text-[#A8ABB6] uppercase font-mono">
                            {item.type || "player"}
                          </span>
                        </div>
                        <span className="text-xs text-[#8B8F9C] font-mono truncate">
                          {item.esportId || "-"} &bull; {item.game || "Esport"} &bull;{" "}
                          {item.region || "Sumatera Barat"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-center">
                      <StatusBadge status={item.status as any} size="sm" />
                      <Link
                        href="/verification"
                        prefetch={false}
                        className="h-8 px-3 rounded-lg bg-[#161922] hover:bg-[#D91147] border border-white/[0.10] hover:border-transparent text-xs font-semibold text-[#F7F6F2] inline-flex items-center gap-1 transition-colors"
                      >
                        <span>Periksa</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Right 4 Cols: Editorial Quick Command Rail */}
          <aside className="lg:col-span-4 flex flex-col lg:border-l lg:border-white/[0.08] lg:pl-8">
            <div className="pb-4 border-b border-white/[0.09]">
              <h2 className="font-display text-xl font-bold uppercase tracking-wide text-[#F7F6F2]">
                Aksi Cepat Pengurus
              </h2>
              <p className="text-xs text-[#8B8F9C] mt-0.5">
                Pintasan modul operasional harian ESPORT SUMBAR.
              </p>
            </div>

            <div className="divide-y divide-white/[0.07]">
              {[
                {
                  href: "/verification",
                  title: "Persetujuan EO, Venue & Verifikasi",
                  sub: "Tinjau antrean organisasi & lencana atlet",
                  icon: ShieldCheck,
                  accent: "text-[#D8A93A]",
                },
                {
                  href: "/ads",
                  title: "Iklan 3 Tier & Logo Sponsor",
                  sub: "Kelola banner iklan, sponsor strip, & Ad Insights",
                  icon: Megaphone,
                  accent: "text-[#D91147]",
                },
                {
                  href: "/news",
                  title: "Buat Artikel Berita Baru",
                  sub: "Terbitkan berita & unggah foto sampul warta",
                  icon: FileText,
                  accent: "text-[#F7F6F2]",
                },
                {
                  href: "/tournaments",
                  title: "Pengesahan Turnamen Rated",
                  sub: "Verifikasi bobot rating ESBR Tier 1 & Tier 2",
                  icon: Trophy,
                  accent: "text-[#2BB673]",
                },
                {
                  href: "/users",
                  title: `Kelola Direktori Pengguna (${metrics.totalAccounts})`,
                  sub: "Cari, inspeksi, atau bersihkan akun staging",
                  icon: Users,
                  accent: "text-[#A8ABB6]",
                },
                {
                  href: "/audit",
                  title: "Periksa Log Audit Sistem",
                  sub: "Jejak permanen seluruh keputusan admin",
                  icon: History,
                  accent: "text-[#8B8F9C]",
                },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.href}
                    href={action.href}
                    prefetch={false}
                    className="py-3.5 flex items-center justify-between gap-3 group hover:bg-white/[0.025] px-2 -mx-2 rounded-lg transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${action.accent}`} aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#F7F6F2] group-hover:text-white truncate">
                          {action.title}
                        </p>
                        <p className="text-xs text-[#8B8F9C] truncate">{action.sub}</p>
                      </div>
                    </div>
                    <ArrowRight
                      className="w-4 h-4 text-[#6E7385] group-hover:text-[#D91147] group-hover:translate-x-0.5 transition-all shrink-0"
                      aria-hidden="true"
                    />
                  </Link>
                );
              })}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
