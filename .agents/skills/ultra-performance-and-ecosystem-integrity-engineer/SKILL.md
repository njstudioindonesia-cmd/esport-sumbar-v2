---
name: ultra-performance-and-ecosystem-integrity-engineer
description: Sub-150ms Next.js 16 + Supabase Edge/Serverless performance engineering, bulletproof media uploads, and 8-entity ecosystem integrity verification for ESPORT SUMBAR (apps/web + apps/admin).
---

# Ultra-Performance & Ecosystem Integrity Engineer (ESPORT SUMBAR)

High-rigor engineering protocol eliminating slow roundtrips, broken cross-app ecosystem pipelines, media upload 413/RLS failures, and silent card/relation dropouts across `apps/web`, `apps/admin`, `packages/domain`, and Supabase (`ap-southeast-1`).

---

## 1. Sub-150ms Latency & Zero-Waterfall Architecture

### A. Middleware Discipline (`apps/web` & `apps/admin`)
1. **Zero Auth HTTP on Public Web Routes:**
   - `apps/web/src/middleware.ts` MUST NEVER call `supabase.auth.getUser()` on public routes (`/`, `/explore`, `/tournaments`, `/leaderboard`, `/news`, `/player/*`, `/team/*`, `/community/*`, `/venue/*`, `/organizer/*`, `/rating-rules`, `/about`, `/verify`).
   - Handle `/admin/*` redirects BEFORE initializing any Supabase client.
   - Only invoke Supabase Auth inside `if (isProtected)` (`/dashboard`, `/me`, `/onboarding`), and short-circuit immediately to `/login` when no `sb-*-auth-token` cookie is present.
2. **Region Colocation (`sin1`):**
   - Both `apps/web/vercel.json` and `apps/admin/vercel.json` MUST pin `"regions": ["sin1"]` to colocate Vercel Functions in Singapore alongside Supabase `ap-southeast-1`.
3. **Cryptographic Edge-to-Action Auth Reuse in `apps/admin`:**
   - `apps/admin/src/middleware.ts` verifies the Supabase session and `platform_admins` status once, then sets a short-lived (60s), `HttpOnly`, `SameSite=Lax`, `Secure` (prod) HMAC-SHA256 cookie (`esb_adm_v`) containing `userId|email|exp`.
   - `requirePlatformAdmin({ fresh?: boolean })` verifies that HMAC cookie locally in `< 0.2ms` (0 remote Auth HTTP calls) for **read-only Server Actions**.
   - **All mutations** (approve, reject, suspend, delete, create, publish, update) MUST pass `{ fresh: true }` to perform live `supabase.auth.getUser()` + `platform_admins` DB verification.
   - Sign-out immediately expires and clears `esb_adm_v`.

### B. Query, Render & Navigation Hygiene
1. **Parallel Everything:** Never `await` independent Supabase queries sequentially; always group with `Promise.all(...)`.
2. **Disable Prefetch Storms:** Dense navigation sidebars (`AdminShell`) and directory grids set `prefetch={false}` on non-primary links so hovering/loading never fires 15 parallel RSC fetches.
3. **Cache Warm Reads:**
   - Public pages use `revalidate` (e.g. `60`–`180s`) or targeted `unstable_cache` with on-demand `revalidatePath` / `revalidateTag` on mutations.
   - Admin client tables use lightweight in-memory SWR cache (`admin-swr.ts`) with instant stale render + background refresh and invalidation on mutations.
4. **Zero Blocking Shell Fetches:** Sidebar notification badge counts load asynchronously without blocking page paint.

---

## 2. 8-Entity Ecosystem Integrity Matrix

Every user action in `apps/web` MUST materialize visibly in the right target surface without silent drops:

| Source Action (`apps/web`) | Persistence Target | Mandatory Downstream Surface |
|---|---|---|
| Player joins Team (`entity_relations` `anggota`, `active`) | `entity_relations` | Player `EsportCard` front emblem badge + back `AFILIASI` shows Team **logo + name** across `/`, `/explore`, `/player/[slug]`, `/me/card`, `/me`, `/dashboard` |
| Player joins Community (`entity_relations` `anggota`/`naungan`, `active`) | `entity_relations` | Player `EsportCard` front emblem badge + back `AFILIASI` shows Community **logo + name** alongside Team |
| EO / Venue / Community / School / Campus submits registration | `profiles.approval_status = 'pending_approval'` | Admin Dashboard **Persetujuan Organisasi / EO / Venue** actionable strip + Admin Sidebar live badge counter + `/verification` auto-focuses `org_approval` tab when pending orgs exist |
| Approved EO creates Tournament requesting Rated Tier (`tier_1`..`tier_4`) | `tournaments.rating_approval_status = 'pending_admin'` (unless Gold-verified Tier 3/4 auto-approved) | Admin `/tournaments` **Menunggu Pengesahan** queue + Admin Dashboard + Admin Sidebar live counter; NEVER silently downgrade requested rated tier to `unrated`/`not_applicable` |
| Admin approves Org / Tournament / Badge / News | `profiles` / `tournaments` / `news_articles` | Cross-app `revalidatePublicWeb()` webhook updates public web immediately |
| Match / Tournament finalized | `player_rating_states`, `rating_history`, `profiles.rating_ovr` | 4-pillar formula (`MEC 40% / PRF 30% / MAC 20% / MNT 10%`) updates Player -> Connected Team -> Connected Coach OVR automatically |

---

## 3. Bulletproof Media Upload Architecture

1. **Server Action Body Size Ceiling:**
   - Both `apps/web/next.config.ts` and `apps/admin/next.config.ts` MUST declare:
     ```ts
     experimental: { serverActions: { bodySizeLimit: "8mb" } }
     ```
   - Never rely on Next.js's default 1 MB limit, which causes opaque HTTP 413 errors on mobile camera photos.
2. **Client-Side Canvas WebP Compression First:**
   - Every browser upload entry (`ImageCropperModal`, `ProfileEditStudio`, `CreateTournamentForm`, verification proofs) compresses images client-side via `compressImageFileForUpload()` to WebP (`<= 640px` avatar ~50–90 KB, `<= 1440px` cover/banner ~140–250 KB) before transmitting to Server Actions.
3. **Authenticated Admin-Client Storage Write + Sharp Fallback:**
   - Server Actions ALWAYS verify `supabase.auth.getUser()` + `getProfileManagerRole()` + magic-byte MIME validation FIRST.
   - Once authorized, perform the Storage `.upload()` using `createAdminClient()` to prevent transient user-JWT / Storage RLS rejections while enforcing deterministic bucket/path isolation (`<profileId>/<kind>-<ts>.webp`).
   - Wrap `sharp` optimization in a graceful try/catch fallback to validated source bytes so no valid image upload can fail due to codec edge cases.
   - Skip profile UUID quota queries when `profileId === "draft"` during onboarding.
   - Persist full HTTPS `publicUrl` into BOTH `avatar_url` and `avatar_path` (and `cover_url` / `cover_path`).

---

## 4. Mandatory Delivery Verification Checklist

Before declaring any performance or ecosystem task complete:
1. Run `npm run type-check -- --force`, `npm run test`, `npm run build`, and `cd apps/admin && npx next build`.
2. Verify zero `supabase.auth.getUser()` calls on public web middleware paths.
3. Verify live production `x-vercel-id` confirms `sin1` on both apps and TTFB is fast.
4. Verify live Player card renders connected Team & Community logos without 1px clipping.
5. Verify pending EO / Venue orgs and rated tournament submissions surface immediately on Admin Dashboard + Sidebar badges + Verification/Tournaments pages.
