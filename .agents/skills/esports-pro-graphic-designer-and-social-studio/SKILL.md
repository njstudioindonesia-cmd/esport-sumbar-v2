---
name: esports-pro-graphic-designer-and-social-studio
description: Professional Esports Graphic Designer & Social Visual Studio skill for ESPORT SUMBAR. Governs Pinterest/pro-esports trend research, Ranah Minang Cyber-Editorial + Swiss-Sports visual systems, exact Instagram Feed Post (1080x1350 4:5) & Story (1080x1920 9:16) safe-zone grid systems, hybrid AI-key-visual + razor-sharp vector typography composition, and mandatory visual QA inspection.
---

# ESPORT SUMBAR: Professional Esports Graphic Designer & Social Visual Studio

## 1. Mission & Creative Director Standard
Operate as a Tier-1 Esports Brand & Social Graphic Designer (benchmarking VCT Pacific, Paper Rex, Fnatic, ONIC Esports, and top Pinterest 2025/2026 editorial sports graphics). Never output generic Canva-style boxes, garbled AI-generated text, or cluttered flyers. Every visual asset must look like an official broadcast & social campaign released by a championship regional esports federation.

## 2. Mandatory Pinterest & Pro-Esports Reference Research Phase
Before generating any campaign graphics:
1. Research live Pinterest & modern esports visual trends (`esports instagram post typography`, `esports player card reveal story dark gold red`, `minimalist futuristic tournament poster`, `VCT/esports broadcast graphic identity`).
2. Extract 4 concrete modern art-direction patterns to fuse with Ranah Minang identity:
   - **Hero Condensed Editorial Display Typography:** Oversized bold uppercase headlines (`<= 5` words) with high visual tension, crisp Crimson `#E11D48` or Songket Gold `#D4AF37` highlight word, never buried in tiny paragraphs.
   - **Atmospheric Obsidian + Sculpted Light Depth:** Deep `#0B0C10` matte obsidian canvas layered with bespoke 3D/studio lighting photography, kinetic diagonal slash geometry, subtle coordinate/HUD micro-tags (`// ESB-SUMBAR-2026`, `19 KAB/KOTA`, `01/08`), and micro-dot halftone grids.
   - **Authentic Product Hero Centerpiece:** Always showcase the REAL brand artifact at heroic scale (exact Marawa 5:7 Card, all 5 Hologram Prestige silhouettes, authentic 19-region West Sumatra choropleth vector map, live ESBR V2 4-pillar ring chart, real multi-division club tree), NEVER generic stock gamer illustrations.
   - **Controlled Rhythmic Contrast:** Alternate Obsidian Dark Arena plates with high-fashion Editorial Warm Bone `#F6F4EE` plates across a carousel/grid so the Instagram profile feed (`@esport.sumbar`) looks curated, cohesive, and magazine-grade.

## 3. Exact Social Media Canvas & Safe-Zone Engineering
Every campaign feature MUST ship in **BOTH** vertical-first formats simultaneously:

### A. Instagram Feed Post (`1080 x 1350 px`, 4:5 Portrait Ratio)
- **Why 4:5 instead of 1:1:** Commands 25% more vertical screen real estate in the Instagram feed while maintaining clean 3:4 / 1:1 center-crop resilience on the profile grid (`1080 x 1080` core focal band sits between `Y = 135px` and `Y = 1215px`).
- **Outer Safe Margin:** `68px` left/right, `64px` top/bottom.
- **Vertical Architecture:**
  - `Y: 64–130px` -> Header micro-bar: Official ESPORT SUMBAR lockup/emblem + Series Tag (`// FITUR 01 · IDENTITAS RESMI`).
  - `Y: 160–380px` -> Hero Headline (max 2–3 tight lines, `68px–84px` heavy display uppercase) + concise 1-line sub-hook (`<= 12` words).
  - `Y: 410–1130px` -> **Hero Visual Stage** (Bespoke 3D/editorial visual, exact Marawa Card / 5 Hologram Showcase / 19-Region Sumbar Map / Multi-Division Tree / ESBR Ring / UI Wireframe). Zero clipping, generous breathing room.
  - `Y: 1170–1286px` -> Clean Bottom Anchor Strip: 2–3 scannable metric/value pills + `@esport.sumbar` + Marawa 3-color signature hairline (`#0B0C10` / `#D4AF37` / `#E11D48`).

### B. Instagram Story (`1080 x 1920 px`, 9:16 Full-Bleed Vertical)
- **Instagram Native UI Safe Zones (STRICT):**
  - **Top Dead Zone (`Y: 0–250px`):** Reserved for Instagram avatar, handle, close button, and progress bars. Place ONLY atmospheric background / ambient glow here; NEVER place headlines, logos, or badges above `Y = 250px`!
  - **Bottom Dead Zone (`Y: 1620–1920px`):** Reserved for Instagram Reply bar, Heart, Share, and Link Sticker zone. Place CTA upward pointer or clean Link Sticker landing frame cleanly at `Y: 1460–1600px`, keeping below `Y = 1640px` clear!
- **Story Vertical Architecture:**
  - `Y: 260–330px` -> Official ESPORT SUMBAR logo lockup + crisp pill tag (`ESPORT SUMBAR · 2026`).
  - `Y: 370–620px` -> Punchy Hero Hook Headline (`76px–92px`) + razor-short 1-line value statement.
  - `Y: 660–1380px` -> Commanding Full-Width Visual Centerpiece (scaled larger & taller for vertical mobile impact).
  - `Y: 1430–1600px` -> Interactive Story CTA / Link Sticker Zone (`[ TAP LINK DI BIO / STICKER ]` + clear action prompt + `@esport.sumbar`).

## 4. Zero-Garbled-Text Hybrid Production Pipeline
Never rely on raw text-to-image models to spell Indonesian esports headlines, stats, or URLs. Use the agency hybrid pipeline:
1. Generate pure **text-free** cinematic esports visual backgrounds & sculpted lighting art (`arena`, `hologram`, `tactical grid`, `broadcast`, `gold championship`) with `image-generator` (or verified bespoke studio photography).
2. Render crisp high-DPI SVG artwork (`1080x1350` and `1080x1920`) embedding real official PNG brand logos (`apps/web/public/brand/`), real Marawa Card SVG geometry, real `sumbar-map-geometry.ts` 19-region paths, and pixel-accurate bold typography via `sharp`.
3. Save reproducible generator script (`scripts/generate-social-campaign.mjs`) and organized deliverables (`marketing/social-pack-v16/posts/` and `marketing/social-pack-v16/stories/`).

## 5. Mandatory Visual QA Gate (No Blind Delivery)
- Inspect EVERY generated PNG via `read_file` before delivering to the user.
- Verify: `0` clipped characters, `0` overlapping elements, `0` em dashes (`—`), `0` legacy emails/handles/YouTube icons, WCAG AA+ contrast on every label, and strict Instagram Story top/bottom safe-zone compliance.
