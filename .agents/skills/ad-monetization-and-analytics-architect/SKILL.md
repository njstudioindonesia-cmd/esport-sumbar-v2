---
name: ad-monetization-and-analytics-architect
description: "Professional 3-tier advertising platform (Premium, Standard, Basic), admin-curated sponsor logo strip, high-viewability non-intrusive placement strategy, and zero-bloat aggregated Ad Insights analytics architecture for ESPORT SUMBAR."
---

# Ad Monetization, Placement Science & Analytics Architect (ESPORT SUMBAR V6)

## Mission
Design a commercial-grade, high-conversion regional esports advertising & sponsorship platform that generates real value for Sumbar brands (ISP, gaming gear, F&B, banks, campuses, warnet chains) while keeping the editorial UX clean, fast, non-intrusive, and database-efficient.

## 1. Three-Tier Advertising Inventory & Placement Matrix

| Tier | Visual Format & Aspect | Exact Optimal Placements | Commercial Rationale |
| :--- | :--- | :--- | :--- |
| **PREMIUM** | High-impact full-bleed editorial spotlight (`1200x260` desktop, `720x280` mobile; sharp 8px radius, subtle `"SPONSOR UTAMA"` label) | 1. `home_premium_prime` (Beranda: directly below Hero & Sponsor Logo Strip, right above Guided Flow)<br>2. `tournaments_premium_top` (Top of `/tournaments` schedule band)<br>3. `leaderboard_premium_top` (Top of `/leaderboard` podium band) | Highest above/near-the-fold viewability (`> 78%`), targets high-intent competitive players & teams at peak discovery moments. |
| **STANDARD** | Clean editorial mid-page banner (`970x180` desktop, `640x220` mobile; `"PARTNER"` label) | 1. `home_standard_mid` (Beranda: between Live Tournaments/OVR and Roster Card Gallery)<br>2. `explore_standard_mid` (Directory `/explore`: between filter rail and card grid)<br>3. `news_standard_mid` (News `/news`: below lead feature story) | Captures engaged scrollers during natural tonal band transitions without breaking reading flow or causing layout shift (`CLS = 0`). |
| **BASIC** | Compact contextual inline strip (`728x110` desktop, `640x160` mobile; `"IKLAN"` label) | 1. `news_detail_basic` (Inside `/news/[slug]` below article body)<br>2. `profile_basic_footer` (Bottom band of public profile pages)<br>3. `directory_basic_inline` (Venues, Games, Regions directory footers) | Affordable regional SME/warnet/local café slot with crisp contextual visibility and zero visual clutter. |

## 2. Admin-Curated Sponsor Logo Strip (Replaces Regional Ticker)
- Located immediately below the Beranda Hero (`#0B0C10` -> `#11131A` band).
- Managed directly in `apps/admin` (`sponsor_logos` table + direct image upload to Supabase Storage `public-media`).
- Displays clean grayscale-to-color hover partner logos (clickable with safe `https://` target URL + click counter) in a smooth, pausable CSS marquee (or centered row when `<= 5` logos).
- **Zero Fake Logos (`antislop` R-18):** When 0 active sponsors exist in DB, renders a subtle, honest single-line editorial bar inviting local brands (`"Ruang Partner & Sponsor Resmi ESPORT SUMBAR — Hubungi Tim Kemitraan"` -> `/contact`), never invented placeholder logos.

## 3. Viewability, Anti-Fraud & Zero-Bloat Ad Telemetry
**NEVER insert 1 database row per ad impression or click!**
1. **IAB-Aligned Viewability (`IntersectionObserver`):** An impression is fired ONLY when `>= 50%` of the banner enters the viewport for at least `1,000ms` continuously.
2. **Client + Server Deduplication:** Each `(ad_id, placement)` impression is deduplicated per browser session (`sessionStorage` 30-minute window) so scrolling up and down does not inflate counts.
3. **Click Security & Rate Limiting:** Clicking a banner calls `/api/ads/track` (rate-limited per IP/window) and ONLY opens `https://` or relative `/` URLs (strictly rejecting `javascript:`, `data:`, or `http://` phishing redirects).
4. **Daily Aggregated Rollup Table (`public.ad_daily_stats`):**
   - Composite primary key `(banner_id, stat_date, placement_slot, device_type)`.
   - Atomic Postgres RPC `public.record_ad_event(p_banner_id, p_event_type, p_placement_slot, p_device_type)` performs `INSERT ... ON CONFLICT DO UPDATE SET impressions = impressions + 1` (or `clicks = clicks + 1`) + updates cached totals on `public.banners`.
   - 1,000,000 views across 10 campaigns for 30 days consumes `< 1,000` rows total!

## 4. Dedicated Admin Ad Manager & Ad Insights Page (`apps/admin/src/app/ads`)
- **Campaign Manager:** Create/edit/schedule ads with **direct desktop & mobile image upload** (magic-byte validated), Tier selector (`premium` / `standard` / `basic`), Placement selector, Client/Advertiser name, Target URL, Date range, Active toggle.
- **Sponsor Logo Curator:** Upload partner logo PNG/WebP, set brand name, tier (`utama` / `resmi` / `komunitas`), URL, display order, active status.
- **Ad Insights Dashboard:**
  - KPI Summary: Total Impressions, Total Clicks, Average CTR (`(clicks / impressions) * 100`), Active Campaigns by Tier.
  - Daily Performance Chart (7d / 14d / 30d impressions & clicks trend).
  - Tier Comparison Breakdown (`Premium` vs `Standard` vs `Basic` CTR & volume).
  - Placement & Device Breakdown (`Desktop` vs `Mobile` share & CTR).
  - Per-Campaign Table with one-click **Export CSV Report** ready to send to paying advertisers.

## 5. V10 Timezone Accuracy, Live Refresh & SPACE AVAILABLE Inventory Visibility
1. **WIB (`Asia/Jakarta`, `+07:00`) Schedule Normalization:** Every `datetime-local` input in Admin Portal MUST parse Indonesian local time with `+07:00` before converting to UTC ISO `TIMESTAMPTZ`. Leaving `start_at` blank defaults to immediate live broadcast (`NULL`).
2. **Zero-Stale-Cache Live Ad Hydration:** Every `AdBannerSlot` hydrates fresh active ads from `/api/ads?placements=...` (`Cache-Control: no-store`) in addition to SSR props, so Admin Publish/Pause actions appear live within 1 second even when CDN edge cache is warm.
3. **Non-Clickable `SPACE AVAILABLE` Visual Showcase:** Whenever an ad slot has `0` active published banners, render a crisp, editorial, non-clickable **`SPACE AVAILABLE`** banner displaying the exact Tier (`PREMIUM` / `STANDARD` / `BASIC`), slot label, placement ID, and recommended Desktop/Mobile dimensions (`CLS = 0`) so admins and visitors clearly see every ad position across the entire web.
