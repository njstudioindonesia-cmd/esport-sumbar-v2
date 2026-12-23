---
name: luxury-editorial-ux-and-zero-bloat-social-newsroom
description: "Mathematical 0px-clipping safe-frame engineering for all 5 Admin-granted holographic prestige cards, commanding full-color official sponsor showcase bar, strict zero-duplicate-CTA information architecture across every screen, and zero-bloat Instagram Post/Reel + playable YouTube Video/Shorts editorial newsroom with SSRF-safe parsers and CSP allowlists."
---

# Luxury Editorial UX & Zero-Bloat Social Newsroom Architect (ESPORT SUMBAR V13)

## 1. Mathematical 0px-Clipping Special Hologram Card Safe-Frame Law
Every sculpted architectural silhouette (`black_card`, `legends`, `pro`, `official`, `gold_esb`) MUST look unmistakable while obeying strict geometric clearance on BOTH Front and Back faces across `sm`, `md`, `lg`, `mobile`, and `fluid`:
- **Bounded Outer Corner Notches (`viewBox 300x420`):** No corner bevel or stepped notch may cut inward past `x = 15` / `x = 285` or `y = 14` / `y = 406`. Inner SVG frame strokes MUST stay cleanly outside the interior safe rectangle `x: [16..284], y: [15..405]`.
- **Guaranteed Safe Interior Padding:** Special cards apply dedicated safe inset margins (`px-[22px] pt-[18px] pb-[18px]` on `md`/`lg`, `px-[18px] pt-[15px] pb-[15px]` on `sm`) inside the clipped chassis so `ESPORT SUMBAR`, `+ ATLET`, Tier Badge, Photo Stage, OVR Column, Nameplate, Prestige Ribbon, 4-Pillar Stats, ESPORT ID Serial, `Balik`/`Depan` Button, and Back-Face Quiet-Zone QR Code maintain `>= 6px` visual clearance from EVERY corner notch and inner border line.
- **1-to-1 Cross-App Parity:** `apps/web/src/components/card/EsportCard.tsx` and `apps/admin/src/components/SpecialHoloCardPreview.tsx` share identical path coordinates and safe-frame geometry.

## 2. Commanding Flagship Official Sponsor Showcase Law
Main website sponsors fund the ecosystem and MUST never be shrunk into dim `32px grayscale opacity-75` icons:
- **Full-Color Prestige Presentation:** Render sponsor logos in full authentic brand color by default (no forced `grayscale` or dim opacity).
- **Commanding Proportions:** Minimum `h-14 sm:h-16 md:h-[72px]` height and `max-w-[200px] sm:max-w-[260px]` width (`object-contain`) inside a generous, breathable obsidian showcase stage (`bg-white/[0.04]` subtle contrast cushion so both dark and light brand marks pop cleanly with accessible hover/focus borders).
- **Adaptive Stage:** Center 1–4 flagship sponsors prominently across the container so even a single Principal Sponsor looks monumental; activate smooth pausable marquee only when 5+ sponsors are active.

## 3. Zero-Duplicate-CTA Information Architecture Law
A premium interface respects user attention by giving every screen, bar, and section ONE clear path per destination:
- **Navbar Restraint:** When signed in, the account dropdown owns `/me/card`, `/me/edit`, `/me/ecosystem`, and `/me/verification`; never place a redundant `"Profil Saya"` pill right beside the account dropdown or repeat `"Pusat Notifikasi"` inside both the notification bell and the account dropdown.
- **Home Page Uniqueness:** Logged-in Hero carries at most 2 distinct CTAs (e.g., Public Profile + Turnamen/Verifikasi), never 4 overlapping profile links. Band 2A, Band 2B, Band 3, and Band 5 each advance a unique destination without repeating `/me/card`, `/tournaments`, `/register`, or `/onboarding` in the same or adjacent bands.
- **Empty States & Owner Bars:** Never duplicate a page Masthead CTA or Filter Reset button inside an empty state right below it; never repeat `/me/ecosystem`, `/me/venue`, `Bagikan`, or `Buat Turnamen` in both top control bars and hero/empty sections on the same viewport.

## 4. Zero-Bloat Instagram & Playable YouTube Social Newsroom Architecture
Eliminate heavy image/video storage bloat in `public.articles` by storing lightweight, validated external social pointers (~300 bytes text, 0 bytes Supabase Storage) alongside classic editorial articles:
- **3 First-Class News Modes (`media_type`):** `'article'` | `'instagram'` | `'youtube'`, backed by `external_media_url`, `embed_id`, and `embed_meta_jsonb` on `public.articles`.
- **Strict SSRF-Safe Parsing (`@esport-sumbar/domain`):**
  - **Instagram:** Allowlist `instagram.com` / `www.instagram.com` only; parse `/p/{code}`, `/reel/{code}`, `/tv/{code}` with strict shortcode regex (`^[A-Za-z0-9_-]{5,40}$`); strip tracking query params; render official `/embed/captioned/` inside a dark obsidian Marawa bezel with resilient fallback link for strict adblockers.
  - **YouTube:** Allowlist `youtube.com`, `www.youtube.com`, `m.youtube.com`, `youtu.be`; extract strict 11-char video ID (`^[A-Za-z0-9_-]{11}$`) across `watch`, `youtu.be`, `shorts`, `live`, `embed`; auto-fetch title/author/thumbnail via official free `https://www.youtube.com/oembed`; render **Privacy-Enhanced Facade Player (`youtube-nocookie.com/embed/{id}?autoplay=1&rel=0&modestbranding=1`)** supporting inline playback on web (both `16:9` Cinema and `9:16` Shorts) with zero initial iframe bloat (`R-40` LCP compliant).
- **Mandatory CSP & Image Allowlist:** Both `apps/web/next.config.ts` and `apps/admin/next.config.ts` MUST explicitly allow `frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://www.instagram.com https://instagram.com` and `img-src` for `https://i.ytimg.com`, `https://img.youtube.com`, `https://*.cdninstagram.com`, and `https://*.fbcdn.net`.
