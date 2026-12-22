---
name: anti-box-editorial-motion-director
description: "Anti-box editorial art direction, multi-tonal canvas architecture, and lightweight 60fps GPU motion choreography for ESPORT SUMBAR. Eliminates monotonous flat navy pages, nested box-in-box cards, empty void layouts, and stiff static UI while preserving full accessibility and mobile speed."
---

# Anti-Box Editorial & Lightweight Motion Director (ESPORT SUMBAR V5)

## Mission
Destroy the "monotonous dark navy + box inside box + stiff empty void" AI-template syndrome across EVERY page of ESPORT SUMBAR. Replace it with rich **multi-tonal sports editorial architecture**, open hairline typography, purposeful spatial rhythm, and featherweight 60fps GPU motion that feels alive, effortless, and accessible to everyone.

## 1. Multi-Tonal Editorial Canvas System (Kill Flat Navy Monotony!)
Never paint an entire site in flat `#060814` navy. Use **intentional architectural tonal alternation** built from a restrained, high-craft palette (3 core architectural neutrals + 1 brand Crimson + institutional Championship Gold):

| Surface Band | Background Hex | Primary Ink | Secondary Ink | Hairline Rule | Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Arena Obsidian (Dark)** | `#0B0C10` (rich warm carbon, NOT cold AI navy!) | `#F7F6F2` | `#A8ABB6` | `rgba(255,255,255,0.10)` | Hero Stage, Collector Card Showcases, Live Tournaments, Dark Editorial Headers |
| **Graphite Stage (Elevated Dark)** | `#14161D` | `#F7F6F2` | `#B2B5C0` | `rgba(255,255,255,0.12)` | Interactive Control Rails, Leaderboard Spotlight Band, Footer Anchor |
| **Editorial Stone (Warm Light)** | `#F3F0E8` | `#111216` | `#4E5260` | `rgba(17,18,22,0.13)` | Guided 4-Step Flow, 8-Entity Role Explorer, Rating Rules, About, FAQ, Editorial Articles |
| **Pure Chalk (Crisp Light)** | `#FAF9F5` | `#111216` | `#4E5260` | `rgba(17,18,22,0.11)` | High-clarity comparison tables, clean onboarding/document reading bands |
| **Marawa Crimson (Brand Accent)** | `#D91147` (hover `#B80D3B`) | `#FFFFFF` | — | — | Primary CTAs, Active Underline Indicators, Brand Accent Moments ONLY |
| **Championship Gold (Authority)** | `#D8A93A` (dark bg) / `#9A7010` (light bg) | — | — | — | Verified Seal, Top-1 Rank, Elite/Legend Tier Accents ONLY |

*Why this works:* Alternating Arena Obsidian (`#0B0C10`) with Editorial Warm Stone (`#F3F0E8`) creates immediate visual drama, editorial credibility, high scannability, and zero "kosong melompong" navy fatigue. Every text-background pair exceeds WCAG AA (`>= 7:1` on primary ink, `>= 4.8:1` on secondary ink).

## 2. Strict Anti-Box / Zero Box-in-Box Law
Every component must pass the **Zero Nested-Box Audit**:
1. **NO Box Inside Box:** Never place a bordered rounded card inside another bordered rounded container (`rounded-2xl border` inside `rounded-3xl border` is strictly FORBIDDEN!).
2. **Replace Generic Box Grids with Editorial Primitives:**
   - **Hairline Lists & Schedule Rows:** Tournaments, Leaderboard rows, News lists, and FAQ accordions use open full-width rows separated by `1px` horizontal hairlines (`border-b`) with subtle hover tint wash (`hover:bg-black/[0.03]` on light, `hover:bg-white/[0.03]` on dark) and crisp right-aligned actions.
   - **Divided Metric Strips:** Live platform statistics sit directly on the canvas separated by thin `1px` vertical dividers (`divide-x`), NEVER wrapped in 4 separate floating rounded tiles!
   - **Open Asymmetric Editorial Splits:** Pair a sticky large-display editorial heading column (4–5 cols) with an open interactive list/stage (7–8 cols) with zero enclosing card wrapper.
   - **Underline Architectural Tabs:** Filter tabs and role switchers sit on a crisp `1px` bottom rule with a sliding Crimson indicator bar (`layoutId`), NOT rounded pill buttons trapped inside a rounded pill container!
   - **Bespoke Physical Cards Stand Alone:** The ONLY tactile elevated objects on the page should be actual physical **ESPORT ID Collector Cards**, so they command 100% visual focus instead of competing against 20 generic UI boxes!

## 3. Expressive Button & Control System (Cohesive & Tactile)
- **Primary Architectural CTA:** Solid `#D91147` fill, sharp controlled radius (`8px`, NOT pill-everything), bold tracking, crisp tactile press (`active:scale-[0.98]`), subtle bottom highlight, `min-h-[46px]`. On light surfaces or dark surfaces, WCAG AA contrast `>= 5.1:1`.
- **Secondary Editorial Button:** Transparent canvas with crisp `1.5px` high-contrast border (`border-[#111216]/30` on light, `border-white/25` on dark), fills smoothly on hover (`hover:bg-[#111216] hover:text-[#FAF9F5]` on light; `hover:bg-white hover:text-[#0B0C10]` on dark).
- **Editorial Inline Action Link:** Text + animated hairline underline sweep + subtle directional shift only where navigating (`min-h-[44px]` touch zone).
- **Navigation Bar (Top Hotbar & Mobile Bottom Dock):**
  - **Desktop Top Bar:** Full-width architectural editorial bar (clean translucent backdrop blur ONLY on scroll — respects `antislop` R-10 glass dose cap!), razor-thin `3px` Marawa tri-tone hairline at the very top viewport edge, clean borderless text navigation links with animated bottom underline indicator (NO box-inside-box nav track!), compact Search icon, and crisp primary CTA.
  - **Mobile Bottom Dock:** Sleek edge-anchored or low-profile floating architectural bar (`bg-[#111218]/95`, clean top `1px` hairline, crisp top active indicator bar, 5 thumb-friendly `>= 48px` items, zero heavy neon box clutter).

## 4. Lightweight 60fps GPU Motion Choreography (`ENERGY 3 / RHYTHM 3 / MOTION 2`)
Motion gives the site life and weight without hurting Core Web Vitals or low-end mobile devices:
1. **GPU-Composited Properties Only:** Animate ONLY `transform` (`translate3d`, `scale`, `rotateY`) and `opacity`. NEVER animate `height`, `width`, `padding`, `margin`, or `filter: blur()`.
2. **Staggered Editorial Reveals (`RevealSection` / `RevealItem`):** Smooth upward masked entry (`y: 20 -> 0`, `opacity: 0 -> 1`, duration `0.48s`, easing `[0.22, 1, 0.36, 1]`, `viewport={{ once: true, amount: 0.15 }}`).
3. **Spring Layout Tabs (`layoutId`):** Role switcher, 4-step journey tabs, and game filters glide smoothly with a shared spring indicator (`stiffness: 420, damping: 34`).
4. **Ambient Regional Ticker (CSS-Only, Pausable):** Pure CSS `@keyframes` marquee strip between bands listing the 19 Kota/Kabupaten Sumatera Barat & active game divisions; pauses instantly on hover/focus and stops completely under `prefers-reduced-motion: reduce`.
5. **Respect `prefers-reduced-motion` Everywhere:** Wrap all CSS keyframes and Framer Motion animations with reduced-motion checks so motion-sensitive users get an instant, calm experience with zero layout shifts.

## 5. Page-by-Page Anti-Void Mandate
Every single route (`/`, `/explore`, `/tournaments`, `/tournaments/[id]`, `/leaderboard`, `/rating-rules`, `/news`, `/games`, `/regions`, `/about`, `/faq`, `/contact`, `/login`, `/register`, `/onboarding`, `/me/*`) MUST:
- Open with a **purposeful Editorial Page Masthead** (contextual tonal band + bold condensed display typography + Marawa heritage hairline + immediate live summary/filter action, zero empty blank padding deserts).
- Alternate tonal bands (Dark Obsidian <-> Warm Editorial Stone) so scrolling feels like turning pages of a world-class sports magazine rather than scrolling an endless navy spreadsheet.
- Never repeat the same layout composition in two consecutive sections (`RHYTHM 3`).
