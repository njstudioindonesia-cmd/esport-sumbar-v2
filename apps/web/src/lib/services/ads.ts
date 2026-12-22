import { createPublicServerClient } from "@/lib/supabase/server";
import { sanitizeSafeUrl } from "@/lib/security/hardening";

export type AdTier = "premium" | "standard" | "basic";
export type SponsorTier = "utama" | "resmi" | "komunitas";

export interface SponsorLogoItem {
  id: string;
  name: string;
  logoUrl: string;
  websiteUrl: string | null;
  sponsorTier: SponsorTier;
  displayOrder: number;
}

export interface AdBannerItem {
  id: string;
  title: string;
  subtitle: string | null;
  placement: string;
  adTier: AdTier;
  advertiserName: string | null;
  ctaLabel: string | null;
  desktopImageUrl: string;
  mobileImageUrl: string;
  altText: string;
  targetUrl: string | null;
  openInNewTab: boolean;
  priority: number;
}

function getConfiguredSupabaseHost(): string | null {
  try {
    const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!raw) return null;
    return new URL(raw).hostname.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Only permit relative `/` paths or verified HTTPS Supabase Storage URLs
 * so sponsor logos and ad banners never render broken external placeholders or unsafe schemes.
 */
function sanitizeTrustedMediaUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || /[\u0000-\u001F\u007F]/.test(trimmed)) {
    return null;
  }

  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.startsWith("/\\") || trimmed.includes("\\")) {
      return null;
    }
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    const host = parsed.hostname.toLowerCase();
    const configuredHost = getConfiguredSupabaseHost();
    if (
      host.endsWith(".supabase.co") ||
      host.endsWith(".supabase.in") ||
      (configuredHost && host === configuredHost)
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function inferAdTier(rawTier: unknown, placement: string): AdTier {
  if (rawTier === "premium" || rawTier === "standard" || rawTier === "basic") {
    return rawTier;
  }
  if (placement.includes("premium") || placement === "home_top") return "premium";
  if (placement.includes("basic") || placement === "profile_sidebar") return "basic";
  return "standard";
}

function normalizeSponsorTier(raw: unknown): SponsorTier {
  if (raw === "utama" || raw === "resmi" || raw === "komunitas") {
    return raw;
  }
  return "resmi";
}

function isWithinScheduleWindow(
  startAt: string | null | undefined,
  endAt: string | null | undefined,
  nowMs: number
): boolean {
  if (startAt) {
    const startMs = Date.parse(startAt);
    if (!Number.isNaN(startMs) && startMs > nowMs) return false;
  }
  if (endAt) {
    const endMs = Date.parse(endAt);
    if (!Number.isNaN(endMs) && endMs < nowMs) return false;
  }
  return true;
}

/**
 * Fetches admin-curated active sponsor logos for the Beranda Partner & Sponsor Strip.
 * Graceful fallback to [] if migration has not run yet.
 */
export async function getActiveSponsorLogos(): Promise<SponsorLogoItem[]> {
  try {
    const supabase = createPublicServerClient() as any;
    const { data, error } = await supabase
      .from("sponsor_logos")
      .select("id, name, logo_url, website_url, sponsor_tier, display_order")
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false })
      .limit(24);

    if (error || !Array.isArray(data)) {
      return [];
    }

    const result: SponsorLogoItem[] = [];
    for (const row of data) {
      const safeLogo = sanitizeTrustedMediaUrl(row.logo_url);
      if (!safeLogo || !row.id || !row.name) continue;

      const safeWebsite = sanitizeSafeUrl(row.website_url, {
        allowRelative: true,
        requireHttps: true,
      });

      result.push({
        id: String(row.id),
        name: String(row.name).trim(),
        logoUrl: safeLogo,
        websiteUrl: safeWebsite,
        sponsorTier: normalizeSponsorTier(row.sponsor_tier),
        displayOrder: Number(row.display_order) || 0,
      });
    }

    return result;
  } catch {
    return [];
  }
}

/**
 * Fetches published, schedule-active ads for one or more placement slots.
 * Graceful fallback to legacy columns or [] if V6 columns are not migrated yet.
 */
export async function getActiveAdsByPlacement(placements: string[]): Promise<AdBannerItem[]> {
  const validPlacements = (placements || []).filter(
    (p): p is string => typeof p === "string" && p.trim().length > 0
  );
  if (validPlacements.length === 0) return [];

  try {
    const supabase = createPublicServerClient() as any;
    let rows: any[] | null = null;

    const primaryRes = await supabase
      .from("banners")
      .select(
        "id, title, subtitle, placement, ad_tier, advertiser_name, sponsor_name, cta_label, desktop_image_url, mobile_image_url, alt_text, target_url, open_in_new_tab, priority, start_at, end_at"
      )
      .eq("status", "published")
      .in("placement", validPlacements)
      .order("priority", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(12);

    if (!primaryRes.error && Array.isArray(primaryRes.data)) {
      rows = primaryRes.data;
    } else if (
      primaryRes.error &&
      (primaryRes.error.code === "42703" ||
        String(primaryRes.error.message || "").toLowerCase().includes("column"))
    ) {
      // Graceful fallback when V6 columns (ad_tier, advertiser_name, cta_label, subtitle) are not yet migrated
      const legacyRes = await supabase
        .from("banners")
        .select(
          "id, title, placement, sponsor_name, desktop_image_url, mobile_image_url, alt_text, target_url, open_in_new_tab, priority, start_at, end_at"
        )
        .eq("status", "published")
        .in("placement", validPlacements)
        .order("priority", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(12);

      if (!legacyRes.error && Array.isArray(legacyRes.data)) {
        rows = legacyRes.data;
      }
    }

    if (!rows || rows.length === 0) return [];

    const nowMs = Date.now();
    const mapped: AdBannerItem[] = [];

    for (const row of rows) {
      if (!isWithinScheduleWindow(row.start_at, row.end_at, nowMs)) continue;

      const safeDesktop = sanitizeTrustedMediaUrl(row.desktop_image_url);
      if (!safeDesktop) continue;
      const safeMobile = sanitizeTrustedMediaUrl(row.mobile_image_url) || safeDesktop;

      const safeTarget = sanitizeSafeUrl(row.target_url, {
        allowRelative: true,
        requireHttps: true,
      });

      const placement = String(row.placement || validPlacements[0]);
      mapped.push({
        id: String(row.id),
        title: String(row.title || "Partner ESPORT SUMBAR").trim(),
        subtitle: row.subtitle ? String(row.subtitle).trim() : null,
        placement,
        adTier: inferAdTier(row.ad_tier, placement),
        advertiserName: row.advertiser_name
          ? String(row.advertiser_name).trim()
          : row.sponsor_name
          ? String(row.sponsor_name).trim()
          : null,
        ctaLabel: row.cta_label ? String(row.cta_label).trim() : null,
        desktopImageUrl: safeDesktop,
        mobileImageUrl: safeMobile,
        altText: String(row.alt_text || row.title || "Banner Partner ESPORT SUMBAR").trim(),
        targetUrl: safeTarget,
        openInNewTab: row.open_in_new_tab !== false,
        priority: Number(row.priority) || 0,
      });
    }

    return mapped;
  } catch {
    return [];
  }
}
