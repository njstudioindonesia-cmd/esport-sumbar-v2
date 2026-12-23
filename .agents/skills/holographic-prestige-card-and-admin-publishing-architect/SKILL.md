---
name: holographic-prestige-card-and-admin-publishing-architect
description: "Bespoke 5-tier Admin-granted holographic prestige card system (Black Card > Legends > Pro > Official > Gold Esport Sumbar), tamper-proof DB governance, and direct Admin Official Event publishing architecture for ESPORT SUMBAR."
---

# Holographic Prestige Card & Admin Event Publishing Architect (ESPORT SUMBAR V10)

## Mission
Deliver collector-grade, unmistakable **5-tier Holographic Prestige Cards** exclusively awarded by Platform Administrators, alongside direct **Admin Official Tournament Publishing**, with zero visual clipping, 60fps GPU-composited foil motion, and zero inflation of pure match-based Player OVR.

## 1. Five-Tier Admin-Granted Holographic Card Hierarchy (Highest -> Lowest)

| Rank | Code (`special_card_type`) | Official Display Name | Bespoke Architectural Silhouette (0px Clipping) | Holographic Foil & Material Signature |
| :--- | :--- | :--- | :--- | :--- |
| **#1 (Highest)** | `black_card` | **BLACK CARD** | Sovereign Obsidian Crown Monolith (top center crown notch + dual side micro-notches) | Void forged-carbon obsidian (`#050507`) + dark iridescent oil-slick prism foil (`crimson -> gold -> cyan -> violet`) |
| **#2** | `legends` | **LEGENDS** | Mythic Twin-Peak Bagonjong Apex Monolith (elevated crest peaks + winged chamfered shoulders) | Royal obsidian-violet chassis (`#110922`) + molten gold-magenta aurora prism diffraction sheen |
| **#3** | `pro` | **PRO** | Kinetic Aero-Blade Tournament Chassis (45-deg aerodynamic speed bevels + twin crimson side rails) | Gunmetal carbon-navy (`#0C1322`) + electric crimson-cobalt metallic rim + diagonal holographic laser beams |
| **#4** | `official` | **OFFICIAL** | Ceremonial Marawa Credential Monolith (vertical Black/Crimson/Gold heritage ribbon + Bagonjong authenticity seal) | Anodized dark platinum-slate (`#151822`) + security passport authenticity prism wave |
| **#5** | `gold_esb` | **GOLD ESPORT SUMBAR** | 24K Songket Bullion Monolith (stepped championship corners + Songket diamond corner filigree) | Deep anodized obsidian-gold (`#231906`) + 24K champagne-gold bullion frame + warm prismatic gold shimmer |

## 2. Strict Governance & Purity Laws
1. **Admin-Only Authority (Zero User Tampering):**
   - Only `platform_admin` (via `requirePlatformAdmin({ fresh: true })` + `service_role` Server Actions) may grant, switch, label, or revoke `special_card_type` and `special_card_label`.
   - `protect_profile_system_columns()` Postgres trigger MUST reject any non-`service_role` mutation of `special_card_type`, `special_card_label`, `special_card_granted_by`, and `special_card_granted_at`.
2. **Zero OVR Inflation:**
   - Granting a Special Holographic Card upgrades ONLY the player's visual card architecture, holographic foil, prestige tier badge, and optional Admin prestige label (e.g., `"MVP Sumbar 2026"`, `"Pro Invited"`, `"Official Ambassador"`).
   - The player's numeric **OVR** remains 100% pure and governed solely by match performance (`ESBR Rating Engine V2`).
3. **60fps GPU-Only Hologram Craft:**
   - Pointer/tilt-reactive diffraction uses Framer Motion `useMotionValue` + `useSpring` + `useMotionTemplate` (zero React state re-renders on `mousemove`, zero layout thrash).
   - Ambient holographic sheen animation strictly honors `prefers-reduced-motion: reduce`.
   - Front & Back faces share identical bespoke outer geometry with a 100% rectangular interior safe frame and unclipped `#FFFFFF` quiet-zone QR code.
4. **Recipient Notification & Instant Sync:**
   - Every Admin card grant writes an `audit_logs` entry, inserts an in-app notification in `notifications_queue` pointing directly to `/me/card?profile=<id>`, and triggers cross-app cache revalidation across `/`, `/leaderboard`, `/explore`, `/gallery`, `/regions/[slug]`, and dynamic profile `[slug]` pages.
5. **100% Cross-Surface Propagation & Uniform Photo Fill (V12 Upgrade):**
   - `special_card_type`, `special_card_label`, and `special_card_granted_at` MUST be selected and mapped in EVERY public and admin read model (`ratings.ts` / `/leaderboard` podium & standings, `gallery`, `directory/*`, `public-profiles.ts`, `managed-profiles.ts` including Co-Managers, `relations.ts`, `social.ts`, `tournaments.ts`, `/verify/[id]`, `CommandPalette`, `/me/edit`, and Admin `/users` + `/verification`).
   - Zone 2 portrait bay MUST maintain identical full-bleed `absolute inset-0 object-cover` framing across all 8 entities and across both standard and holographic cards (Special Card prestige ribbons must never compress Zone 2 height).

## 3. Admin Direct Official Event Creation & Publishing
- Platform Admin can directly create, classify, upload posters for, and publish tournaments from `/tournaments` in `apps/admin`.
- Defaults to an auto-provisioned **`ESPORT SUMBAR Official`** organizer profile (`entity_type = 'organizer'`, `approval_status = 'approved'`, `verification_status = 'verified'`) while optionally letting Admin publish on behalf of any approved EO profile.
- All `datetime-local` inputs from Indonesian Admin browsers MUST convert WIB (`Asia/Jakarta`, `+07:00`) cleanly to UTC ISO before storing in `TIMESTAMPTZ` columns.
