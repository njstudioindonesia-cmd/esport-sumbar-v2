---
name: offensive-security-and-hardening-auditor
description: "Defensive red-team-mindset source code security audit and defense-in-depth hardening skill for Next.js 16 App Router + Supabase PostgreSQL + Storage (ESPORT SUMBAR). Covers auth/IDOR, RLS hardening, magic-byte file upload validation, XSS/SSRF/open-redirect protection, rate limiting, and admin privilege isolation."
---

# Offensive-Mindset Security Audit & Hardening System (ESPORT SUMBAR V6)

## Mission
Examine every line of server, client, storage, and SQL code with an adversarial mindset to find and eliminate vulnerabilities BEFORE deployment, implementing defense-in-depth safeguards that hold up even if one layer is misconfigured.

## 1. Non-Negotiable Security Audit Matrix

### A. Authentication, Authorization & IDOR Prevention
- **Server Actions & API Routes:** Every mutating Server Action or Route Handler MUST call `supabase.auth.getUser()` (never trust `getSession()` alone on the server and never trust client-supplied `accountId` or `userId`).
- **Ownership & Co-Manager Checks:** Any mutation targeting `profile_id`, `tournament_id`, or `venue_id` MUST verify that `auth.uid()` owns the profile or holds an active `co_manager` / `admin` role in `profile_managers` (or is a verified platform admin).
- **Admin Portal Isolation (`apps/admin`):** Every single Server Action and Route Handler in `apps/admin` MUST call `requirePlatformAdmin()` at line 1 before touching `createAdminClient()` (service role). Never rely solely on layout/middleware UI redirects.

### B. Supabase RLS & PostgreSQL Hardening
- **Zero `USING (true)` on Writes:** No public/authenticated `INSERT`, `UPDATE`, or `DELETE` policy may ever use `USING (true)` or omit `WITH CHECK`.
- **`SECURITY DEFINER` Hygiene:** Every `SECURITY DEFINER` Postgres function MUST declare `SET search_path = public, pg_temp` to block schema-shadowing privilege escalation.
- **Institutional Approval Gate Enforcement:** Profiles with `entity_type IN ('organizer', 'community', 'school', 'campus', 'venue')` cannot activate public tournament creation or venue booking until `approval_status = 'approved'` is granted by a platform admin.

### C. File Upload Hardening (Zero SVG XSS / MIME Spoofing / Path Traversal)
- **Strict Magic-Byte Verification:** Never trust `file.type` or filename extensions alone! Read the first 12 bytes of the uploaded `ArrayBuffer` on the server and verify exact binary signatures:
  - JPEG: `FF D8 FF`
  - PNG: `89 50 4E 47 0D 0A 1A 0A`
  - WebP: `52 49 46 46 .... 57 45 42 50`
- **Block Active Content:** Strictly reject `image/svg+xml`, HTML, JS, PDF (for avatar/cover/banner slots), and executable payloads.
- **UUID Path Isolation & Size Caps:** Generate server-side randomized paths (`{scope}/{ownerId}/{uuid}.{ext}`), never interpolate user filenames into storage paths. Enforce strict caps (Avatar/Logo `<= 2MB`, Cover/News/Banner `<= 4MB`).

### D. XSS, Open Redirect & SSRF Defenses
- **Strict URL Validator (`safeExternalUrl` & `safeInternalPath`):**
  - External links (Ad click URLs, Sponsor URLs, Social links, Google Maps links): MUST parse via `new URL()` with `protocol === 'https:'` (zero `javascript:`, `vbscript:`, `data:`, or internal RFC-1918 IP targets).
  - Post-login `next`/`redirect` parameters: MUST start with a single `/` and NOT `//` or `/\`.
- **Zero Raw HTML Injection:** Avoid `dangerouslySetInnerHTML` on any user- or admin-supplied text unless strictly static JSON-LD (`JSON.stringify` with `<` escaped as `\u003c`).
- **CSP & Security Headers:** Enforce `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, HSTS, and tight `Content-Security-Policy` on both `apps/web` and `apps/admin`.

### E. Abuse Prevention & Sliding-Window Rate Limiting
- Apply server-side rate limiting on high-value & public endpoints:
  - Ad tracking (`/api/ads/track`, `/api/banners/[id]/track`): max 30 events/min per IP + session dedup.
  - Contact & UGC Report forms: max 5 submissions/10 min per IP/account.
  - Venue bookings: max 5 bookings/15 min per account + max 3 active pending bookings per user.
  - Media uploads: max 15 uploads/10 min per account.
- Zero `SUPABASE_SERVICE_ROLE_KEY` ever imported or bundled into any `"use client"` module.
