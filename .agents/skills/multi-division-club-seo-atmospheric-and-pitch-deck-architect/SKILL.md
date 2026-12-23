---
name: multi-division-club-seo-atmospheric-and-pitch-deck-architect
description: "Multi-division esport club architecture (unlimited game divisions per team owner with independent Marawa cards, rosters, and ESBR ratings + strict same-game ecosystem enforcement), subtle atmospheric obsidian backdrop art direction with drop-shadow legibility, borderless flagship sponsor presentation, enterprise Indonesian SEO/JSON-LD, ethical-hacker defense-in-depth hardening, and visual executive PDF pitch deck production for ESPORT SUMBAR."
---

# Multi-Division Club, Atmospheric Art, SEO, Ethical Security & Pitch Deck Architect (ESPORT SUMBAR V15)

## 1. Multi-Division Esport Club Architecture & Strict Game-Match Integrity
Real esports clubs operate independent competitive squads per game (e.g., Club MLBB, Club Valorant, Club PUBG Mobile, Club Total Football Mobile):
- **Unlimited Divisions per Club (`team_group_id`):** Every division is a full `public.profiles` row (`entity_type = 'team'`) sharing a club `team_group_id UUID` (defaulting to the founding team's `id`). A team owner can create unlimited divisions across distinct active games (preventing only duplicate active divisions for the exact same `main_game_id` within one club).
- **100% Independent Artifacts per Division:**
  1. **Own Collector Card (`EsportCard`):** Unique `esport_id`, unique `slug`, division game badge (`MLBB`, `VAL`, `TF`, etc.), and own Special Hologram Card eligibility.
  2. **Own Roster (`entity_relations`):** Strictly enforces `game_match_required = TRUE` on `player:team:anggota` and `coach:team:pelatih`. Players only join team divisions matching their primary game!
  3. **Own Independent Rating (`profile_ratings`):** `recalculateTeamRating(divisionProfileId)` aggregates ONLY that division's active roster and division tournament matches. Ratings NEVER bleed or merge across divisions!
  4. **Zero-Confusion Division Switcher UI:** Team public pages (`/team/[slug]`), `/me/card`, `/me/ecosystem`, and `UserProfileDropdown` always show the division's game tag (`[MLBB]`, `[VAL]`, `[TF]`), let visitors switch cleanly between sibling divisions on `/team/[slug]`, and give club owners a 1-click **`+ Tambah Divisi Game`** modal pre-filled with club name, logo, region, and Co-Managers!
  5. **Clear Cross-Game Search Guidance:** If a player searches a club name in Ecosystem Hub that exists only in another game division, display a clear contextual note explaining which game division that club currently holds and that the club owner can add their game division in Team Dashboard.

## 2. Subtle Atmospheric Backdrops & Borderless Sponsor Presentation
- **Atmospheric Depth Without Noise:** Dark `#0B0C10` hero and masthead sections use curated dark-toned backdrop photography/illustrations rendered at subtle `opacity-[0.14]` to `opacity-[0.18]` underneath a multi-stop `#0B0C10` scrim gradient so background texture NEVER competes with foreground typography.
- **Small/Thin Text Legibility Law:** Eyebrow labels, breadcrumbs, metadata lines, and subtitles over backdrop containers carry a crisp subtle dark drop shadow (`drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]`) guaranteeing WCAG AA/AAA readability across every pixel.
- **Borderless Official Sponsor Bar:** Official Partner & Sponsor logos float cleanly directly on the dark obsidian band in crisp full color (`h-14 sm:h-16 md:h-[74px]`, ZERO boxes, ZERO background fills, ZERO card borders or outlines!).

## 3. Official Brand Channels, Minimalist Icon Footer & Enterprise SEO
- **Official Verified Channels:** Instagram `@esport.sumbar` (`https://instagram.com/esport.sumbar`), WhatsApp `089514236189` (`https://wa.me/6289514236189`), Email `esportssumbar@gmail.com` (`mailto:esportssumbar@gmail.com`). Zero dead/unowned YouTube channel links.
- **Minimalist Footer:** Compact executive footer with Brand Mark, concise mission line, icon-only accessible social/contact triggers (Instagram, WhatsApp, Email), compact link columns, and clean copyright/UU PDP notice.
- **Enterprise Technical SEO:** Dynamic `sitemap.ts` (all 19 regions, live games, published news, tournaments, public profiles), strict `robots.ts`, `metadataBase` + canonical URLs + OpenGraph/Twitter tags + JSON-LD (`Organization`, `WebSite` + `SearchAction`, `NewsArticle`/`VideoObject`, `SportsEvent`, `Person`/`SportsTeam`).

## 4. Ethical Hacker Defense-in-Depth Protocol
Before every major release, execute a full red-team audit across `apps/web` and `apps/admin`:
- Verify auth & ownership checks (`auth.uid()`, `getProfileManagerRole`, `requirePlatformAdmin({ fresh: true })`) on EVERY API route & Server Action (zero IDOR / privilege escalation).
- Verify strict input validation (Zod, UUID checks, SQL/PostgREST `.or()` filter injection escaping, SSRF allowlists, Excel formula-injection neutralization).
- Verify sliding-window rate limiting on auth/mutation/public write endpoints and strict security headers (`CSP`, `HSTS`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`).

## 5. Executive Visual Pitch Deck PDF Production
- Landscape 16:9 visual-first presentation (`<= 45` words per slide, strong visual hierarchy, real brand assets & platform illustrations, zero walls of text).
- Rendered cleanly to PDF (`docs/ESPORT_SUMBAR_Proposal_Presentasi_2026.pdf`) and visually inspected page-by-page before delivery to guarantee zero overlap, zero clipping, and print-ready aesthetics.
