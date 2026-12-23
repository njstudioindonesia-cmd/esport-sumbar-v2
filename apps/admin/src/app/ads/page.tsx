"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { AdminNavbar } from "@/components/AdminNavbar";
import {
  Megaphone,
  BarChart3,
  Award,
  Plus,
  Download,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Eye,
  MousePointerClick,
  Percent,
  Layers,
  Monitor,
  Smartphone,
  Edit2,
  Trash2,
  Pause,
  Play,
  Upload,
  ExternalLink,
  X,
  Image as ImageIcon,
} from "lucide-react";
import {
  getAdsStudioBundleAction,
  saveAdCampaignAdminAction,
  toggleAdStatusAdminAction,
  deleteAdCampaignAdminAction,
  saveSponsorLogoAdminAction,
  deleteSponsorLogoAdminAction,
  uploadAdMediaAdminAction,
  type AdInsightsDashboardData,
  type AdCampaignItem,
  type AdTier,
  type AdStatus,
  type SponsorLogoItem,
  type SponsorTier,
} from "@/app/actions/ads";
import { getAdminCache, setAdminCache, invalidateAdminCache } from "@/lib/cache/client-cache";
import {
  formatIsoToJakartaInput,
  formatIsoToJakartaDisplay,
} from "@esport-sumbar/domain";

const PLACEMENT_OPTIONS: Array<{
  value: string;
  label: string;
  tier: AdTier;
  dimensions: string;
}> = [
  {
    value: "home_premium_prime",
    label: "Beranda Prime (Bawah Hero & Sponsor Bar)",
    tier: "premium",
    dimensions: "Desktop 1200x260, Mobile 720x280",
  },
  {
    value: "tournaments_premium_top",
    label: "Turnamen Atas (Atas Jadwal Kompetisi)",
    tier: "premium",
    dimensions: "Desktop 1200x260, Mobile 720x280",
  },
  {
    value: "leaderboard_premium_top",
    label: "Peringkat Atas (Atas Podium OVR)",
    tier: "premium",
    dimensions: "Desktop 1200x260, Mobile 720x280",
  },
  {
    value: "home_standard_mid",
    label: "Beranda Tengah (Antara Live & Galeri Kartu)",
    tier: "standard",
    dimensions: "Desktop 970x180, Mobile 640x220",
  },
  {
    value: "explore_standard_mid",
    label: "Direktori Jelajah Tengah (Antara Filter & Grid)",
    tier: "standard",
    dimensions: "Desktop 970x180, Mobile 640x220",
  },
  {
    value: "news_standard_mid",
    label: "Halaman Berita Tengah (Bawah Berita Utama)",
    tier: "standard",
    dimensions: "Desktop 970x180, Mobile 640x220",
  },
  {
    value: "news_detail_basic",
    label: "Detail Artikel Berita (Bawah Isi Artikel)",
    tier: "basic",
    dimensions: "Desktop 728x110, Mobile 640x160",
  },
  {
    value: "profile_basic_footer",
    label: "Footer Profil Publik (Bagian Bawah Profil)",
    tier: "basic",
    dimensions: "Desktop 728x110, Mobile 640x160",
  },
  {
    value: "directory_basic_inline",
    label: "Inline Direktori (Venue, Game, Daerah)",
    tier: "basic",
    dimensions: "Desktop 728x110, Mobile 640x160",
  },
];

const TIER_HINTS: Record<
  AdTier,
  { badge: string; desc: string; defaultPlacement: string; aspectHint: string }
> = {
  premium: {
    badge: "SPONSOR UTAMA",
    desc: "Spotlight editorial penuh di atas lipatan (viewability > 78%).",
    defaultPlacement: "home_premium_prime",
    aspectHint: "Desktop 1200x260 px · Mobile 720x280 px",
  },
  standard: {
    badge: "PARTNER",
    desc: "Banner editorial tengah halaman dengan CLS 0 di transisi band.",
    defaultPlacement: "home_standard_mid",
    aspectHint: "Desktop 970x180 px · Mobile 640x220 px",
  },
  basic: {
    badge: "IKLAN",
    desc: "Strip kontekstual ringkas untuk UMKM, warnet, atau kafe lokal.",
    defaultPlacement: "news_detail_basic",
    aspectHint: "Desktop 728x110 px · Mobile 640x160 px",
  },
};

const SPONSOR_TIER_LABELS: Record<SponsorTier, string> = {
  utama: "Sponsor Utama",
  resmi: "Partner Resmi",
  komunitas: "Komunitas",
};

function tierPillClass(tier: AdTier) {
  if (tier === "premium") {
    return "bg-[#D8A93A]/20 text-[#FDE68A] border border-[#D8A93A]/45";
  }
  if (tier === "standard") {
    return "bg-[#D91147]/20 text-[#FF85A5] border border-[#D91147]/45";
  }
  return "bg-sky-500/15 text-sky-300 border border-sky-500/35";
}

function escapeCsvCell(val: string | number | null | undefined): string {
  const s = String(val ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export default function AdminAdsInsightsPage() {
  const [activeTab, setActiveTab] = useState<"insights" | "campaigns" | "sponsors">("insights");
  const [periodDays, setPeriodDays] = useState<7 | 14 | 30>(30);
  const [insights, setInsights] = useState<AdInsightsDashboardData | null>(null);
  const [sponsors, setSponsors] = useState<SponsorLogoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Campaign tab filter & modal
  const [tierFilter, setTierFilter] = useState<"all" | AdTier>("all");
  const [adModalOpen, setAdModalOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<AdCampaignItem | null>(null);
  const [adSaving, setAdSaving] = useState(false);
  const [uploadingDesktop, setUploadingDesktop] = useState(false);
  const [uploadingMobile, setUploadingMobile] = useState(false);
  const [adForm, setAdForm] = useState({
    title: "",
    subtitle: "",
    adTier: "premium" as AdTier,
    advertiserName: "",
    ctaLabel: "Pelajari Selengkapnya",
    placement: "home_premium_prime",
    desktopImageUrl: "",
    mobileImageUrl: "",
    altText: "",
    targetUrl: "",
    openInNewTab: true,
    priority: 80,
    targetDevice: "all" as "all" | "desktop" | "mobile",
    status: "published" as AdStatus,
    startAt: "",
    endAt: "",
  });

  // Sponsor modal
  const [sponsorModalOpen, setSponsorModalOpen] = useState(false);
  const [editingSponsor, setEditingSponsor] = useState<SponsorLogoItem | null>(null);
  const [sponsorSaving, setSponsorSaving] = useState(false);
  const [uploadingSponsorLogo, setUploadingSponsorLogo] = useState(false);
  const [sponsorForm, setSponsorForm] = useState({
    name: "",
    logoUrl: "",
    websiteUrl: "",
    sponsorTier: "resmi" as SponsorTier,
    displayOrder: 0,
    isActive: true,
  });

  const [nowTimestamp, setNowTimestamp] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowTimestamp(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  const notify = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = useCallback(
    async (force = false) => {
      const cacheKey = `admin:ads:bundle:${periodDays}`;
      const cached = !force
        ? getAdminCache<{ insights: AdInsightsDashboardData | null; sponsors: SponsorLogoItem[] }>(
            cacheKey
          )
        : null;
      if (cached) {
        if (cached.insights) setInsights(cached.insights);
        setSponsors(cached.sponsors);
        setLoading(false);
      } else {
        setLoading(true);
      }

      const res = await getAdsStudioBundleAction(periodDays);
      if (res.success) {
        if (res.insights) setInsights(res.insights);
        setSponsors(res.sponsors);
        setAdminCache(cacheKey, { insights: res.insights, sponsors: res.sponsors });
      } else if (res.error) {
        notify("err", res.error);
      }
      setLoading(false);
    },
    [periodDays]
  );

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  const openCreateAdModal = () => {
    setEditingAd(null);
    setAdForm({
      title: "",
      subtitle: "",
      adTier: "premium",
      advertiserName: "",
      ctaLabel: "Pelajari Selengkapnya",
      placement: "home_premium_prime",
      desktopImageUrl: "",
      mobileImageUrl: "",
      altText: "",
      targetUrl: "",
      openInNewTab: true,
      priority: 80,
      targetDevice: "all",
      status: "published",
      startAt: "",
      endAt: "",
    });
    setAdModalOpen(true);
  };

  const openEditAdModal = (ad: AdCampaignItem) => {
    setEditingAd(ad);
    setAdForm({
      title: ad.title,
      subtitle: ad.subtitle,
      adTier: ad.adTier,
      advertiserName: ad.advertiserName,
      ctaLabel: ad.ctaLabel,
      placement: ad.placement,
      desktopImageUrl: ad.desktopImageUrl,
      mobileImageUrl: ad.mobileImageUrl === ad.desktopImageUrl ? "" : ad.mobileImageUrl,
      altText: ad.altText,
      targetUrl: ad.targetUrl || "",
      openInNewTab: ad.openInNewTab,
      priority: ad.priority,
      targetDevice: ad.targetDevice,
      status: ad.status,
      startAt: formatIsoToJakartaInput(ad.startAt),
      endAt: formatIsoToJakartaInput(ad.endAt),
    });
    setAdModalOpen(true);
  };

  const handleTierSelect = (nextTier: AdTier) => {
    const recommendedPlacement = TIER_HINTS[nextTier].defaultPlacement;
    const currentMatchesTier = PLACEMENT_OPTIONS.some(
      (p) => p.value === adForm.placement && p.tier === nextTier
    );
    setAdForm((prev) => ({
      ...prev,
      adTier: nextTier,
      placement: currentMatchesTier ? prev.placement : recommendedPlacement,
      priority: nextTier === "premium" ? 90 : nextTier === "standard" ? 60 : 30,
    }));
  };

  const handleUploadAdImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    slot: "desktop" | "mobile"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (slot === "desktop") setUploadingDesktop(true);
    else setUploadingMobile(true);

    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "ads");
    const res = await uploadAdMediaAdminAction(fd);

    if (slot === "desktop") setUploadingDesktop(false);
    else setUploadingMobile(false);
    e.target.value = "";

    if (res.success && res.url) {
      setAdForm((prev) => ({
        ...prev,
        [slot === "desktop" ? "desktopImageUrl" : "mobileImageUrl"]: res.url!,
      }));
      notify("ok", `Gambar banner ${slot} berhasil diunggah ke Supabase Storage.`);
    } else {
      notify("err", res.error || "Gagal mengunggah gambar banner.");
    }
  };

  const handleSaveAd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdSaving(true);
    const res = await saveAdCampaignAdminAction({
      id: editingAd?.id,
      title: adForm.title,
      subtitle: adForm.subtitle,
      adTier: adForm.adTier,
      advertiserName: adForm.advertiserName,
      ctaLabel: adForm.ctaLabel,
      placement: adForm.placement,
      desktopImageUrl: adForm.desktopImageUrl,
      mobileImageUrl: adForm.mobileImageUrl || undefined,
      altText: adForm.altText || undefined,
      targetUrl: adForm.targetUrl || undefined,
      openInNewTab: adForm.openInNewTab,
      priority: adForm.priority,
      targetDevice: adForm.targetDevice,
      status: adForm.status,
      startAt: adForm.startAt || null,
      endAt: adForm.endAt || null,
    });
    setAdSaving(false);

    if (res.success) {
      setAdModalOpen(false);
      notify("ok", editingAd ? "Kampanye iklan berhasil diperbarui." : "Kampanye iklan baru berhasil dibuat.");
      invalidateAdminCache("admin:ads:");
      await loadAll(true);
    } else {
      notify("err", res.error || "Gagal menyimpan kampanye iklan.");
    }
  };

  const handleToggleAdStatus = async (ad: AdCampaignItem) => {
    const nextStatus: AdStatus = ad.status === "published" ? "draft" : "published";
    const res = await toggleAdStatusAdminAction(ad.id, nextStatus);
    if (res.success) {
      notify(
        "ok",
        nextStatus === "published"
          ? `Kampanye "${ad.title}" kini aktif tayang.`
          : `Kampanye "${ad.title}" dijeda (draf).`
      );
      invalidateAdminCache("admin:ads:");
      await loadAll(true);
    } else {
      notify("err", res.error || "Gagal mengubah status kampanye.");
    }
  };

  const handleDeleteAd = async (ad: AdCampaignItem) => {
    if (!confirm(`Hapus permanen kampanye iklan "${ad.title}"?`)) return;
    const res = await deleteAdCampaignAdminAction(ad.id);
    if (res.success) {
      notify("ok", "Kampanye iklan berhasil dihapus.");
      invalidateAdminCache("admin:ads:");
      await loadAll(true);
    } else {
      notify("err", res.error || "Gagal menghapus kampanye.");
    }
  };

  // Sponsor Handlers
  const openCreateSponsorModal = () => {
    setEditingSponsor(null);
    setSponsorForm({
      name: "",
      logoUrl: "",
      websiteUrl: "",
      sponsorTier: "resmi",
      displayOrder: sponsors.length + 1,
      isActive: true,
    });
    setSponsorModalOpen(true);
  };

  const openEditSponsorModal = (s: SponsorLogoItem) => {
    setEditingSponsor(s);
    setSponsorForm({
      name: s.name,
      logoUrl: s.logoUrl,
      websiteUrl: s.websiteUrl || "",
      sponsorTier: s.sponsorTier,
      displayOrder: s.displayOrder,
      isActive: s.isActive,
    });
    setSponsorModalOpen(true);
  };

  const handleUploadSponsorLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingSponsorLogo(true);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "sponsors");
    const res = await uploadAdMediaAdminAction(fd);
    setUploadingSponsorLogo(false);
    e.target.value = "";

    if (res.success && res.url) {
      setSponsorForm((prev) => ({ ...prev, logoUrl: res.url! }));
      notify("ok", "Logo sponsor berhasil diunggah.");
    } else {
      notify("err", res.error || "Gagal mengunggah logo sponsor.");
    }
  };

  const handleSaveSponsor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSponsorSaving(true);
    const res = await saveSponsorLogoAdminAction({
      id: editingSponsor?.id,
      name: sponsorForm.name,
      logoUrl: sponsorForm.logoUrl,
      websiteUrl: sponsorForm.websiteUrl || undefined,
      sponsorTier: sponsorForm.sponsorTier,
      displayOrder: sponsorForm.displayOrder,
      isActive: sponsorForm.isActive,
    });
    setSponsorSaving(false);

    if (res.success) {
      setSponsorModalOpen(false);
      notify("ok", editingSponsor ? "Logo sponsor diperbarui." : "Logo sponsor baru ditambahkan.");
      invalidateAdminCache("admin:ads:");
      await loadAll(true);
    } else {
      notify("err", res.error || "Gagal menyimpan logo sponsor.");
    }
  };

  const handleToggleSponsorActive = async (s: SponsorLogoItem) => {
    const res = await saveSponsorLogoAdminAction({
      id: s.id,
      name: s.name,
      logoUrl: s.logoUrl,
      websiteUrl: s.websiteUrl || undefined,
      sponsorTier: s.sponsorTier,
      displayOrder: s.displayOrder,
      isActive: !s.isActive,
    });
    if (res.success) {
      notify("ok", `Sponsor "${s.name}" ${!s.isActive ? "diaktifkan" : "dinonaktifkan"}.`);
      invalidateAdminCache("admin:ads:");
      await loadAll(true);
    } else {
      notify("err", res.error || "Gagal mengubah status sponsor.");
    }
  };

  const handleDeleteSponsor = async (s: SponsorLogoItem) => {
    if (!confirm(`Hapus logo sponsor "${s.name}"?`)) return;
    const res = await deleteSponsorLogoAdminAction(s.id);
    if (res.success) {
      notify("ok", "Logo sponsor dihapus.");
      invalidateAdminCache("admin:ads:");
      await loadAll(true);
    } else {
      notify("err", res.error || "Gagal menghapus logo sponsor.");
    }
  };

  // 1-Click Export CSV Report
  const handleExportCsv = () => {
    if (!insights) return;
    const headers = [
      "Periode (Hari)",
      "Pengiklan",
      "Judul Kampanye",
      "Tier",
      "Slot Placement",
      "Status",
      "Tayangan Periode",
      "Klik Periode",
      "CTR Periode (%)",
      "Total Tayangan Lifetime",
      "Total Klik Lifetime",
      "CTR Lifetime (%)",
    ];
    const rows = insights.campaigns.map((c) =>
      [
        insights.days,
        c.advertiserName,
        c.title,
        c.adTier.toUpperCase(),
        c.placement,
        c.status,
        c.periodImpressions,
        c.periodClicks,
        c.periodCtr,
        c.impressionsTotal,
        c.clicksTotal,
        c.lifetimeCtr,
      ]
        .map(escapeCsvCell)
        .join(",")
    );

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `esport-sumbar-ad-insights-${insights.days}d-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify("ok", `Laporan CSV Ad Insights (${insights.days} hari) berhasil diunduh.`);
  };

  const filteredCampaigns = useMemo(() => {
    const list = insights?.campaigns || [];
    if (tierFilter === "all") return list;
    return list.filter((c) => c.adTier === tierFilter);
  }, [insights, tierFilter]);

  const activeSponsorPreview = useMemo(
    () => sponsors.filter((s) => s.isActive).sort((a, b) => a.displayOrder - b.displayOrder),
    [sponsors]
  );

  const maxDailyImpressions = useMemo(() => {
    const vals = (insights?.dailyTrend || []).map((d) => d.impressions);
    return Math.max(1, ...vals);
  }, [insights]);

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col lg:flex-row">
      <AdminNavbar />

      <main className="flex-1 min-w-0 px-5 py-6 sm:px-8 sm:py-8 flex flex-col gap-6 max-w-[1440px] w-full mx-auto">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.09] pb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-[#D8A93A]/20 border border-[#D8A93A]/40 text-[#FDE68A] text-[10px] font-mono font-bold uppercase tracking-wider">
                MONETISASI 3 TIER &amp; ROLLUP HARIAN
              </span>
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold uppercase text-white flex items-center gap-2.5 tracking-tight">
              <Megaphone className="w-7 h-7 text-[#FF4D79]" />
              <span>Manajemen Iklan, Sponsor &amp; Insights</span>
            </h1>
            <p className="text-xs text-[#9BA3C2] mt-1 max-w-2xl">
              Kelola inventori iklan Premium, Standard, dan Basic, kurasi logo sponsor beranda, serta pantau performa CTR secara efisien tanpa bloat database.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => loadAll(true)}
              disabled={loading}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#14161D] hover:bg-[#1C1F29] border border-white/[0.09] text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#D8A93A]" : ""}`} />
              <span>Segarkan</span>
            </button>
            {activeTab === "insights" && (
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={!insights || loading}
                className="min-h-[40px] px-4 rounded-xl bg-[#2BB673] hover:bg-[#239C62] text-[#0B0C10] text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            )}
            {activeTab === "campaigns" && (
              <button
                type="button"
                onClick={openCreateAdModal}
                className="min-h-[40px] px-4 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Buat Banner Iklan</span>
              </button>
            )}
            {activeTab === "sponsors" && (
              <button
                type="button"
                onClick={openCreateSponsorModal}
                className="min-h-[40px] px-4 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Logo Sponsor</span>
              </button>
            )}
          </div>
        </div>

        {/* TOAST */}
        {toast && (
          <div
            role="status"
            className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
              toast.type === "ok"
                ? "bg-[#2BB673]/10 border-[#2BB673]/40 text-[#2BB673]"
                : "bg-[#F04438]/10 border-[#F04438]/40 text-[#F87171]"
            }`}
          >
            {toast.type === "ok" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        )}

        {/* 3 PRIMARY TABS (Editorial Underline Tabs) */}
        <div className="flex flex-wrap items-center gap-6 border-b border-white/[0.09]">
          <button
            type="button"
            onClick={() => setActiveTab("insights")}
            className={`relative pb-3 text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === "insights"
                ? "text-[#F7F6F2]"
                : "text-[#8B8F9C] hover:text-[#F7F6F2]"
            }`}
          >
            <BarChart3 className={`w-4 h-4 ${activeTab === "insights" ? "text-[#D91147]" : ""}`} />
            <span>Insights &amp; Analitik Iklan</span>
            {activeTab === "insights" && (
              <span className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-[#D91147]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("campaigns")}
            className={`relative pb-3 text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === "campaigns"
                ? "text-[#F7F6F2]"
                : "text-[#8B8F9C] hover:text-[#F7F6F2]"
            }`}
          >
            <Layers className={`w-4 h-4 ${activeTab === "campaigns" ? "text-[#D91147]" : ""}`} />
            <span>Kelola Banner Iklan (3 Tier)</span>
            <span className="px-1.5 py-0.5 rounded bg-white/[0.06] font-mono text-[11px] text-[#A8ABB6]">
              {insights?.summary.totalCampaigns ?? 0}
            </span>
            {activeTab === "campaigns" && (
              <span className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-[#D91147]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("sponsors")}
            className={`relative pb-3 text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === "sponsors"
                ? "text-[#F7F6F2]"
                : "text-[#8B8F9C] hover:text-[#F7F6F2]"
            }`}
          >
            <Award className={`w-4 h-4 ${activeTab === "sponsors" ? "text-[#D8A93A]" : ""}`} />
            <span>Kurasi Logo Sponsor</span>
            <span className="px-1.5 py-0.5 rounded bg-[#D8A93A]/15 font-mono text-[11px] text-[#D8A93A]">
              {activeSponsorPreview.length} Aktif
            </span>
            {activeTab === "sponsors" && (
              <span className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-[#D8A93A]" />
            )}
          </button>
        </div>

        {/* LOADING */}
        {loading && !insights ? (
          <div className="p-16 flex items-center justify-center gap-2 text-xs text-[#9BA3C2]">
            <Loader2 className="w-5 h-5 animate-spin text-[#D8A93A]" />
            <span>Memuat data iklan dan analitik harian...</span>
          </div>
        ) : (
          <>
            {/* ============================================================ */}
            {/* TAB 1: INSIGHTS & ANALITIK IKLAN                             */}
            {/* ============================================================ */}
            {activeTab === "insights" && insights && (
              <div className="flex flex-col gap-6">
                {/* Period Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#9BA3C2]">
                    Data diagregasi dari tabel <code className="text-[#A8ABB6]">ad_daily_stats</code> (Zona Waktu WIB).
                  </div>
                  <div className="inline-flex items-center gap-1 bg-[#14161D] border border-white/[0.09] p-1 rounded-xl">
                    {([7, 14, 30] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setPeriodDays(d)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono cursor-pointer transition-colors ${
                          periodDays === d
                            ? "bg-[#D8A93A] text-[#0B0C10]"
                            : "text-[#A8ABB6] hover:text-white"
                        }`}
                      >
                        {d} Hari
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4 KPI CARDS */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <div className="rounded-2xl bg-[#14161D] border border-white/[0.09] p-5 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs text-[#9BA3C2]">
                      <span>Total Tayangan ({periodDays} Hari)</span>
                      <Eye className="w-4 h-4 text-[#D8A93A]" />
                    </div>
                    <div className="text-3xl font-extrabold font-mono text-white tabular-nums">
                      {insights.summary.totalImpressions.toLocaleString("id-ID")}
                    </div>
                    <span className="text-[11px] text-[#8B8F9C]">
                      Terverifikasi viewable (&gt;= 50% selama 1 detik)
                    </span>
                  </div>

                  <div className="rounded-2xl bg-[#14161D] border border-white/[0.09] p-5 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs text-[#9BA3C2]">
                      <span>Total Klik ({periodDays} Hari)</span>
                      <MousePointerClick className="w-4 h-4 text-[#FF4D79]" />
                    </div>
                    <div className="text-3xl font-extrabold font-mono text-white tabular-nums">
                      {insights.summary.totalClicks.toLocaleString("id-ID")}
                    </div>
                    <span className="text-[11px] text-[#8B8F9C]">
                      Klik tervalidasi dengan proteksi rate-limit
                    </span>
                  </div>

                  <div className="rounded-2xl bg-[#14161D] border border-white/[0.09] p-5 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs text-[#9BA3C2]">
                      <span>Rata-Rata CTR</span>
                      <Percent className="w-4 h-4 text-[#2BB673]" />
                    </div>
                    <div className="text-3xl font-extrabold font-mono text-[#2BB673] tabular-nums">
                      {insights.summary.avgCtr.toFixed(2)}%
                    </div>
                    <span className="text-[11px] text-[#8B8F9C]">
                      Rasio klik terhadap tayangan periode terpilih
                    </span>
                  </div>

                  <div className="rounded-2xl bg-[#14161D] border border-white/[0.09] p-5 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs text-[#9BA3C2]">
                      <span>Kampanye Aktif per Tier</span>
                      <Layers className="w-4 h-4 text-sky-400" />
                    </div>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="px-2.5 py-1 rounded-lg bg-[#D8A93A]/20 border border-[#D8A93A]/40 text-[#FDE68A] font-mono text-xs font-bold">
                        P: {insights.summary.activePremium}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-[#D91147]/20 border border-[#D91147]/40 text-[#FF85A5] font-mono text-xs font-bold">
                        S: {insights.summary.activeStandard}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-sky-500/20 border border-sky-500/40 text-sky-300 font-mono text-xs font-bold">
                        B: {insights.summary.activeBasic}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#8B8F9C]">
                      Total inventori tersimpan: {insights.summary.totalCampaigns} kampanye
                    </span>
                  </div>
                </div>

                {/* DAILY TREND BAR CHART */}
                <div className="rounded-2xl bg-[#14161D] border border-white/[0.09] p-5 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                        Tren Harian Tayangan &amp; Klik ({periodDays} Hari Terakhir)
                      </h2>
                      <p className="text-xs text-[#8B8F9C]">
                        Arahkan kursor pada batang untuk detail tayangan, klik, dan CTR harian.
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-[11px] font-mono">
                      <span className="flex items-center gap-1.5 text-[#A8ABB6]">
                        <span className="w-2.5 h-2.5 rounded-sm bg-[#D8A93A]" /> Tayangan
                      </span>
                      <span className="flex items-center gap-1.5 text-[#A8ABB6]">
                        <span className="w-2.5 h-2.5 rounded-sm bg-[#FF4D79]" /> Klik
                      </span>
                    </div>
                  </div>

                  <div className="w-full overflow-x-auto pb-2">
                    <div className="min-w-[540px] h-48 flex items-end gap-1.5 pt-4 border-b border-white/[0.09]">
                      {insights.dailyTrend.map((day) => {
                        const impPct = Math.max(
                          day.impressions > 0 ? 6 : 2,
                          Math.round((day.impressions / maxDailyImpressions) * 100)
                        );
                        const clkPct = Math.max(
                          day.clicks > 0 ? 6 : 0,
                          Math.round((day.clicks / maxDailyImpressions) * 100)
                        );
                        return (
                          <div
                            key={day.date}
                            title={`${day.date} | Tayangan: ${day.impressions.toLocaleString("id-ID")} | Klik: ${day.clicks.toLocaleString("id-ID")} | CTR: ${day.ctr}%`}
                            className="flex-1 flex flex-col items-center justify-end gap-1 h-full group"
                          >
                            <div className="w-full flex items-end justify-center gap-0.5 flex-1">
                              <div
                                style={{ height: `${impPct}%` }}
                                className="w-full max-w-[14px] rounded-t bg-[#D8A93A]/80 group-hover:bg-[#FDE68A] transition-colors"
                              />
                              {day.clicks > 0 && (
                                <div
                                  style={{ height: `${clkPct}%` }}
                                  className="w-full max-w-[10px] rounded-t bg-[#FF4D79] group-hover:bg-[#FF85A5] transition-colors"
                                />
                              )}
                            </div>
                            <span className="text-[10px] font-mono text-[#8B8F9C] select-none">
                              {periodDays <= 14 || Number(day.label.slice(0, 2)) % 3 === 1
                                ? day.label
                                : ""}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* TIER COMPARISON + DEVICE SPLIT */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Tier Comparison Table */}
                  <div className="lg:col-span-7 rounded-2xl bg-[#14161D] border border-white/[0.09] overflow-hidden">
                    <div className="px-5 py-4 border-b border-white/[0.09]">
                      <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                        Perbandingan Performa Tier (Premium vs Standard vs Basic)
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#1C1F29] text-[#A8ABB6] font-mono uppercase">
                          <tr>
                            <th className="py-3 px-4">Tier</th>
                            <th className="py-3 px-4 text-right">Aktif / Total</th>
                            <th className="py-3 px-4 text-right">Tayangan</th>
                            <th className="py-3 px-4 text-right">Klik</th>
                            <th className="py-3 px-4 text-right">CTR</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.07] font-mono tabular-nums">
                          {insights.tierBreakdown.map((row) => (
                            <tr key={row.tier} className="hover:bg-[#1C1F29]/40">
                              <td className="py-3.5 px-4">
                                <span
                                  className={`px-2.5 py-0.5 rounded font-bold uppercase text-[11px] ${tierPillClass(
                                    row.tier
                                  )}`}
                                >
                                  {row.label}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right text-[#A8ABB6]">
                                {row.activeCampaigns} / {row.campaigns}
                              </td>
                              <td className="py-3.5 px-4 text-right text-white font-bold">
                                {row.impressions.toLocaleString("id-ID")}
                              </td>
                              <td className="py-3.5 px-4 text-right text-[#FF85A5] font-bold">
                                {row.clicks.toLocaleString("id-ID")}
                              </td>
                              <td className="py-3.5 px-4 text-right text-[#2BB673] font-bold">
                                {row.ctr.toFixed(2)}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Device Split */}
                  <div className="lg:col-span-5 rounded-2xl bg-[#14161D] border border-white/[0.09] p-5 flex flex-col justify-between gap-4">
                    <div>
                      <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                        Distribusi Perangkat (Desktop vs Mobile)
                      </h2>
                      <p className="text-xs text-[#8B8F9C] mt-1">
                        Porsi tayangan dan efisiensi klik antar ukuran layar.
                      </p>
                    </div>

                    {/* Visual Split Bar */}
                    <div className="w-full h-4 rounded-full bg-[#1C1F29] overflow-hidden flex border border-white/[0.09]">
                      <div
                        style={{
                          width: `${insights.deviceBreakdown[0]?.sharePct || 50}%`,
                        }}
                        className="h-full bg-[#D8A93A] transition-all"
                        title={`Desktop: ${insights.deviceBreakdown[0]?.sharePct || 0}%`}
                      />
                      <div
                        style={{
                          width: `${insights.deviceBreakdown[1]?.sharePct || 50}%`,
                        }}
                        className="h-full bg-[#D91147] transition-all"
                        title={`Mobile: ${insights.deviceBreakdown[1]?.sharePct || 0}%`}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {insights.deviceBreakdown.map((dev) => (
                        <div
                          key={dev.device}
                          className="p-3.5 rounded-xl bg-[#1C1F29]/70 border border-white/[0.09] flex flex-col gap-1.5"
                        >
                          <div className="flex items-center justify-between text-xs font-bold text-white">
                            <span className="flex items-center gap-1.5">
                              {dev.device === "desktop" ? (
                                <Monitor className="w-3.5 h-3.5 text-[#D8A93A]" />
                              ) : (
                                <Smartphone className="w-3.5 h-3.5 text-[#FF4D79]" />
                              )}
                              {dev.label}
                            </span>
                            <span className="font-mono text-[#D8A93A]">{dev.sharePct}%</span>
                          </div>
                          <div className="text-[11px] font-mono text-[#A8ABB6] tabular-nums">
                            {dev.impressions.toLocaleString("id-ID")} tayang ·{" "}
                            {dev.clicks.toLocaleString("id-ID")} klik
                          </div>
                          <div className="text-[11px] font-mono text-[#2BB673] font-bold">
                            CTR {dev.ctr.toFixed(2)}%
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* PLACEMENT BREAKDOWN TABLE */}
                <div className="rounded-2xl bg-[#14161D] border border-white/[0.09] overflow-hidden">
                  <div className="px-5 py-4 border-b border-white/[0.09]">
                    <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                      Performa per Slot Penempatan (Placement)
                    </h2>
                  </div>
                  {insights.placementBreakdown.length === 0 ? (
                    <div className="p-8 text-center text-xs text-[#8B8F9C]">
                      Belum ada data impresi pada periode {periodDays} hari ini. Data akan muncul otomatis saat iklan tampil di situs publik.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs min-w-[600px]">
                        <thead className="bg-[#1C1F29] text-[#A8ABB6] font-mono uppercase">
                          <tr>
                            <th className="py-3 px-4">Slot Placement</th>
                            <th className="py-3 px-4">Tier</th>
                            <th className="py-3 px-4 text-right">Tayangan</th>
                            <th className="py-3 px-4 text-right">Klik</th>
                            <th className="py-3 px-4 text-right">CTR</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.07]">
                          {insights.placementBreakdown.map((pl) => (
                            <tr key={pl.placementSlot} className="hover:bg-[#1C1F29]/40">
                              <td className="py-3 px-4">
                                <span className="font-semibold text-white block">{pl.label}</span>
                                <span className="font-mono text-[11px] text-[#8B8F9C]">
                                  {pl.placementSlot}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${tierPillClass(
                                    pl.tier
                                  )}`}
                                >
                                  {pl.tier}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums text-white">
                                {pl.impressions.toLocaleString("id-ID")}
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums text-[#FF85A5]">
                                {pl.clicks.toLocaleString("id-ID")}
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums text-[#2BB673] font-bold">
                                {pl.ctr.toFixed(2)}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* CAMPAIGN ROI TABLE */}
                <div className="rounded-2xl bg-[#14161D] border border-white/[0.09] overflow-hidden">
                  <div className="px-5 py-4 border-b border-white/[0.09] flex items-center justify-between">
                    <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                      Laporan Performa per Kampanye Iklan
                    </h2>
                    <span className="text-xs font-mono text-[#8B8F9C]">
                      {insights.campaigns.length} Kampanye
                    </span>
                  </div>
                  {insights.campaigns.length === 0 ? (
                    <div className="p-10 text-center text-xs text-[#8B8F9C]">
                      Belum ada kampanye iklan tersimpan. Buka tab &quot;Kelola Banner Iklan&quot; untuk membuat kampanye pertama.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs min-w-[780px]">
                        <thead className="bg-[#1C1F29] text-[#A8ABB6] font-mono uppercase">
                          <tr>
                            <th className="py-3 px-4">Pengiklan &amp; Kampanye</th>
                            <th className="py-3 px-4">Tier / Slot</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4 text-right">Tayangan ({periodDays}h)</th>
                            <th className="py-3 px-4 text-right">Klik ({periodDays}h)</th>
                            <th className="py-3 px-4 text-right">CTR ({periodDays}h)</th>
                            <th className="py-3 px-4 text-right">Total Lifetime</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.07]">
                          {insights.campaigns.map((c) => (
                            <tr key={c.id} className="hover:bg-[#1C1F29]/40">
                              <td className="py-3.5 px-4">
                                <span className="font-bold text-white block">{c.advertiserName}</span>
                                <span className="text-[#9BA3C2]">{c.title}</span>
                              </td>
                              <td className="py-3.5 px-4">
                                <span
                                  className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${tierPillClass(
                                    c.adTier
                                  )}`}
                                >
                                  {c.adTier}
                                </span>
                                <span className="block font-mono text-[10px] text-[#8B8F9C] mt-1">
                                  {c.placement}
                                </span>
                              </td>
                              <td className="py-3.5 px-4">
                                <span
                                  className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${
                                    c.status === "published"
                                      ? "bg-[#2BB673]/20 text-[#2BB673]"
                                      : c.status === "scheduled"
                                      ? "bg-[#D8A93A]/20 text-[#D8A93A]"
                                      : "bg-white/10 text-[#9BA3C2]"
                                  }`}
                                >
                                  {c.status}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono tabular-nums text-white">
                                {c.periodImpressions.toLocaleString("id-ID")}
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#FF85A5]">
                                {c.periodClicks.toLocaleString("id-ID")}
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#2BB673] font-bold">
                                {c.periodCtr.toFixed(2)}%
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#9BA3C2]">
                                {c.impressionsTotal.toLocaleString("id-ID")} /{" "}
                                {c.clicksTotal.toLocaleString("id-ID")}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB 2: KELOLA BANNER IKLAN (3 TIER)                          */}
            {/* ============================================================ */}
            {activeTab === "campaigns" && (
              <div className="flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 bg-[#14161D] p-1 rounded-xl border border-white/[0.09]">
                    {(
                      [
                        { id: "all", label: "Semua Tier" },
                        { id: "premium", label: "Premium" },
                        { id: "standard", label: "Standard" },
                        { id: "basic", label: "Basic" },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setTierFilter(f.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                          tierFilter === f.id
                            ? "bg-[#D8A93A] text-[#0B0C10]"
                            : "text-[#A8ABB6] hover:text-white"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs font-mono text-[#8B8F9C]">
                    Menampilkan {filteredCampaigns.length} kampanye
                  </span>
                </div>

                {filteredCampaigns.length === 0 ? (
                  <div className="rounded-2xl bg-[#14161D] border border-white/[0.09] p-12 text-center flex flex-col items-center gap-3">
                    <Megaphone className="w-10 h-10 text-[#8B8F9C]" />
                    <p className="text-sm font-bold text-white">Belum Ada Kampanye Iklan</p>
                    <p className="text-xs text-[#9BA3C2] max-w-md">
                      Tambahkan banner Premium, Standard, atau Basic dengan unggahan langsung ke Supabase Storage.
                    </p>
                    <button
                      type="button"
                      onClick={openCreateAdModal}
                      className="mt-1 px-4 py-2 rounded-xl bg-[#D91147] text-white text-xs font-bold cursor-pointer"
                    >
                      Buat Banner Iklan Pertama
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {filteredCampaigns.map((ad) => (
                      <div
                        key={ad.id}
                        className="rounded-2xl bg-[#14161D] border border-white/[0.09] p-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4"
                      >
                        <div className="flex flex-col sm:flex-row items-start gap-4 min-w-0">
                          <div className="w-full sm:w-44 h-24 rounded-xl overflow-hidden bg-black/50 border border-white/10 shrink-0 relative">
                            {ad.desktopImageUrl ? (
                              <img
                                src={ad.desktopImageUrl}
                                alt={ad.altText}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[#8B8F9C]">
                                <ImageIcon className="w-5 h-5" />
                              </div>
                            )}
                            <span
                              className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded font-mono text-[9px] font-bold uppercase ${tierPillClass(
                                ad.adTier
                              )}`}
                            >
                              {ad.adTier}
                            </span>
                          </div>

                          <div className="flex flex-col gap-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-mono font-bold text-[#D8A93A]">
                                {ad.advertiserName}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                                  ad.status === "published" &&
                                  ad.startAt &&
                                  Date.parse(ad.startAt) > nowTimestamp
                                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/35"
                                    : ad.status === "published" &&
                                      ad.endAt &&
                                      Date.parse(ad.endAt) < nowTimestamp
                                    ? "bg-white/10 text-[#9BA3C2]"
                                    : ad.status === "published"
                                    ? "bg-[#2BB673]/20 text-[#2BB673]"
                                    : ad.status === "scheduled"
                                    ? "bg-[#D8A93A]/20 text-[#D8A93A]"
                                    : "bg-white/10 text-[#9BA3C2]"
                                }`}
                              >
                                {ad.status === "published" &&
                                ad.startAt &&
                                Date.parse(ad.startAt) > nowTimestamp
                                  ? `TERJADWAL (${formatIsoToJakartaDisplay(ad.startAt)})`
                                  : ad.status === "published" &&
                                    ad.endAt &&
                                    Date.parse(ad.endAt) < nowTimestamp
                                  ? "BERAKHIR"
                                  : ad.status}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-[#1C1F29] text-[10px] font-mono text-[#A8ABB6]">
                                {ad.placement}
                              </span>
                              <span className="text-[10px] font-mono text-[#8B8F9C]">
                                Prioritas {ad.priority}
                              </span>
                            </div>

                            <h3 className="text-sm font-bold text-white">{ad.title}</h3>
                            {ad.subtitle && (
                              <p className="text-xs text-[#9BA3C2] line-clamp-1">{ad.subtitle}</p>
                            )}
                            {ad.targetUrl && (
                              <a
                                href={ad.targetUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] text-[#FF4D79] hover:underline inline-flex items-center gap-1 truncate max-w-md"
                              >
                                <span className="truncate">{ad.targetUrl}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-4 self-end lg:self-center shrink-0">
                          <div className="text-right font-mono text-xs tabular-nums">
                            <div className="text-white font-bold">
                              {ad.impressionsTotal.toLocaleString("id-ID")} tayang
                            </div>
                            <div className="text-[#9BA3C2] text-[11px]">
                              {ad.clicksTotal.toLocaleString("id-ID")} klik ({ad.lifetimeCtr}%)
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleAdStatus(ad)}
                              title={ad.status === "published" ? "Jeda Kampanye" : "Tayangkan Sekarang"}
                              className={`p-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                                ad.status === "published"
                                  ? "bg-amber-500/15 border-amber-500/35 text-amber-300 hover:bg-amber-500/25"
                                  : "bg-[#2BB673]/15 border-[#2BB673]/35 text-[#2BB673] hover:bg-[#2BB673]/25"
                              }`}
                            >
                              {ad.status === "published" ? (
                                <Pause className="w-3.5 h-3.5" />
                              ) : (
                                <Play className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditAdModal(ad)}
                              title="Edit Kampanye"
                              className="p-2 rounded-xl bg-[#1C1F29] hover:bg-[#252936] border border-white/[0.09] text-white cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAd(ad)}
                              title="Hapus Kampanye"
                              className="p-2 rounded-xl bg-[#F04438]/15 hover:bg-[#F04438]/25 border border-[#F04438]/35 text-[#F87171] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB 3: KURASI LOGO SPONSOR                                   */}
            {/* ============================================================ */}
            {activeTab === "sponsors" && (
              <div className="flex flex-col gap-6">
                {/* LIVE HOMEPAGE SPONSOR BAR PREVIEW */}
                <div className="rounded-2xl bg-[#0B0C10] border border-white/[0.09] p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#D8A93A] font-bold">
                      Pratinjau Langsung Homepage Sponsor Bar
                    </span>
                    <span className="text-[11px] font-mono text-[#8B8F9C]">
                      {activeSponsorPreview.length} Logo Aktif
                    </span>
                  </div>

                  {activeSponsorPreview.length === 0 ? (
                    <div className="py-4 px-4 rounded-xl bg-[#11131A] border border-white/10 text-center text-xs text-[#A8ABB6]">
                      Ruang Partner &amp; Sponsor Resmi ESPORT SUMBAR: Hubungi Tim Kemitraan (/contact)
                    </div>
                  ) : (
                    <div className="py-4 px-4 rounded-xl bg-[#11131A] border border-white/10 flex flex-wrap items-center justify-center gap-6">
                      {activeSponsorPreview.map((sp) => (
                        <div
                          key={sp.id}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-white/[0.03] border border-white/[0.06]"
                        >
                          <img
                            src={sp.logoUrl}
                            alt={sp.name}
                            className="h-8 max-w-[120px] object-contain"
                          />
                          <span className="text-[11px] font-semibold text-white/80">{sp.name}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* SPONSOR LIST */}
                {sponsors.length === 0 ? (
                  <div className="rounded-2xl bg-[#14161D] border border-white/[0.09] p-12 text-center flex flex-col items-center gap-3">
                    <Award className="w-10 h-10 text-[#D8A93A]" />
                    <p className="text-sm font-bold text-white">Belum Ada Logo Sponsor Terkurasi</p>
                    <p className="text-xs text-[#9BA3C2] max-w-md">
                      Unggah logo partner PNG/WebP resmi (ISP, gaming gear, bank daerah, atau komunitas) untuk tampil di strip sponsor beranda.
                    </p>
                    <button
                      type="button"
                      onClick={openCreateSponsorModal}
                      className="mt-1 px-4 py-2 rounded-xl bg-[#D91147] text-white text-xs font-bold cursor-pointer"
                    >
                      Tambah Logo Sponsor Pertama
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {sponsors.map((s) => (
                      <div
                        key={s.id}
                        className="rounded-2xl bg-[#14161D] border border-white/[0.09] p-4 flex flex-col justify-between gap-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="h-14 w-28 rounded-xl bg-[#1C1F29] border border-white/10 p-2 flex items-center justify-center shrink-0">
                            <img
                              src={s.logoUrl}
                              alt={s.name}
                              className="max-h-full max-w-full object-contain"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap mb-1">
                              <span className="px-2 py-0.5 rounded bg-[#D8A93A]/20 text-[#FDE68A] font-mono text-[10px] font-bold">
                                {SPONSOR_TIER_LABELS[s.sponsorTier]}
                              </span>
                              <span className="text-[10px] font-mono text-[#8B8F9C]">
                                Urutan #{s.displayOrder}
                              </span>
                            </div>
                            <h3 className="text-sm font-bold text-white truncate">{s.name}</h3>
                            {s.websiteUrl && (
                              <a
                                href={s.websiteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] text-[#FF4D79] hover:underline truncate block mt-0.5"
                              >
                                {s.websiteUrl}
                              </a>
                            )}
                          </div>
                        </div>

                        <div className="pt-3 border-t border-white/[0.09] flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleSponsorActive(s)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                                s.isActive
                                  ? "bg-[#2BB673]/20 text-[#2BB673] border border-[#2BB673]/35"
                                  : "bg-white/10 text-[#9BA3C2] border border-white/15"
                              }`}
                            >
                              {s.isActive ? "Aktif" : "Nonaktif"}
                            </button>
                            <span className="font-mono text-[11px] text-[#9BA3C2]">
                              {s.clicksTotal.toLocaleString("id-ID")} klik
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditSponsorModal(s)}
                              title="Edit Sponsor"
                              className="p-1.5 rounded-lg bg-[#1C1F29] hover:bg-[#252936] text-white cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSponsor(s)}
                              title="Hapus Sponsor"
                              className="p-1.5 rounded-lg bg-[#F04438]/15 hover:bg-[#F04438]/25 text-[#F87171] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* ============================================================== */}
      {/* MODAL: CREATE / EDIT AD CAMPAIGN (3 TIER)                      */}
      {/* ============================================================== */}
      {adModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#14161D] border border-white/[0.09] p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-white/[0.09] pb-3">
              <h2 className="font-heading text-lg font-bold uppercase text-white">
                {editingAd ? "Edit Kampanye Iklan" : "Buat Kampanye Iklan Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setAdModalOpen(false)}
                aria-label="Tutup dialog iklan"
                className="p-1.5 rounded-lg text-[#9BA3C2] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAd} className="flex flex-col gap-4 text-xs">
              {/* Tier Selector */}
              <div className="flex flex-col gap-2">
                <label className="font-semibold text-[#A8ABB6]">Pilih Tier Iklan</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(["premium", "standard", "basic"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => handleTierSelect(t)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        adForm.adTier === t
                          ? "bg-[#1C1F29] border-[#D8A93A] text-white"
                          : "bg-[#0B0C10]/60 border-white/[0.09] text-[#9BA3C2] hover:text-white"
                      }`}
                    >
                      <div className="font-mono font-bold uppercase text-xs text-[#FDE68A]">
                        {t} ({TIER_HINTS[t].badge})
                      </div>
                      <p className="text-[11px] mt-1 leading-snug">{TIER_HINTS[t].desc}</p>
                    </button>
                  ))}
                </div>
                <p className="text-[11px] font-mono text-[#D8A93A]">
                  Rekomendasi dimensi {adForm.adTier.toUpperCase()}: {TIER_HINTS[adForm.adTier].aspectHint}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Nama Pengiklan / Brand *</label>
                  <input
                    type="text"
                    required
                    value={adForm.advertiserName}
                    onChange={(e) => setAdForm({ ...adForm, advertiserName: e.target.value })}
                    placeholder="Contoh: Bank Nagari / Biznet Sumbar"
                    className="min-h-[40px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-white"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Judul Kampanye *</label>
                  <input
                    type="text"
                    required
                    value={adForm.title}
                    onChange={(e) => setAdForm({ ...adForm, title: e.target.value })}
                    placeholder="Contoh: Internet Gaming Ultra Cepat Padang"
                    className="min-h-[40px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Slot Penempatan (Placement) *</label>
                  <select
                    value={adForm.placement}
                    onChange={(e) => setAdForm({ ...adForm, placement: e.target.value })}
                    className="min-h-[40px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-white"
                  >
                    <optgroup label="Tier Premium">
                      {PLACEMENT_OPTIONS.filter((p) => p.tier === "premium").map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Tier Standard">
                      {PLACEMENT_OPTIONS.filter((p) => p.tier === "standard").map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Tier Basic">
                      {PLACEMENT_OPTIONS.filter((p) => p.tier === "basic").map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Label Tombol CTA</label>
                  <input
                    type="text"
                    value={adForm.ctaLabel}
                    onChange={(e) => setAdForm({ ...adForm, ctaLabel: e.target.value })}
                    placeholder="Contoh: Klaim Promo / Daftar Sekarang"
                    className="min-h-[40px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-white"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-semibold text-[#A8ABB6]">Subjudul / Pesan Singkat (Opsional)</label>
                <input
                  type="text"
                  value={adForm.subtitle}
                  onChange={(e) => setAdForm({ ...adForm, subtitle: e.target.value })}
                  placeholder="Deskripsi singkat penawaran sponsor..."
                  className="min-h-[40px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-white"
                />
              </div>

              {/* Direct Desktop Image Upload */}
              <div className="p-3.5 rounded-xl bg-[#1C1F29]/60 border border-white/[0.09] flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-[#A8ABB6]">
                    Gambar Banner Desktop * (JPEG/PNG/WebP Maks. 4 MB)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="url"
                      required
                      value={adForm.desktopImageUrl}
                      onChange={(e) => setAdForm({ ...adForm, desktopImageUrl: e.target.value })}
                      placeholder="https://... atau unggah langsung"
                      className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#14161D] border border-white/[0.09] text-white"
                    />
                    <label className="px-4 min-h-[40px] rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingDesktop ? "Mengunggah..." : "Unggah Desktop"}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handleUploadAdImage(e, "desktop")}
                        disabled={uploadingDesktop}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {adForm.desktopImageUrl && (
                    <img
                      src={adForm.desktopImageUrl}
                      alt="Pratinjau desktop"
                      className="w-full h-28 object-cover rounded-lg border border-white/10 mt-1"
                    />
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-[#A8ABB6]">
                    Gambar Banner Mobile (Opsional, otomatis pakai desktop bila kosong)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="url"
                      value={adForm.mobileImageUrl}
                      onChange={(e) => setAdForm({ ...adForm, mobileImageUrl: e.target.value })}
                      placeholder="https://... atau unggah khusus mobile"
                      className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#14161D] border border-white/[0.09] text-white"
                    />
                    <label className="px-4 min-h-[40px] rounded-xl bg-[#14161D] hover:bg-[#252936] border border-white/[0.09] text-white font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingMobile ? "Mengunggah..." : "Unggah Mobile"}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handleUploadAdImage(e, "mobile")}
                        disabled={uploadingMobile}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Target URL (HTTPS atau /rute)</label>
                  <input
                    type="text"
                    value={adForm.targetUrl}
                    onChange={(e) => setAdForm({ ...adForm, targetUrl: e.target.value })}
                    placeholder="https://brand.id/promo atau /tournaments"
                    className="min-h-[40px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-white"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Teks Alternatif (Aksesibilitas)</label>
                  <input
                    type="text"
                    value={adForm.altText}
                    onChange={(e) => setAdForm({ ...adForm, altText: e.target.value })}
                    placeholder="Otomatis dari judul bila dikosongkan"
                    className="min-h-[40px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Status</label>
                  <select
                    value={adForm.status}
                    onChange={(e) => setAdForm({ ...adForm, status: e.target.value as AdStatus })}
                    className="min-h-[40px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-white"
                  >
                    <option value="published">Tayang</option>
                    <option value="scheduled">Terjadwal</option>
                    <option value="draft">Draf / Jeda</option>
                    <option value="archived">Arsip</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Prioritas (0-100)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={adForm.priority}
                    onChange={(e) =>
                      setAdForm({ ...adForm, priority: Number.parseInt(e.target.value, 10) || 0 })
                    }
                    className="min-h-[40px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-white"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">
                    Mulai Tayang (WIB)
                  </label>
                  <input
                    type="datetime-local"
                    value={adForm.startAt}
                    onChange={(e) => setAdForm({ ...adForm, startAt: e.target.value })}
                    className="min-h-[40px] px-2.5 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-white"
                  />
                  <span className="text-[10px] text-[#8B8F9C]">
                    Kosongkan untuk langsung tayang sekarang
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">
                    Selesai Tayang (WIB)
                  </label>
                  <input
                    type="datetime-local"
                    value={adForm.endAt}
                    onChange={(e) => setAdForm({ ...adForm, endAt: e.target.value })}
                    className="min-h-[40px] px-2.5 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-white"
                  />
                  <span className="text-[10px] text-[#8B8F9C]">
                    Opsional (tanpa batas bila kosong)
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-white/[0.09]">
                <button
                  type="button"
                  onClick={() => setAdModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/10 text-white/80 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={adSaving || uploadingDesktop || uploadingMobile}
                  className="px-5 py-2 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {adSaving ? "Menyimpan..." : "Simpan Kampanye Iklan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: CREATE / EDIT SPONSOR LOGO                              */}
      {/* ============================================================== */}
      {sponsorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-[#14161D] border border-white/[0.09] p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-white/[0.09] pb-3">
              <h2 className="font-heading text-lg font-bold uppercase text-white">
                {editingSponsor ? "Edit Logo Sponsor" : "Tambah Logo Sponsor"}
              </h2>
              <button
                type="button"
                onClick={() => setSponsorModalOpen(false)}
                aria-label="Tutup dialog sponsor"
                className="p-1.5 rounded-lg text-[#9BA3C2] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSponsor} className="flex flex-col gap-3.5 text-xs">
              <div className="flex flex-col gap-1">
                <label className="font-semibold text-[#A8ABB6]">Nama Brand Sponsor *</label>
                <input
                  type="text"
                  required
                  value={sponsorForm.name}
                  onChange={(e) => setSponsorForm({ ...sponsorForm, name: e.target.value })}
                  placeholder="Contoh: Bank Nagari"
                  className="min-h-[40px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-white"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-semibold text-[#A8ABB6]">
                  Logo Sponsor (PNG/WebP Transparan Disarankan) *
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    required
                    value={sponsorForm.logoUrl}
                    onChange={(e) => setSponsorForm({ ...sponsorForm, logoUrl: e.target.value })}
                    placeholder="https://... atau unggah langsung"
                    className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-white"
                  />
                  <label className="px-3.5 min-h-[40px] rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingSponsorLogo ? "Unggah..." : "Unggah Logo"}</span>
                    <input
                      type="file"
                      accept="image/png,image/webp,image/jpeg"
                      onChange={handleUploadSponsorLogo}
                      disabled={uploadingSponsorLogo}
                      className="hidden"
                    />
                  </label>
                </div>
                {sponsorForm.logoUrl && (
                  <div className="p-3 rounded-xl bg-[#0B0C10] border border-white/10 flex items-center justify-center h-20">
                    <img
                      src={sponsorForm.logoUrl}
                      alt="Pratinjau logo sponsor"
                      className="max-h-full max-w-[200px] object-contain"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-semibold text-[#A8ABB6]">Website URL Sponsor (HTTPS)</label>
                <input
                  type="url"
                  value={sponsorForm.websiteUrl}
                  onChange={(e) => setSponsorForm({ ...sponsorForm, websiteUrl: e.target.value })}
                  placeholder="https://sponsor-resmi.id"
                  className="min-h-[40px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Kategori Tier Sponsor</label>
                  <select
                    value={sponsorForm.sponsorTier}
                    onChange={(e) =>
                      setSponsorForm({ ...sponsorForm, sponsorTier: e.target.value as SponsorTier })
                    }
                    className="min-h-[40px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-white"
                  >
                    <option value="utama">Sponsor Utama</option>
                    <option value="resmi">Partner Resmi</option>
                    <option value="komunitas">Komunitas</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-[#A8ABB6]">Urutan Tampil</label>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={sponsorForm.displayOrder}
                    onChange={(e) =>
                      setSponsorForm({
                        ...sponsorForm,
                        displayOrder: Number.parseInt(e.target.value, 10) || 0,
                      })
                    }
                    className="min-h-[40px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-white"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-[#A8ABB6] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={sponsorForm.isActive}
                  onChange={(e) => setSponsorForm({ ...sponsorForm, isActive: e.target.checked })}
                  className="rounded border-white/20"
                />
                <span>Tampilkan aktif di Sponsor Strip Beranda</span>
              </label>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-white/[0.09]">
                <button
                  type="button"
                  onClick={() => setSponsorModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/10 text-white/80 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={sponsorSaving || uploadingSponsorLogo}
                  className="px-5 py-2 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {sponsorSaving ? "Menyimpan..." : "Simpan Sponsor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
