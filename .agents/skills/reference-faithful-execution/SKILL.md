---
name: reference-faithful-execution
description: >-
  Executes UI, design system, and full-stack feature implementation strictly faithful
  to the approved DESIGN.md and visual reference model, eliminating multi-era CSS drift,
  zombie mobile/desktop duplicates, and fake UI stubs.
---

# Reference-Faithful Execution

Use this skill during implementation AFTER the design reference model (`DESIGN.md` + screen/flow specs) and technical plan are approved.

## Core Execution Mandates

### 1. Single Source of Truth for Design System
- `packages/design-tokens` + `apps/web/src/app/globals.css` (and `apps/admin/src/app/globals.css`) MUST share one canonical token set.
- For Tailwind CSS v4 + `next/font/google`, ALWAYS use `@theme inline` with distinct font variable names (for example `--font-barlow` and `--font-jakarta` on `<html>`, mapped inside `@theme inline { --font-display: var(--font-barlow), ...; }`). Never write cyclic `--font-sans: var(--font-sans)`.
- Never leave dead CSS classes referenced in JSX (`.glass-surface`, `--glass-bg-base`, `animate-in`, `display-skew`, `fill-currentColor`). Every class applied in JSX must exist in compiled CSS.
- Never allow `maximumScale: 1` or `userScalable: false` in viewport metadata.
- Set `cursor: pointer` on enabled interactive elements (`button`, `a[href]`, `select`, `summary`, `[role="button"]`) and `cursor: not-allowed` on disabled controls once in the CSS base layer.

### 2. Kill Dual-Tree Drift (One Unified Responsive Component)
- Do NOT maintain separate Desktop vs Mobile implementations of the same feature unless a specific view genuinely needs a specialized mobile pattern (and even then, share 100% of data hooks, filter options, validation schemas, and Server Actions).
- Mobile filter sheets MUST expose the exact same core filters/sorts as Desktop (entity type, game, region, verification status, rarity, sort).
- Delete obsolete/zombie components when replacing them so dead code never lingers or misleads future edits.
- Verify fluid behavior across ALL widths: 360px (small phone), 390px (modern phone), 768px (tablet), 1024px (small laptop), 1440px (desktop).

### 3. Zero Fake Interactions & Zero Mock Leaks
- Every button, modal, form, tab, and link MUST perform its real action against Supabase/API and reflect the real result or error.
- If a feature is intentionally out of scope for the current release, remove the button/link completely or hide it behind an explicit feature flag. Never ship a `setTimeout` fake success toast.
- Never show hardcoded fallback stats (`5/7 Aktif`, `88 OVR`, `120 + i*35` views, fake `"ATLET_SUMBAR"` hero cards linking to `/player/register`). Show honest empty states with a clear next action.

### 4. Signature Artifact First (`EsportCard`)
- `<EsportCard>` MUST be the canonical visual centerpiece wherever identities appear (Hero showcase of real verified/registered profiles, Explore directory, Entity profile pages, Wizard real-time preview, Share modal).
- Maintain strict `5:7` aspect ratio across all sizes (`sm`, `md`, `lg`, `fluid`).
- Use real `data.slug` for QR codes, render scannable QR sizes (`>= 72px` on card back), use real relation data for team/roster/member labels, and ban CSP-blocked third-party URLs (`unsplash.com`, `dicebear.com`) unless explicitly hosted locally or allowed by policy.

### 5. Backend & Database Discipline
- Always check `{ data, error }` on every Supabase call and surface meaningful Indonesian error messages.
- Enforce authorization and business invariants in SQL migrations / RLS / `SECURITY DEFINER` RPCs / Server Actions, never only in client UI.
- Revalidate exact target slugs (`/${entityType}/${slug}`, `/explore`, `/`) after mutations.
- Write clean, valid `audit_logs` rows using verified schema columns.
