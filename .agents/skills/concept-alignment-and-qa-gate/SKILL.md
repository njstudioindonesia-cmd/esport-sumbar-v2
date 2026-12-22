---
name: concept-alignment-and-qa-gate
description: >-
  Verifies that the implemented application strictly matches the approved product concept,
  DESIGN.md reference, UU PDP privacy mandates, antislop Delivery Gate, and automated
  build/type/test/contrast quality gates before release.
---

# Concept Alignment & Static QA Gate

Run this skill after implementation and BEFORE live browser E2E testing or deployment. A build cannot be called ready until every gate passes with recorded evidence.

## Gate 1: Concept & Requirement Traceability
Verify each locked product decision against actual source code:
1. **Identity & Privacy (UU PDP No. 27/2022)**:
   - Zero prompts or fields asking for NIK or KTP anywhere in web or admin.
   - Under-18 guardian consent validated strictly (including rejecting future birth dates) and stored properly.
   - Privacy toggles persist to DB and immediately affect public views.
2. **Terminology & Brand Discipline**:
   - Zero unauthorized/deprecated branding leaks (`PBESI` / `ESI` if single-owner V3 applies, no `"kartu kartu"` regex typos, single canonical domain and contact email across metadata, QR, PNG export, footer, and legal pages).
3. **Rarity vs Verification Separation**:
   - Frame material = Rarity (`rookie`, `contender`, `elite`, `legend` only — single canonical definition across tokens, card, badges, and FAQ).
   - Badge = Verification status (independent from frame; never downgraded by relation edits or fake-upgraded by client).
4. **7-Entity Ecosystem Completeness**:
   - Every allowed relation pair in `relation_rules` works for discovery, initiation (request or invite), inbox review, approval/rejection, dual-sided profile rendering, and card rendering.

## Gate 2: Security & Schema Verification
Run targeted static greps and code inspections:
- Verify zero unauthenticated Server Actions in `apps/admin/src/app/actions/*`.
- Verify zero hardcoded fallback secrets in `apps/web/src/lib/` or `apps/web/src/app/api/`.
- Verify zero `setTimeout` mock handlers in production forms/buttons (`PrivacySettingsModal`, `SharedProfileHeader`, `TeamProfileTemplate`, `contact/page.tsx`, `admin/settings/page.tsx`).
- Verify zero undefined CSS utility classes referenced in JSX.

## Gate 3: Contrast & Anti-Slop Delivery Gate
- Run `python .agents/skills/antislop-human/contrast-check.py` on all primary text, muted text, badge, and CTA button color pairs.
- Check all checklists in `.agents/skills/antislop/SKILL.md`, `antislop-ui`, `antislop-copywriting`, `antislop-human`, and `antislop-layoutmobile`.
- Verify zero em dashes (`—`) in UI copy.

## Gate 4: Automated Build, Type-Check & Test Suite
Run all verification commands in the monorepo root and require exit code `0`:
1. `npm run type-check -- --force`
2. `npm run test`
3. Build both `apps/web` and `apps/admin` cleanly (`npm run build`).

Record exact command outputs and pass counts. Never fabricate metrics or scores (R-36, R-40).
