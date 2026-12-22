# ESPORT SUMBAR: DESIGN.md (V5: Marawa Editorial & Monolith Brand System)

## 1. Brand Identity & Core Dials
- **Brand DNA:** Authentic West Sumatra (Ranah Minang) athletic editorial craft. Zero third-party cloning (no EA FC shields, no generic dark-navy AI SaaS templates).
- **Signature Motifs:**
  1. **Marawa Heritage Spine:** Razor-thin 3-color vertical or top-edge rule (`#0B0C10` Obsidian, `#D91147` Minang Crimson, `#D8A93A` Songket Gold).
  2. **Bagonjong Architectural Emblem:** Precision metallic twin-peak crest inspired by Rumah Gadang architecture.
- **Liveliness Dials (antislop Part 3):** `ENERGY 3` (bold sports editorial presence) | `RHYTHM 3` (alternating multi-tonal bands and varied asymmetric compositions) | `MOTION 2` (lightweight GPU scroll-reveals, spring layout tabs, 3D card tilt/flip, pausable regional ticker; zero endless pulses).

## 2. Multi-Tonal Editorial Canvas Palette (WCAG Verified)
Breaks flat monotonous navy completely by alternating deep carbon arena bands with crisp warm editorial stone bands:

| Token | Value | Role | Verified Contrast |
| :--- | :--- | :--- | :--- |
| `--bg-obsidian` | `#0B0C10` | Primary Dark Arena Stage (Hero, Card Showcases, Live Competition) | Base dark |
| `--bg-graphite` | `#14161D` | Elevated Dark Band (Live Standings, Controls, Footer) | Base elevated |
| `--bg-stone` | `#F3F0E8` | Editorial Warm Light Band (4-Step Flow, 8-Role Explorer, Rules, About, FAQ) | Base light |
| `--bg-chalk` | `#FAF9F5` | Crisp Light Band (Onboarding Form, Reading Documents, Comparison Tables) | Base light |
| `--ink-dark-primary` | `#F7F6F2` | Primary ink on Obsidian / Graphite | `18.08:1` AAA |
| `--ink-dark-secondary` | `#A8ABB6` | Secondary ink on Obsidian / Graphite | `8.53:1` AAA |
| `--ink-light-primary` | `#111216` | Primary ink on Stone / Chalk | `16.44:1` AAA |
| `--ink-light-secondary` | `#4E5260` | Secondary ink on Stone / Chalk | `6.83:1` AA+ |
| `--brand-crimson` | `#D91147` | Primary Brand CTA, Active Underline Indicator (`hover: #B80D3B`) | `5.10:1` AA (white ink) |
| `--brand-crimson-light` | `#B80D3B` | Crimson text accents on Stone / Chalk | `5.84:1` AA |
| `--brand-gold-dark` | `#D8A93A` | Verified Seal, Rank #1, Elite/Legend trim on dark surfaces | `8.99:1` AAA |
| `--brand-gold-light` | `#8A6208` | Verified / Championship accents on Stone / Chalk | `4.81:1` AA |

## 3. Anti-Box Editorial Architecture Rules
1. **Zero Box-in-Box Nesting:** Never place bordered rounded boxes inside bordered rounded containers.
2. **Editorial Primitives Over Card Soup:**
   - Use full-width hairline schedule and leaderboard rows (`border-b` with `1px` rules and subtle hover tint).
   - Use divided hairline metric strips (`divide-x`) instead of 4 floating metric tiles.
   - Use sliding-underline architectural tabs (`layoutId`) instead of pill-in-pill wrappers.
   - Reserve tactile physical card elevation strictly for actual **ESPORT ID Collector Cards**.
3. **Typography:**
   - Display / Headings / OVR Numerals: `Barlow Condensed` (ExtraBold/Black, tight tracking, `tabular-nums`).
   - UI / Body / Forms: `Plus Jakarta Sans` (clear Indonesian readability).
   - Monospace: strictly for ESPORT ID serials (`ESB-PDG-PL-00001`), formulas, and match codes.

## 4. Original Collector Card System: "MARAWA MONOLITH"
- **Consistent 100% Unified Silhouette (All 8 Entities, Front & Back):**
  - Locked `5:7` physical metal collector slab (`aspect-[5/7]`).
  - Subtle `14px` architectural 45-degree outer corner bevels ONLY on top-right and bottom-left outer rim.
  - Content sits strictly inside a 100% rectangular safe frame with guaranteed inner inset padding (`0px` clipping at `sm`, `md`, `lg`, `mobile`, `fluid`).
- **Front Face 5-Zone Anatomy:**
  1. **Left Vertical Spine:** `3px` Marawa tri-tone heritage rule (Obsidian / Crimson / Gold).
  2. **Top Rail (11%):** `ESPORT SUMBAR` + Entity Tag (left) | Centered Bagonjong Twin-Peak Emblem | Tier Label + Gold Verified Seal (right).
  3. **Hero Stage (45%):** Cleanly framed studio portrait or organization emblem on left-center; Right telemetry column (`OVR`, `Role`, `Game`, `Region`) separated by a crisp vertical hairline.
  4. **Identity Band (15%):** Bold uppercase IGN / Organization Name + real subtitle separated by `1px` metallic dividers.
  5. **Telemetry Grid (20%):** Clean 3-column x 2-row borderless tabular stat strip (`MEC/IMP/OBJ/CON/EXP/TWR` or entity metrics) with vertical hairlines.
  6. **Serial Bar (9%):** Left monospace `ESPORT ID` serial + Right crisp `Balik` flip button.
- **Back Face 4-Zone Anatomy:**
  - Exact matching silhouette and Marawa spine.
  - Header (`ESPORT SUMBAR` + Bagonjong emblem + OVR) -> Verified Telemetry Rows (`WILAYAH`, `GAME`, `AFILIASI`, `REKOR`) -> Generous unclipped pure-white square QR Code (`>= 84px`) -> `ESPORT SUMBAR REGISTRY` + `Depan` flip control.
- **4 Physical Materials:**
  1. `rookie` (`40-64` / `<3` match): Matte Espresso-Graphite (`#191412`) + **Burnished Copper-Bronze Rim** (`#D18E62`), ivory ink (`#FAF3EB`).
  2. `contender` (`65-76` / Unverified Cap): Forged Titanium-Slate (`#151B26`) + **Brushed Platinum-Silver Rim** (`#CBD5E1`), ice-white ink (`#F8FAFC`).
  3. `elite` (`77-87` + Verified Gold): Anodized Obsidian-Gold (`#191409`) + **24K Championship Gold Rim** (`#F6D776`) + Songket Minang corner micro-filigree.
  4. `legend` (`88-99` + Verified + `>=15` match): Woven Forged Carbon (`#100B12`) + **Sculpted Bagonjong Gold Crown** + **Marawa Prismatic Crimson-Gold Bevel** (`#D91147` to `#F6D776`).

## 5. Expressive Button, Navigation & Motion System
- **Primary CTA:** `#D91147` fill, crisp `8px` architectural corner radius, `min-h-[46px]`, subtle tactile press (`active:scale-[0.98]`), zero neon glow.
- **Secondary Editorial Button:** Transparent canvas + `1.5px` high-contrast border, smooth color inversion on hover.
- **Top Navigation (`Navbar.tsx`):** Edge-to-edge architectural bar crowned by a `3px` Marawa hairline, borderless links with animated crimson underline indicator, clean search icon, sharp CTA button. Backdrop blur activates ONLY when scrolled (`R-10` compliant).
- **Mobile Bottom Dock (`MobileBottomNav.tsx`):** Sleek low-profile edge-anchored dark bar (`bg-[#0E1016]/95`) with crisp top `1px` hairline, top crimson active indicator bar, and 5 thumb-friendly `>= 48px` targets.
- **Lightweight GPU Motion:** Strictly `transform` and `opacity` only (`RevealSection`, spring `layoutId` tabs, 3D card tilt/flip, pausable CSS regional ticker), fully halted under `prefers-reduced-motion: reduce`.

## 6. Structured 4-Stage End-to-End User Flow
1. **01 Daftar & Pilih Peran** (`/register` -> `/onboarding`, split-screen Warm Stone form + live Obsidian card preview)
2. **02 Terbitkan Kartu & Verifikasi** (`/me/card`, `/me/verification`, Gold Seal unlocking Elite/Legend)
3. **03 Terhubung ke Ekosistem 8 Entitas** (`/me/ecosystem`, `/explore`, 2-way roster & Co-Manager links)
4. **04 Ikut Turnamen & Naikkan Rating ESBR** (`/tournaments`, `/leaderboard`, `/rating-rules`, live Player/Team/Coach OVR updates)
