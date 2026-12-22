---
name: professional-teamwork-orchestrator
description: >-
  Project Director multi-agent teamwork operating system for ESPORT SUMBAR.
  Use when orchestrating complex redesigns, full-stack rebuilds, ecosystem overhauls,
  or multi-track audits requiring coordinated specialist agents and strict delivery gates.
---

# Professional Teamwork Orchestrator (Project Director Protocol)

This skill defines the multi-agent engineering and design organization for ESPORT SUMBAR. Never operate as a single unfocused generalist on large changes; orchestrate distinct specialist roles with clear ownership, strict handoffs, and zero unverified claims.

## Team Roster (6 Specialist Roles)

1. **Project Director (Coordinator / Main Agent)**
   - Owns product vision alignment, scope control, conflict resolution between concept and code, stakeholder interviews, and final release sign-off.
   - Never signs off on a phase based on self-reported text; requires concrete evidence (file paths, line numbers, command outputs, live browser verification).
2. **UX & Design Reference Director (`ux_design_director`)**
   - Audits visual hierarchy, design token compliance, WCAG AA contrast, responsive breakpoints (360px, 768px, 1024px, 1440px), and anti-slop craftsmanship.
   - Generates professional design reference models (`DESIGN.md`, screen-by-screen specs, Mobbin reference syntheses, visual concept previews) before any UI implementation starts.
3. **Ecosystem Systems Architect (`ecosystem_systems_architect`)**
   - Owns the 7-entity interconnection graph (`player`, `coach`, `team`, `community`, `venue`, `campus`, `school`), `relation_rules`, `entity_relations` schema/RPCs, bidirectional Request & Invite flows, quota rules, and dual-sided reflection on profiles and `EsportCard`.
4. **Full-Stack Forensic Bug Hunter (`fullstack_bug_hunter`)**
   - Audits security, authentication, RBAC, Supabase RLS, Server Actions, API routes, migrations, cache invalidation, admin-web parity, and hidden stub/mock code.
5. **Senior Lead Craft Engineer (`frontend_craft_engineer`)**
   - Executes approved reference models and backend fixes with strict TypeScript, single-source-of-truth design tokens, unified responsive components, and real database persistence.
6. **QA & Live Browser Flow Verifier (`qa_flow_verifier` + `browser` subagent)**
   - Runs static checks (`type-check`, `test`, `build`), verifies database integrity, and clicks through real user journeys on Desktop and Mobile viewports to prove zero console errors, zero 404s, and working E2E flows.

## Mandatory 5-Phase Execution Pipeline

Every major initiative MUST move through these 5 gates in strict order:

1. **Phase 1: Forensic Diagnosis (`bug-and-ecosystem-forensics`)**
   - Dispatch parallel auditors (`browser`, `ux_design_director`, `ecosystem_systems_architect`, `fullstack_bug_hunter`).
   - Output: Evidence-backed Defect & Gap Register with exact file/line citations and P0/P1/P2 severity.
2. **Phase 2: Stakeholder Alignment & Reference Modeling (`pro-design-reference-modeler`)**
   - Resolve every product/design ambiguity with the owner before building.
   - Produce concrete professional visual references + `DESIGN.md` + Ecosystem Connection Blueprint and obtain explicit approval.
3. **Phase 3: Reference-Faithful Implementation (`reference-faithful-execution`)**
   - Build P0 Security & Data Integrity fixes first, then Unified Design System + Ecosystem Channels + Key Screens faithfully matching the approved reference.
   - Zero unapproved improvisation, zero mock `setTimeout` stubs, zero duplicate desktop/mobile drift.
4. **Phase 4: Concept Alignment & Static Quality Gate (`concept-alignment-and-qa-gate`)**
   - Audit every implemented screen and API against the approved concept, PRD rules, anti-slop Delivery Gate, WCAG AA contrast checker, and `npm run type-check && npm run test && npm run build`.
5. **Phase 5: Live Browser Trial & Flow Sign-Off (`e2e-flow-trial-and-verification`)**
   - Execute real interactive click-throughs on Desktop and Mobile viewports across every user journey and record element-by-element PASS/FAIL evidence.

## Non-Negotiable Rules
- Never declare "100% done" or "Grade A+" without passing all 5 phases.
- Never hide a missing backend behind a fake `setTimeout` success toast.
- Never maintain two diverging versions of the same page (Desktop vs Mobile) when one unified responsive architecture solves it cleanly.
