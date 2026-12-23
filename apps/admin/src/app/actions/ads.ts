"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { parseJakartaDateTimeToIso } from "@esport-sumbar/domain";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePlatformAdmin } from "@/lib/auth/admin-guard";
import { checkProhibitedTerms } from "@esport-sumbar/contracts";
import { recordAuditLog, triggerTagRevalidation } from "@esport-sumbar/domain";
import {
  detectSafeImageMime,
  isValidUuid,
  sanitizeSafeUrl,
} from "@/lib/security/hardening";

export type AdTier = "premium" | "standard" | "basic";
export type AdStatus = "draft" | "scheduled" | "published" | "archived";
export type SponsorTier = "utama" | "resmi" | "komunitas";

export type AdPlacementSlot =
  | "home_premium_prime"
  | "tournaments_premium_top"
  | "leaderboard_premium_top"
  | "home_standard_mid"
  | "explore_standard_mid"
  | "news_standard_mid"
  | "news_detail_basic"
  | "profile_basic_footer"
  | "directory_basic_inline"
  | "home_top"
  | "home_middle"
  | "explore"
  | "news"
  | "profile_sidebar";

const ALLOWED_PLACEMENTS = new Set<string>([
  "home_premium_prime",
  "tournaments_premium_top",
  "leaderboard_premium_top",
  "home_standard_mid",
  "explore_standard_mid",
  "news_standard_mid",
  "news_detail_basic",
  "profile_basic_footer",
  "directory_basic_inline",
  "home_top",
  "home_middle",
  "explore",
  "news",
  "profile_sidebar",
]);

const PLACEMENT_META: Record<string, { label: string; defaultTier: AdTier }> = {
  home_premium_prime: { label: "Beranda Prime (Bawah Hero)", defaultTier: "premium" },
  tournaments_premium_top: { label: "Turnamen Atas (Jadwal)", defaultTier: "premium" },
  leaderboard_premium_top: { label: "Peringkat Atas (Podium OVR)", defaultTier: "premium" },
  home_standard_mid: { label: "Beranda Tengah", defaultTier: "standard" },
  explore_standard_mid: { label: "Direktori Jelajah Tengah", defaultTier: "standard" },
  news_standard_mid: { label: "Halaman Berita Tengah", defaultTier: "standard" },
  news_detail_basic: { label: "Detail Artikel Berita", defaultTier: "basic" },
  profile_basic_footer: { label: "Footer Profil Publik", defaultTier: "basic" },
  directory_basic_inline: { label: "Direktori Venue / Game / Daerah", defaultTier: "basic" },
  home_top: { label: "Beranda Atas (Legacy)", defaultTier: "premium" },
  home_middle: { label: "Beranda Tengah (Legacy)", defaultTier: "standard" },
  explore: { label: "Jelajah (Legacy)", defaultTier: "standard" },
  news: { label: "Berita (Legacy)", defaultTier: "standard" },
  profile_sidebar: { label: "Sidebar Profil (Legacy)", defaultTier: "basic" },
};

export interface AdCampaignItem {
  id: string;
  title: string;
  subtitle: string;
  adTier: AdTier;
  advertiserName: string;
  ctaLabel: string;
  placement: string;
  desktopImageUrl: string;
  mobileImageUrl: string;
  altText: string;
  targetUrl: string | null;
  openInNewTab: boolean;
  priority: number;
  targetDevice: "all" | "desktop" | "mobile";
  status: AdStatus;
  startAt: string | null;
  endAt: string | null;
  periodImpressions: number;
  periodClicks: number;
  periodCtr: number;
  impressionsTotal: number;
  clicksTotal: number;
  lifetimeCtr: number;
  createdAt: string;
}

export interface AdInsightsDashboardData {
  days: 7 | 14 | 30;
  summary: {
    totalImpressions: number;
    totalClicks: number;
    avgCtr: number;
    activePremium: number;
    activeStandard: number;
    activeBasic: number;
    totalCampaigns: number;
  };
  dailyTrend: Array<{
    date: string;
    label: string;
    impressions: number;
    clicks: number;
    ctr: number;
  }>;
  tierBreakdown: Array<{
    tier: AdTier;
    label: string;
    campaigns: number;
    activeCampaigns: number;
    impressions: number;
    clicks: number;
    ctr: number;
  }>;
  placementBreakdown: Array<{
    placementSlot: string;
    label: string;
    tier: AdTier;
    impressions: number;
    clicks: number;
    ctr: number;
  }>;
  deviceBreakdown: Array<{
    device: "desktop" | "mobile";
    label: string;
    impressions: number;
    clicks: number;
    ctr: number;
    sharePct: number;
  }>;
  campaigns: AdCampaignItem[];
}

export interface SponsorLogoItem {
  id: string;
  name: string;
  logoUrl: string;
  websiteUrl: string | null;
  sponsorTier: SponsorTier;
  displayOrder: number;
  isActive: boolean;
  clicksTotal: number;
  createdAt: string;
}

function getJakartaDateString(offsetDays = 0): string {
  const nowJakarta = new Date(Date.now() + 7 * 60 * 60 * 1000);
  nowJakarta.setUTCDate(nowJakarta.getUTCDate() + offsetDays);
  return nowJakarta.toISOString().slice(0, 10);
}

function calcCtr(clicks: number, impressions: number): number {
  if (!impressions || impressions <= 0) return 0;
  return Number(((clicks / impressions) * 100).toFixed(2));
}

function normalizeAdTier(raw?: string | null): AdTier {
  if (raw === "premium" || raw === "standard" || raw === "basic") return raw;
  return "standard";
}

function normalizeAdStatus(raw?: string | null): AdStatus {
  if (raw === "draft" || raw === "scheduled" || raw === "published" || raw === "archived") {
    return raw;
  }
  return "draft";
}

function normalizeSponsorTier(raw?: string | null): SponsorTier {
  if (raw === "utama" || raw === "resmi" || raw === "komunitas") return raw;
  return "resmi";
}

async function revalidateWebAdsBestEffort(tags: string[]) {
  try {
    await triggerTagRevalidation({ tags });
  } catch {
    // Best-effort cross-app revalidation
  }
}

// ============================================================================
// 1. DIRECT AD & SPONSOR MEDIA UPLOAD (MAGIC-BYTE VALIDATED, <= 4MB)
// ============================================================================
export async function uploadAdMediaAdminAction(formData: FormData): Promise<{
  success: boolean;
  url?: string;
  mime?: string;
  error?: string;
}> {
  const auth = await requirePlatformAdmin({ fresh: true });
  if (!auth.ok) return { success: false, error: auth.error };

  const file = formData.get("file") as File | null;
  const folderRaw = String(formData.get("folder") || "ads").trim().toLowerCase();
  const folder = folderRaw === "sponsors" ? "sponsors" : "ads";

  if (!file || file.size === 0) {
    return { success: false, error: "Berkas gambar tidak ditemukan." };
  }
  if (file.size > 4 * 1024 * 1024) {
    return { success: false, error: "Ukuran gambar maksimal 4 MB." };
  }

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const detectedMime = detectSafeImageMime(bytes);
  if (!detectedMime) {
    return {
      success: false,
      error: "Format berkas tidak valid. Unggah gambar JPEG, PNG, atau WebP asli.",
    };
  }

  const ext =
    detectedMime === "image/png" ? "png" : detectedMime === "image/webp" ? "webp" : "jpg";
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const buffer = Buffer.from(arrayBuffer);

  const admin = createAdminClient();
  let bucket = "public-media";

  let uploadRes = await admin.storage.from(bucket).upload(path, buffer, {
    contentType: detectedMime,
    upsert: false,
  });

  if (uploadRes.error) {
    bucket = "avatars";
    uploadRes = await admin.storage.from(bucket).upload(path, buffer, {
      contentType: detectedMime,
      upsert: false,
    });
  }

  if (uploadRes.error) {
    return { success: false, error: `Gagal mengunggah media: ${uploadRes.error.message}` };
  }

  const { data: pub } = admin.storage.from(bucket).getPublicUrl(path);
  const safeUrl = sanitizeSafeUrl(pub.publicUrl, { requireHttps: true });
  if (!safeUrl) {
    return { success: false, error: "URL publik media tidak valid." };
  }

  return { success: true, url: safeUrl, mime: detectedMime };
}

// ============================================================================
// 2. AD INSIGHTS DASHBOARD (ZERO-BLOAT DAILY ROLLUP AGGREGATION)
// ============================================================================
export async function getAdInsightsDashboardAction(
  days: 7 | 14 | 30 = 30
): Promise<{
  success: boolean;
  data: AdInsightsDashboardData;
  error?: string;
}> {
  const safeDays: 7 | 14 | 30 = days === 7 || days === 14 ? days : 30;
  const emptyData: AdInsightsDashboardData = {
    days: safeDays,
    summary: {
      totalImpressions: 0,
      totalClicks: 0,
      avgCtr: 0,
      activePremium: 0,
      activeStandard: 0,
      activeBasic: 0,
      totalCampaigns: 0,
    },
    dailyTrend: [],
    tierBreakdown: [
      { tier: "premium", label: "Premium", campaigns: 0, activeCampaigns: 0, impressions: 0, clicks: 0, ctr: 0 },
      { tier: "standard", label: "Standard", campaigns: 0, activeCampaigns: 0, impressions: 0, clicks: 0, ctr: 0 },
      { tier: "basic", label: "Basic", campaigns: 0, activeCampaigns: 0, impressions: 0, clicks: 0, ctr: 0 },
    ],
    placementBreakdown: [],
    deviceBreakdown: [
      { device: "desktop", label: "Desktop", impressions: 0, clicks: 0, ctr: 0, sharePct: 0 },
      { device: "mobile", label: "Mobile", impressions: 0, clicks: 0, ctr: 0, sharePct: 0 },
    ],
    campaigns: [],
  };

  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) {
      return { success: false, data: emptyData, error: auth.error };
    }

    const admin = createAdminClient();
    const startDate = getJakartaDateString(-(safeDays - 1));

    const [bannersRes, statsRes] = await Promise.all([
      (admin as any)
        .from("banners")
        .select(
          "id, title, subtitle, placement, ad_tier, advertiser_name, sponsor_name, cta_label, desktop_image_url, mobile_image_url, alt_text, target_url, open_in_new_tab, is_ad, priority, target_device, status, start_at, end_at, impressions_total, clicks_total, created_at"
        )
        .order("priority", { ascending: false })
        .order("created_at", { ascending: false }),
      (admin as any)
        .from("ad_daily_stats")
        .select("banner_id, stat_date, placement_slot, device_type, impressions, clicks")
        .gte("stat_date", startDate)
        .order("stat_date", { ascending: true })
        .then((res: any) => res, () => ({ data: [], error: null })),
    ]);

    if (bannersRes.error) {
      return { success: false, data: emptyData, error: bannersRes.error.message };
    }

    const rawBanners: any[] = Array.isArray(bannersRes.data) ? bannersRes.data : [];
    const rawStats: any[] = Array.isArray(statsRes.data) ? statsRes.data : [];

    const bannerById = new Map<string, any>();
    rawBanners.forEach((b) => bannerById.set(b.id, b));

    // Build contiguous date buckets
    const dailyMap = new Map<string, { impressions: number; clicks: number }>();
    const orderedDates: string[] = [];
    for (let i = safeDays - 1; i >= 0; i -= 1) {
      const d = getJakartaDateString(-i);
      orderedDates.push(d);
      dailyMap.set(d, { impressions: 0, clicks: 0 });
    }

    const campaignPeriodMap = new Map<string, { impressions: number; clicks: number }>();
    const tierStatsMap: Record<
      AdTier,
      { campaigns: number; activeCampaigns: number; impressions: number; clicks: number }
    > = {
      premium: { campaigns: 0, activeCampaigns: 0, impressions: 0, clicks: 0 },
      standard: { campaigns: 0, activeCampaigns: 0, impressions: 0, clicks: 0 },
      basic: { campaigns: 0, activeCampaigns: 0, impressions: 0, clicks: 0 },
    };
    const placementMap = new Map<string, { tier: AdTier; impressions: number; clicks: number }>();
    const deviceStats: Record<"desktop" | "mobile", { impressions: number; clicks: number }> = {
      desktop: { impressions: 0, clicks: 0 },
      mobile: { impressions: 0, clicks: 0 },
    };

    rawBanners.forEach((b) => {
      const tier = normalizeAdTier(b.ad_tier || PLACEMENT_META[b.placement]?.defaultTier);
      tierStatsMap[tier].campaigns += 1;
      if (b.status === "published") {
        tierStatsMap[tier].activeCampaigns += 1;
      }
    });

    let totalImpressions = 0;
    let totalClicks = 0;

    for (const row of rawStats) {
      const imp = Number(row.impressions || 0);
      const clk = Number(row.clicks || 0);
      const statDate = String(row.stat_date || "").slice(0, 10);
      const slot = String(row.placement_slot || "home_premium_prime");
      const device: "desktop" | "mobile" = row.device_type === "mobile" ? "mobile" : "desktop";

      totalImpressions += imp;
      totalClicks += clk;

      if (dailyMap.has(statDate)) {
        const cur = dailyMap.get(statDate)!;
        cur.impressions += imp;
        cur.clicks += clk;
      }

      const cCur = campaignPeriodMap.get(row.banner_id) || { impressions: 0, clicks: 0 };
      cCur.impressions += imp;
      cCur.clicks += clk;
      campaignPeriodMap.set(row.banner_id, cCur);

      const parentBanner = bannerById.get(row.banner_id);
      const resolvedTier = normalizeAdTier(
        parentBanner?.ad_tier || PLACEMENT_META[slot]?.defaultTier
      );
      tierStatsMap[resolvedTier].impressions += imp;
      tierStatsMap[resolvedTier].clicks += clk;

      const pCur = placementMap.get(slot) || { tier: resolvedTier, impressions: 0, clicks: 0 };
      pCur.impressions += imp;
      pCur.clicks += clk;
      placementMap.set(slot, pCur);

      deviceStats[device].impressions += imp;
      deviceStats[device].clicks += clk;
    }

    const dailyTrend = orderedDates.map((date) => {
      const bucket = dailyMap.get(date) || { impressions: 0, clicks: 0 };
      const [, month, day] = date.split("-");
      return {
        date,
        label: `${day}/${month}`,
        impressions: bucket.impressions,
        clicks: bucket.clicks,
        ctr: calcCtr(bucket.clicks, bucket.impressions),
      };
    });

    const tierBreakdown: AdInsightsDashboardData["tierBreakdown"] = (
      [
        { tier: "premium" as AdTier, label: "Premium" },
        { tier: "standard" as AdTier, label: "Standard" },
        { tier: "basic" as AdTier, label: "Basic" },
      ] as const
    ).map((t) => {
      const st = tierStatsMap[t.tier];
      return {
        tier: t.tier,
        label: t.label,
        campaigns: st.campaigns,
        activeCampaigns: st.activeCampaigns,
        impressions: st.impressions,
        clicks: st.clicks,
        ctr: calcCtr(st.clicks, st.impressions),
      };
    });

    const placementBreakdown = Array.from(placementMap.entries())
      .map(([slot, st]) => ({
        placementSlot: slot,
        label: PLACEMENT_META[slot]?.label || slot,
        tier: st.tier,
        impressions: st.impressions,
        clicks: st.clicks,
        ctr: calcCtr(st.clicks, st.impressions),
      }))
      .sort((a, b) => b.impressions - a.impressions);

    const totalDeviceImp = deviceStats.desktop.impressions + deviceStats.mobile.impressions;
    const deviceBreakdown: AdInsightsDashboardData["deviceBreakdown"] = [
      {
        device: "desktop",
        label: "Desktop",
        impressions: deviceStats.desktop.impressions,
        clicks: deviceStats.desktop.clicks,
        ctr: calcCtr(deviceStats.desktop.clicks, deviceStats.desktop.impressions),
        sharePct:
          totalDeviceImp > 0
            ? Number(((deviceStats.desktop.impressions / totalDeviceImp) * 100).toFixed(1))
            : 0,
      },
      {
        device: "mobile",
        label: "Mobile",
        impressions: deviceStats.mobile.impressions,
        clicks: deviceStats.mobile.clicks,
        ctr: calcCtr(deviceStats.mobile.clicks, deviceStats.mobile.impressions),
        sharePct:
          totalDeviceImp > 0
            ? Number(((deviceStats.mobile.impressions / totalDeviceImp) * 100).toFixed(1))
            : 0,
      },
    ];

    const campaigns: AdCampaignItem[] = rawBanners.map((b) => {
      const period = campaignPeriodMap.get(b.id) || { impressions: 0, clicks: 0 };
      const lifetimeImp = Number(b.impressions_total || 0);
      const lifetimeClk = Number(b.clicks_total || 0);
      const tier = normalizeAdTier(b.ad_tier || PLACEMENT_META[b.placement]?.defaultTier);

      return {
        id: b.id,
        title: b.title || "Kampanye Tanpa Judul",
        subtitle: b.subtitle || "",
        adTier: tier,
        advertiserName: b.advertiser_name || b.sponsor_name || "Sponsor Resmi",
        ctaLabel: b.cta_label || "Pelajari Selengkapnya",
        placement: b.placement || "home_premium_prime",
        desktopImageUrl: b.desktop_image_url || "",
        mobileImageUrl: b.mobile_image_url || b.desktop_image_url || "",
        altText: b.alt_text || b.title || "Banner Iklan",
        targetUrl: b.target_url || null,
        openInNewTab: b.open_in_new_tab !== false,
        priority: Number(b.priority || 0),
        targetDevice:
          b.target_device === "desktop" || b.target_device === "mobile"
            ? b.target_device
            : "all",
        status: normalizeAdStatus(b.status),
        startAt: b.start_at || null,
        endAt: b.end_at || null,
        periodImpressions: period.impressions,
        periodClicks: period.clicks,
        periodCtr: calcCtr(period.clicks, period.impressions),
        impressionsTotal: lifetimeImp,
        clicksTotal: lifetimeClk,
        lifetimeCtr: calcCtr(lifetimeClk, lifetimeImp),
        createdAt: b.created_at || new Date().toISOString(),
      };
    });

    return {
      success: true,
      data: {
        days: safeDays,
        summary: {
          totalImpressions,
          totalClicks,
          avgCtr: calcCtr(totalClicks, totalImpressions),
          activePremium: tierStatsMap.premium.activeCampaigns,
          activeStandard: tierStatsMap.standard.activeCampaigns,
          activeBasic: tierStatsMap.basic.activeCampaigns,
          totalCampaigns: rawBanners.length,
        },
        dailyTrend,
        tierBreakdown,
        placementBreakdown,
        deviceBreakdown,
        campaigns,
      },
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal memuat analitik iklan.";
    return { success: false, data: emptyData, error: errorMsg };
  }
}

// ============================================================================
// 3. AD CAMPAIGN CRUD (3 TIERS & 9 OPTIMAL PLACEMENTS)
// ============================================================================
export interface SaveAdCampaignInput {
  id?: string;
  title: string;
  subtitle?: string;
  adTier: AdTier;
  advertiserName: string;
  ctaLabel?: string;
  placement: string;
  desktopImageUrl: string;
  mobileImageUrl?: string;
  altText?: string;
  targetUrl?: string;
  openInNewTab?: boolean;
  priority?: number;
  targetDevice?: "all" | "desktop" | "mobile";
  status: AdStatus;
  startAt?: string | null;
  endAt?: string | null;
}

export async function saveAdCampaignAdminAction(
  input: SaveAdCampaignInput
): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    const auth = await requirePlatformAdmin({ fresh: true });
    if (!auth.ok) return { success: false, error: auth.error };

    const cleanTitle = (input.title || "").trim();
    const cleanAdvertiser = (input.advertiserName || "").trim();
    const cleanSubtitle = (input.subtitle || "").trim();
    const cleanCta = (input.ctaLabel || "").trim() || "Pelajari Selengkapnya";

    if (cleanTitle.length < 3) {
      return { success: false, error: "Judul kampanye minimal 3 karakter." };
    }
    if (!cleanAdvertiser) {
      return { success: false, error: "Nama pengiklan / brand wajib diisi." };
    }

    const titleCheck = checkProhibitedTerms(`${cleanTitle} ${cleanAdvertiser} ${cleanSubtitle}`);
    if (titleCheck.hasViolation) {
      return {
        success: false,
        error: `Materi iklan mengandung istilah terlarang kebijakan platform: ${titleCheck.violations.join(", ")}`,
      };
    }

    const safeTier = normalizeAdTier(input.adTier);
    const placement = ALLOWED_PLACEMENTS.has(input.placement)
      ? input.placement
      : safeTier === "premium"
      ? "home_premium_prime"
      : safeTier === "basic"
      ? "news_detail_basic"
      : "home_standard_mid";

    const safeDesktopUrl = sanitizeSafeUrl(input.desktopImageUrl, {
      allowRelative: false,
      requireHttps: true,
    });
    if (!safeDesktopUrl) {
      return {
        success: false,
        error: "Gambar banner desktop wajib diisi dengan URL HTTPS valid (atau unggah langsung).",
      };
    }

    let safeMobileUrl = safeDesktopUrl;
    if (input.mobileImageUrl && input.mobileImageUrl.trim()) {
      const validatedMobile = sanitizeSafeUrl(input.mobileImageUrl, {
        allowRelative: false,
        requireHttps: true,
      });
      if (!validatedMobile) {
        return { success: false, error: "URL gambar banner mobile tidak valid (wajib HTTPS)." };
      }
      safeMobileUrl = validatedMobile;
    }

    let safeTargetUrl: string | null = null;
    if (input.targetUrl && input.targetUrl.trim()) {
      const validatedTarget = sanitizeSafeUrl(input.targetUrl, {
        allowRelative: true,
        requireHttps: true,
      });
      if (!validatedTarget) {
        return {
          success: false,
          error: "URL tujuan iklan tidak aman. Gunakan tautan https:// atau rute internal /...",
        };
      }
      safeTargetUrl = validatedTarget;
    }

    const cleanAlt =
      (input.altText || "").trim().length >= 5
        ? (input.altText || "").trim()
        : `Iklan ${cleanAdvertiser}: ${cleanTitle}`.slice(0, 180);

    const priority = Math.max(0, Math.min(100, Number(input.priority ?? 50) || 0));
    const status = normalizeAdStatus(input.status);
    const targetDevice =
      input.targetDevice === "desktop" || input.targetDevice === "mobile"
        ? input.targetDevice
        : "all";

    const startAt = parseJakartaDateTimeToIso(input.startAt);
    const endAt = parseJakartaDateTimeToIso(input.endAt);

    if (input.startAt && input.startAt.trim() && !startAt) {
      return { success: false, error: "Format waktu mulai tayang (WIB) tidak valid." };
    }
    if (input.endAt && input.endAt.trim() && !endAt) {
      return { success: false, error: "Format waktu selesai tayang (WIB) tidak valid." };
    }
    if (startAt && endAt && new Date(endAt) <= new Date(startAt)) {
      return { success: false, error: "Tanggal selesai tayang harus setelah tanggal mulai." };
    }

    const now = new Date().toISOString();
    const admin = createAdminClient();
    const recordPayload = {
      title: cleanTitle,
      subtitle: cleanSubtitle || null,
      ad_tier: safeTier,
      advertiser_name: cleanAdvertiser,
      sponsor_name: cleanAdvertiser,
      cta_label: cleanCta,
      placement,
      desktop_image_url: safeDesktopUrl,
      mobile_image_url: safeMobileUrl,
      alt_text: cleanAlt,
      target_url: safeTargetUrl,
      open_in_new_tab: input.openInNewTab !== false,
      is_ad: true,
      priority,
      target_device: targetDevice,
      status,
      start_at: startAt,
      end_at: endAt,
      updated_at: now,
    };

    let savedId = input.id;
    if (input.id) {
      if (!isValidUuid(input.id)) {
        return { success: false, error: "ID kampanye iklan tidak valid." };
      }
      const { error } = await (admin as any)
        .from("banners")
        .update(recordPayload)
        .eq("id", input.id);
      if (error) return { success: false, error: error.message };
    } else {
      const { data: inserted, error } = await (admin as any)
        .from("banners")
        .insert({
          ...recordPayload,
          created_by: auth.adminId,
        })
        .select("id")
        .single();
      if (error) return { success: false, error: error.message };
      savedId = inserted?.id;
    }

    await recordAuditLog(admin as any, {
      actorId: auth.adminId,
      actorRole: "platform_admin",
      action: input.id ? "ad_campaign_updated" : "ad_campaign_created",
      entityType: "banner",
      entityId: savedId || "new",
      newStatus: status,
      details: {
        title: cleanTitle,
        advertiserName: cleanAdvertiser,
        adTier: safeTier,
        placement,
      },
    });

    revalidatePath("/ads");
    revalidatePath("/content");
    await revalidateWebAdsBestEffort(["cms:banners", "ads"]);
    return { success: true, id: savedId };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal menyimpan kampanye iklan.";
    return { success: false, error: errorMsg };
  }
}

export async function toggleAdStatusAdminAction(
  id: string,
  status: AdStatus
): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requirePlatformAdmin({ fresh: true });
    if (!auth.ok) return { success: false, error: auth.error };
    if (!isValidUuid(id)) return { success: false, error: "ID kampanye iklan tidak valid." };

    const safeStatus = normalizeAdStatus(status);
    const admin = createAdminClient();
    const { error } = await (admin as any)
      .from("banners")
      .update({ status: safeStatus, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (error) return { success: false, error: error.message };

    await recordAuditLog(admin as any, {
      actorId: auth.adminId,
      actorRole: "platform_admin",
      action: "ad_campaign_status_changed",
      entityType: "banner",
      entityId: id,
      newStatus: safeStatus,
    });

    revalidatePath("/ads");
    revalidatePath("/content");
    await revalidateWebAdsBestEffort(["cms:banners", "ads"]);
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal mengubah status iklan.",
    };
  }
}

export async function deleteAdCampaignAdminAction(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requirePlatformAdmin({ fresh: true });
    if (!auth.ok) return { success: false, error: auth.error };
    if (!isValidUuid(id)) return { success: false, error: "ID kampanye iklan tidak valid." };

    const admin = createAdminClient();
    const { error } = await (admin as any).from("banners").delete().eq("id", id);
    if (error) return { success: false, error: error.message };

    await recordAuditLog(admin as any, {
      actorId: auth.adminId,
      actorRole: "platform_admin",
      action: "ad_campaign_deleted",
      entityType: "banner",
      entityId: id,
    });

    revalidatePath("/ads");
    revalidatePath("/content");
    await revalidateWebAdsBestEffort(["cms:banners", "ads"]);
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menghapus kampanye iklan.",
    };
  }
}

// ============================================================================
// 4. SPONSOR LOGO CURATOR (public.sponsor_logos)
// ============================================================================
export async function listSponsorLogosAdminAction(): Promise<{
  success: boolean;
  sponsors: SponsorLogoItem[];
  error?: string;
}> {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) return { success: false, sponsors: [], error: auth.error };

    const admin = createAdminClient();
    const { data, error } = await (admin as any)
      .from("sponsor_logos")
      .select(
        "id, name, logo_url, website_url, sponsor_tier, display_order, is_active, clicks_total, created_at"
      )
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      return { success: false, sponsors: [], error: error.message };
    }

    const sponsors: SponsorLogoItem[] = (data || []).map((row: any) => ({
      id: row.id,
      name: row.name,
      logoUrl: row.logo_url,
      websiteUrl: row.website_url || null,
      sponsorTier: normalizeSponsorTier(row.sponsor_tier),
      displayOrder: Number(row.display_order || 0),
      isActive: row.is_active !== false,
      clicksTotal: Number(row.clicks_total || 0),
      createdAt: row.created_at || new Date().toISOString(),
    }));

    return { success: true, sponsors };
  } catch (err: unknown) {
    return {
      success: false,
      sponsors: [],
      error: err instanceof Error ? err.message : "Gagal memuat daftar logo sponsor.",
    };
  }
}

export async function saveSponsorLogoAdminAction(input: {
  id?: string;
  name: string;
  logoUrl: string;
  websiteUrl?: string;
  sponsorTier: SponsorTier;
  displayOrder?: number;
  isActive?: boolean;
}): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    const auth = await requirePlatformAdmin({ fresh: true });
    if (!auth.ok) return { success: false, error: auth.error };

    const cleanName = (input.name || "").trim();
    if (cleanName.length < 2) {
      return { success: false, error: "Nama brand sponsor minimal 2 karakter." };
    }

    const nameCheck = checkProhibitedTerms(cleanName);
    if (nameCheck.hasViolation) {
      return {
        success: false,
        error: `Nama sponsor mengandung istilah terlarang: ${nameCheck.violations.join(", ")}`,
      };
    }

    const safeLogoUrl = sanitizeSafeUrl(input.logoUrl, {
      allowRelative: false,
      requireHttps: true,
    });
    if (!safeLogoUrl) {
      return {
        success: false,
        error: "Logo sponsor wajib berupa URL HTTPS valid (atau unggah PNG/WebP langsung).",
      };
    }

    let safeWebsiteUrl: string | null = null;
    if (input.websiteUrl && input.websiteUrl.trim()) {
      const validated = sanitizeSafeUrl(input.websiteUrl, {
        allowRelative: false,
        requireHttps: true,
      });
      if (!validated) {
        return { success: false, error: "URL website sponsor wajib menggunakan protokol HTTPS." };
      }
      safeWebsiteUrl = validated;
    }

    const safeTier = normalizeSponsorTier(input.sponsorTier);
    const displayOrder = Math.max(0, Math.min(999, Number(input.displayOrder ?? 0) || 0));
    const isActive = input.isActive !== false;
    const now = new Date().toISOString();
    const admin = createAdminClient();

    let savedId = input.id;
    if (input.id) {
      if (!isValidUuid(input.id)) {
        return { success: false, error: "ID sponsor tidak valid." };
      }
      const { error } = await (admin as any)
        .from("sponsor_logos")
        .update({
          name: cleanName,
          logo_url: safeLogoUrl,
          website_url: safeWebsiteUrl,
          sponsor_tier: safeTier,
          display_order: displayOrder,
          is_active: isActive,
          updated_at: now,
        })
        .eq("id", input.id);
      if (error) return { success: false, error: error.message };
    } else {
      const { data: inserted, error } = await (admin as any)
        .from("sponsor_logos")
        .insert({
          name: cleanName,
          logo_url: safeLogoUrl,
          website_url: safeWebsiteUrl,
          sponsor_tier: safeTier,
          display_order: displayOrder,
          is_active: isActive,
          created_by: auth.adminId,
        })
        .select("id")
        .single();
      if (error) return { success: false, error: error.message };
      savedId = inserted?.id;
    }

    await recordAuditLog(admin as any, {
      actorId: auth.adminId,
      actorRole: "platform_admin",
      action: input.id ? "sponsor_logo_updated" : "sponsor_logo_created",
      entityType: "sponsor_logo",
      entityId: savedId || "new",
      details: { name: cleanName, sponsorTier: safeTier, isActive, displayOrder },
    });

    revalidatePath("/ads");
    await revalidateWebAdsBestEffort(["cms:sponsors", "sponsors"]);
    return { success: true, id: savedId };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan logo sponsor.",
    };
  }
}

export async function deleteSponsorLogoAdminAction(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requirePlatformAdmin({ fresh: true });
    if (!auth.ok) return { success: false, error: auth.error };
    if (!isValidUuid(id)) return { success: false, error: "ID sponsor tidak valid." };

    const admin = createAdminClient();
    const { error } = await (admin as any).from("sponsor_logos").delete().eq("id", id);
    if (error) return { success: false, error: error.message };

    await recordAuditLog(admin as any, {
      actorId: auth.adminId,
      actorRole: "platform_admin",
      action: "sponsor_logo_deleted",
      entityType: "sponsor_logo",
      entityId: id,
    });

    revalidatePath("/ads");
    await revalidateWebAdsBestEffort(["cms:sponsors", "sponsors"]);
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menghapus logo sponsor.",
    };
  }
}

export async function getAdsStudioBundleAction(days: 7 | 14 | 30 = 30) {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) {
    return {
      success: false,
      insights: null as AdInsightsDashboardData | null,
      sponsors: [] as SponsorLogoItem[],
      error: auth.error,
    };
  }

  const [insightsRes, sponsorsRes] = await Promise.all([
    getAdInsightsDashboardAction(days),
    listSponsorLogosAdminAction(),
  ]);

  return {
    success: insightsRes.success || sponsorsRes.success,
    insights: insightsRes.data,
    sponsors: sponsorsRes.sponsors || [],
    error: insightsRes.error || sponsorsRes.error,
  };
}
