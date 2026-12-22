---
name: bug-and-ecosystem-forensics
description: >-
  Deep forensic audit skill for diagnosing bugs, security/auth/RLS holes, schema drift,
  dead routes, mock leaks, and broken 7-entity ecosystem connection channels across
  apps/web, apps/admin, packages/*, and Supabase migrations.
---

# Bug & Ecosystem Channel Forensics

Use this skill whenever diagnosing why a feature, route, database flow, admin operation, or entity-to-entity connection is failing or behaving unexpectedly.

## Part A: End-to-End Ecosystem Channel Trace

For every pair of entities among the 7 pillars (`player`, `coach`, `team`, `community`, `venue`, `campus`, `school`), trace the complete 8-hop chain without skipping a single hop:

1. **Discovery**: Can User A find Entity B via `/explore`, entity directory, or search? Do filters and query params (`?region=`, `?entity=`, `?game=`) actually apply?
2. **Initiation UI**: When User A opens Entity B's public profile (or their own Ecosystem hub), is there a real, visible action button (Request to Join OR Invite) wired to a real Server Action or API? Verify zero `setTimeout` mock handlers.
3. **Rule Validation**: Trace the Server Action / RPC against live `public.relation_rules`. Check:
   - Bidirectional support (`initiated_by_profile_id` vs canonical `source_profile_id` / `target_profile_id`).
   - Source AND target active quotas (`max_active_limit`, `target_max_active_limit`) enforced atomically at BOTH request and approval time (prevent TOCTOU bypass).
   - `game_match_required` enforcement.
   - Re-connection after `ended` / `rejected` / `cancelled` (ensure partial unique index `WHERE status IN ('pending', 'active')`, never a full-table `UNIQUE` constraint).
4. **Notification & Inbox**: Does the recipient see the pending request/invite in a mounted UI inbox and notification panel? Verify payload field alignment (`body` vs `content`, `id` vs `notificationId`).
5. **Approval / Rejection / Termination**: Does accepting/rejecting/cancelling/ending persist to `entity_relations`, write valid `audit_logs` columns, preserve `elite`/`legend` rarity tiers (never hardcode `validatedAchievementsCount: 0`), and revalidate BOTH public profile slugs + `/explore`?
6. **Dual-Sided Public Profile Display**: Trace `getPublicProfileRelations()` -> snake_case to camelCase normalization -> `ProfileEcosystemSection` -> all 7 entity profile templates. Verify BOTH sides render active links and accurate counts.
7. **Card Reflection (`EsportCard`)**: Verify `apps/web/src/lib/cards/mapping.ts` and `EsportCard.tsx` reflect real active relations (real team name on player/coach card, real active roster count on team card, zero hardcoded `5/7` or `"Free Agent"` overrides).
8. **Admin Rules Sync**: Verify `apps/admin/src/app/relation-rules` reads and updates the live `public.relation_rules` table, not a hardcoded static array.

## Part B: Full-Stack Bug, Security & Schema Audit Checklist

Run these checks systematically across `apps/web`, `apps/admin`, `packages/*`, and `supabase/migrations/*`:

1. **Auth & RBAC Boundary Check**
   - Verify `apps/admin` has middleware + layout auth + per-Server-Action `verifyPlatformAdmin()` session & role verification before touching `createAdminClient()`.
   - Verify no `apps/web` Server Action or API route trusts client parameters or hardcodes `platform_admin` for regular authenticated users.
   - Verify `/auth/callback` never overwrites an existing admin's `accounts.role` back to `"user"`.
   - Verify no hardcoded fallback JWT/service/revalidation secrets exist in source code.
2. **Supabase RLS & Column Protection Check**
   - Verify EVERY table in `supabase/migrations/` (including `outbox_events`, `profiles_archived`) has `ENABLE ROW LEVEL SECURITY` and explicit policies.
   - Verify authenticated users CANNOT directly `UPDATE` protected `profiles` columns (`verification_status`, `verified_at`, `verified_badge_no`, `rarity_tier`, `completeness_score`) via REST API.
3. **Schema-to-Code Column Alignment Check**
   - Compare every `.select()`, `.insert()`, `.update()`, and `.rpc()` call against `supabase/migrations/*.sql` and `database.types.ts`.
   - Flag every ignored `{ error }` return value from Supabase queries.
4. **Cache & State Integrity Check**
   - Flag any process-local in-memory `Map` cache (`directoryProjections`, `inMemory*`) used in serverless routes that causes stale data, zero-count cold starts, or multi-container drift.
   - Verify every `revalidatePath()` uses the actual route slug (never UUID when the route expects slug).
5. **Route & Stub Audit**
   - List every route in `apps/web/src/app` and `apps/admin/src/app` and classify as Real DB / Partial / Stub / Broken-404.
   - Verify middleware `protectedUserRoutes` never accidentally blocks public pages (such as `/verification-standard` or `/ecosystem`).
   - Verify CSP headers in `next.config.ts` do not block legitimate image domains used by CMS/news/cards.

## Output Format

Produce a Forensic Defect Register grouped by Severity (`P0 Critical`, `P1 High`, `P2 Medium`) where EVERY item contains:
- Exact file path and line numbers
- Reproduction steps or execution trace
- Root cause
- Concrete fix specification
