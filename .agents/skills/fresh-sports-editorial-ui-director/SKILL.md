---
name: fresh-sports-editorial-ui-director
description: Creative UI/UX direction skill for breaking stiff, plain, boxy layouts into a fresh, breathable, dynamic Esports Arena interface (Dynamic Esports Arena + Floating Frosted Docks). Enforces context-matched page/container backgrounds, dynamic top hotbar & mobile bottom dock ergonomics, crisp hierarchy, and zero AI slop.
---

# Fresh Sports Editorial UI Director (V4 — Dynamic Esports Arena)

## 1. Diagnosis of "Stiff & Plain" Anti-Patterns to Eliminate
- **Flat lifeless void**: Identical flat dark rectangles stacked on a dead solid background with zero spatial depth or atmospheric lighting.
- **Boxy static bars**: Full-bleed monotonous header strips and cramped unstyled bottom bars without clear active feedback or tactile hierarchy.
- **Monotonous card containers**: Repeating the exact same uniform border box for heroes, filters, tournaments, leaderboards, and profiles.

## 2. The Fresh Dynamic Esports Arena Visual System
Balance **fresh energy & sports-broadcast prestige** with **simple, clean, readable professionalism**:
- **Deep Space Ink Canvas (`#060814`)** layered with **purposeful, page-contextual atmospheric backdrops** (NEVER chaotic rainbow blobs, ALWAYS controlled architectural lighting):
  - **Home (Stadium Spotlight Stage)**: Subtle radial crimson-gold stadium crown glow from top-center + fine angled architectural pitch lines fading smoothly into `#060814`.
  - **Explore & Directories (Discovery Horizon)**: Crisp top indigo-cyan atmospheric mist (`rgba(56,189,248,0.06)` + `rgba(217,17,71,0.06)`) with subtle dot-matrix telemetry grid at top edge only.
  - **Tournaments & EO Arena (Championship Stage)**: Warm metallic gold + deep crimson broadcast spotlight beam with fine hexagonal/bracket geometric texture at low opacity (`0.04`).
  - **Leaderboard & Rating Rules (Analytics Command)**: Precision slate-blue & gold tactical grid horizon highlighting top podium cards with tier-tinted light cones.
  - **Public Profiles (Card Studio Showcase)**: Dynamic studio rim-light halo behind the EA FC card strictly tinted to the entity's actual tier (`Bronze`, `Silver`, `Gold 24K`, or `Legend Prism`)!
- **Elevated Container Hierarchy (Not Plain Boxes!)**:
  - Primary containers use subtle top-edge specular hairline (`border-white/[0.09]` + `before:top-rim-highlight`), gentle vertical surface depth (`bg-gradient-to-b from-[#11162B]/90 to-[#0B0E1D]/95`), and generous breathing room (`p-6` to `p-8`, rounded-2xl / rounded-3xl).
  - Active/Featured containers (Tournament cards, Top 3 Podium, Hero showcase) feature clean accent edge indicators and subtle lift on hover (`hover:-translate-y-0.5`).

## 3. Dynamic Top Hotbar & Floating Mobile Bottom Dock
- **Desktop Top Hotbar (`Navbar.tsx`)**:
  - Floating architectural pill bar (`sticky top-3 z-50 mx-auto max-w-7xl px-3 sm:px-5`) inside a sleek frosted-obsidian capsule (`rounded-2xl bg-[#0B0F22]/82 backdrop-blur-xl border border-white/10 shadow-[0_12px_36px_rgba(0,0,0,0.45)]`).
  - Center navigation rail with **clear sliding active pill background** (`Beranda`, `Jelajah`, `Turnamen`, `Peringkat`, `Berita`) so the user always knows where they are at a glance.
  - Right command zone: compact interactive Search pill (`Cari... Ctrl+K`), dynamic primary CTA (`+ Buat Event` or `Buat Kartu`), Notification bell with live badge, and Profile/Switcher avatar pill.
- **Mobile Bottom Bar (`MobileBottomNav.tsx`, `< 1024px`)**:
  - Floating elevated pill dock (`fixed bottom-3 inset-x-3 z-50 rounded-2xl bg-[#0C1024]/92 backdrop-blur-xl border border-white/12 shadow-[0_16px_40px_rgba(0,0,0,0.65)]`) with safe-area bottom spacing.
  - 5 super clear, balanced touch targets (`min-h-[52px]`): `Beranda`, `Jelajah`, `Turnamen`, `Peringkat`, `Profil` (or `Masuk`).
  - Active item gets a crisp glowing crimson/gold capsule highlight + active top accent dot + high-contrast white label (`11px-12px font-semibold`), while inactive items sit cleanly in `#94A3B8` (never dim unreadable gray!).

## 4. Craft & Antislop Guardrails
- Keep copy sharp, direct, Indonesian, zero em dashes, zero generic filler phrases.
- Maintain WCAG AA contrast (`>= 4.5:1`) on every text surface over atmospheric backgrounds (always pair subtle gradients with dark backing surfaces behind body copy).
- Respect `prefers-reduced-motion: reduce` for hover lifts, active pill transitions, and 3D card tilt.
- Mobile-first reflow: ZERO horizontal overflow (`scrollWidth <= innerWidth`) at `390px`, `768px`, and `1440px`.
