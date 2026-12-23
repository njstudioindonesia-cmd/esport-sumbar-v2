---
name: geospatial-sumbar-map-and-card-parity-architect
description: "Authentic 19-region West Sumatra (Sumatera Barat) interactive choropleth geospatial cartography, 100% unified card photo fill parity across all 8 entities and 5 holographic tiers, full cross-surface special card propagation, bulletproof magic-byte verification uploads, strict anti-fraud EO onboarding with mandatory T&C governance, and auth-aware Home experience for ESPORT SUMBAR."
---

# Geospatial Sumbar Map, Card Parity & Governance Architect (ESPORT SUMBAR V12)

## 1. Authentic 19-Region West Sumatra (Sumatera Barat) Geospatial Cartography
Never represent Sumatera Barat as disconnected circles or generic placeholder polygons.
- **Exact 19 Regions (12 Kabupaten + 7 Kota):** Every map path MUST bind 1-to-1 to the canonical `public.regions` code & slug (`PDG`, `BKT`, `PYK`, `PPJ`, `PRM`, `SWL`, `SLK`, `PDP`, `AGM`, `LPK`, `TND`, `PSS`, `PAS`, `PSB`, `SJJ`, `DHM`, `KSL`, `SLS`, `MTW`).
- **Geographic Fidelity:**
  - Mainland crescent follows the real NW-to-SE Bukit Barisan & Indian Ocean coastline (`PSB`/`PAS` north -> `AGM`/`LPK`/`TND`/`PDP` central -> `PDG` coastal capital -> `KSL`/`SJJ`/`SWL`/`DHM`/`SLS` eastern highlands -> `PSS` long southern coast).
  - Enclave & coastal cities (`BKT`, `PPJ`, `PYK`, `PRM`, `SLK`, `SWL`, `PDG`) sit at accurate coordinates with crisp high-contrast interactive hit targets (`>= 44px` equivalent or paired quick-selector chips on mobile) so small municipal footprints are effortless to tap.
  - **Kepulauan Mentawai (`MTW`)** renders all four major islands (Siberut, Sipora, Pagai Utara, Pagai Selatan) inside a clean offshore cartographic frame west of Padang/Pariaman.
- **Live 8-Entity Database Aggregation:**
  - Powered by O(1) SQL RPC `public.get_region_map_stats_agg(p_include_demo BOOLEAN)` returning exact live counts for ALL 8 entities (`players`, `teams`, `coaches`, `communities`, `venues`, `organizers`, `campuses`, `schools`), plus `total_entities` and `verified`.
  - Choropleth density scale uses the `DESIGN.md` palette (Obsidian slate for 0 -> Warm Copper/Bronze for 1-4 -> Minang Crimson for 5-19 -> Songket Gold for 20+ active entities), never generic neon blue/purple.
  - Selecting or hovering any region immediately updates an adjacent **Region Intelligence Panel** displaying all 8 entity counts, verified totals, live top profiles in that region, and a direct link to `/regions/[slug]`.
  - `/regions/[slug]` renders full V5/V12 editorial architecture with live 8-entity counters, filterable `<EsportCard>` directory, local tournaments, local news, and auth-aware CTAs.

## 2. Unified Card Photo Fill Law (0px Shrinkage, 100% Consistent Frame)
Every collector card across `apps/web` and `apps/admin` MUST render uploaded user photos/emblems at the **exact same proportion inside Zone 2**:
- **Zero Miniature Emblem Box:** Never trap `team` or `organizer` photos inside a tiny `82px`/`96px` `object-contain` box while `player`/`coach` photos fill Zone 2.
- **Absolute Full-Bleed Stage:** Zone 2 portrait bay uses a fixed proportional height (`h-[44%]` or locked flex stage with `relative min-w-0 min-h-0 overflow-hidden`) and `<img className="absolute inset-0 w-full h-full object-cover" />` (`object-top` for human portraits `player`/`coach`, `object-center` for emblems/venues `team`/`organizer`/`community`/`venue`/`campus`/`school`).
- **Locked Stage Across Special Cards:** Adding a Special Holographic Prestige ribbon in Zone 3 MUST NOT compress Zone 2 height; keep compact fixed heights so standard and special cards share identical portrait framing.
- **Unified Upload Cropper & WebP Compression:** Both `/onboarding` and `/me/edit` MUST route card photo uploads through the aspect-locked cropper + client-side WebP encoder (`>= 512px`, `<= 150 KB`) so small source files never render tiny or blurry and Supabase Storage holds 25x more users.

## 3. 100% Cross-Surface Special Holographic Card Propagation Law
Whenever an Admin grants `special_card_type` (`black_card`, `legends`, `pro`, `official`, `gold_esb`) + `special_card_label`, it MUST propagate to EVERY card, table, list, API, and revalidation path:
1. **Card Surfaces:** `/`, `/leaderboard` (Podium `<EsportCard>` + Standings badge), `/explore` (Grid + Quick Preview + Table badge + Rarity Sort priority), `/gallery`, `/players`..`/schools`, `/regions/[slug]`, `/[entity]/[slug]`, `/me/card` (owner + Co-Manager), `/me/edit` (live preview), `ShareCardModal`.
2. **Ecosystem & Directory Read Models:** `ratings.ts`, `directory/*`, `public-profiles.ts`, `managed-profiles.ts`, `relations.ts`, `social.ts`, `tournaments.ts`, `verify/[id]`, `CommandPalette.tsx`, `core/profile/*`.
3. **Admin & Instant Cache Busting:** Admin `/cards`, `/users`, `/users/[id]`, `/verification`, `AdminCardPreview.tsx`, and `/api/revalidate` revalidating `/`, `/leaderboard`, `/explore`, `/gallery`, and dynamic profile/region `[slug]` routes immediately.

## 4. Bulletproof Verification Evidence Upload Law
- **Extension Parsing:** Always extract extension cleanly via `name.includes(".") ? name.split(".").pop()!.toLowerCase() : ""` (NEVER use off-by-one bitwise slice that leaves a leading `.`).
- **Binary Magic-Byte Authority:** Validate real file headers (`FF D8 FF` JPEG, `89 50 4E 47` PNG, `RIFF....WEBP` WebP, `%PDF-` PDF) case-insensitively and accept common browser MIME aliases (`image/jpg`, `image/pjpeg`, `image/x-png`, empty mobile MIME).
- **Private Storage Path Parity:** `validateVerificationEvidence` MUST accept safe owner-scoped private paths (`${accountId}/${profileId}/${uuid}.${ext}`, no `..`, no leading `/`) matching Admin's `isSafeOwnerStoragePath`, and store both `path` and `url` keys for UU PDP 90-day retention & orphan cleanup.
- **Server Action Size Parity:** `next.config.ts` `serverActions.bodySizeLimit` MUST exceed the advertised evidence upload limit (`12mb` for `10MB` max files).

## 5. Strict Anti-Fraud EO Registration & Mandatory T&C Gate
- Every `organizer` registration MUST collect and validate (client + server Zod): Organization Name, Region, Legal/Org Type, Founded Year, Coverage Area, Focus Game, PIC Full Name, PIC Role, Official WhatsApp (PII-isolated into `profile_private`, NEVER in public `attributes`), Official Email (PII-isolated into `profile_private`), Operational Secretariat Address (PII-isolated), Official Social/Portfolio URL, and Event Experience Summary.
- Before entering the Admin Approval queue (`approval_status = 'pending_approval'`), applicants MUST read the full 6-clause **Syarat & Ketentuan Resmi Event Organizer ESPORT SUMBAR (`v12-eo-strict-2026`)** and check all mandatory anti-fraud / prize-pool / match-integrity / UU PDP consent acknowledgments (persisted to `profiles` + `consents`).
- Admin Tab 1 (`org_approval`) MUST provide a full **Tinjau Detail EO / Organisasi** drawer displaying all public attributes, private PIC contacts (`profile_private`), portfolio link, and exact T&C acceptance timestamp before Admin can approve or reject.

## 6. Auth-Aware Home & Navigation Law
- Never use `.maybeSingle()` when resolving a logged-in user's profile (`PGRST116` breaks multi-profile accounts); resolve via ordered `.limit(1)` or `getManagedProfilesForAccount()`.
- Pass explicit `authViewer` state (`isAuthenticated`, `primaryProfile`, `hasOrganizerProfile`, `managedProfilesCount`) to `HomePageClient` plus client session verification.
- **Zero Registration Noise for Registered Users:** Once authenticated with a profile, Home Hero, 4-Step Progress Strip, 8-Role Explorer, Closing Banner, and Region Detail MUST replace `/register` CTAs with personalized member actions (`Lihat Kartu Saya`, `Ajukan Verifikasi`, `Kelola Ekosistem`, `Buat / Ikuti Turnamen`). Logged-in users without a profile yet see `"Lanjutkan Buat Kartu ESPORT ID"` (`/onboarding`), never `"Buat Akun Baru"` (`/register`).
