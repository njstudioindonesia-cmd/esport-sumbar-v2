---
name: esports-card-craft-architect
description: Collector-grade EA FC Ultimate Team style esports card architecture for ESPORT SUMBAR. Governs sculpted crest/shield geometry, 4-tier metallic materiality (Rookie Bronze, Contender Silver, Elite 24K Gold, Legend Prismatic Obsidian), OVR + Role + Game rail anatomy, 6-stat attribute blocks, 8-entity hybrid card layouts, 3D foil sheen, and QR back-face parity.
---

# Esports Card Craft Architect (EA FC Collector Grade)

## 1. Core Mandate
Never ship a flat rounded rectangle with a generic portrait box as an identity card. Every `EsportCard` must look and feel like a prestigious, collectible, tournament-broadcast sports card on par with EA FC Ultimate Team, Panini Prizm, and Valorant Champions cards while remaining 100% crisp, high-contrast (WCAG AA), and fast on mobile web.

## 2. Hybrid 8-Entity Silhouette Architecture
- **Competitive Entities (`player`, `team`, `coach`)**: Sculpted **EA FC Heraldic Shield/Crest** (`clip-path` + precision SVG double-bevel metallic border frame, notched top shoulders, subtle crowned top-arch, tapered lower chevron point).
  - **Top-Left Vertical Stat Rail**: Large bold condensed **OVR** (`40-99` or `PRO` provisional badge), uppercase **Role/Position** code (`ROAM`, `JGL`, `IGL`, `COACH`, `SQUAD`), **Region** code pill (`PDG`, `BKT`, `PYK`), and crisp **Game Badge**.
  - **Center-Right Hero Visual Stage**: High-contrast portrait (for Player/Coach) or centered sculpted Team Emblem (for Team) with studio rim-light aura matched to tier and smooth feathered fade into the lower foil body (zero harsh rectangular photo box cutoffs!).
  - **Nameplate Banner**: Metallic inlaid ribbon across the card waist with uppercase `Barlow Condensed` primary IGN/Team Name and crisp subtitle + Official Gold Verified Seal (`ESP-SB-VER-...`) when verified.
  - **6-Stat Collector Attribute Grid** (2 columns x 3 rows separated by thin metallic center spine):
    - **Player**: `MEC` (Mechanics), `IMP` (Impact), `OBJ` (Objective), `CON` (Consistency), `EXP` (Experience), `TWR` (Teamwork).
    - **Team**: `POW` (Roster Power), `SYN` (Synergy), `WIN` (Win Rate), `DIS` (Discipline), `EXP` (Tourney Exp), `COA` (Coaching).
    - **Coach**: `TAC` (Tactics), `DEV` (Player Dev), `WIN` (Team Win), `DIS` (Draft/Disc), `EXP` (Experience), `LDR` (Leadership).
- **Ecosystem Entities (`organizer`, `community`, `venue`, `campus`, `school`)**: Harmonized **Collector Crest** (octagonal-chamfered collector frame with metallic top crown & tapered bottom badge) emphasizing Organization Score/OVR, Official Verified Seal, and 4 structured capability metrics:
  - **Organizer (EO)**: `EVT` (Total Event), `RAT` (Rated Events), `PRT` (Total Peserta), `REP` (Reputasi EO).
  - **Community / Venue / Campus / School**: Tailored real DB attributes (Member/Station/Team count, Focus Game, Tournament-Ready status, Region).

## 3. Four Unmistakable Tier Materials
Each tier MUST be distinguishable from across the room via metal alloy hue, surface foil pattern, bezel depth, and rim sheen:
1. **ROOKIE (`rookie`, OVR 40-64 / Provisional) — Burnished Matte Bronze**:
   - Base alloy: `#3D2518 -> #1A100C -> #2B1A12` with warm copper highlights `#D4956A` and `#8C5332`.
   - Pattern: Subtle brushed diagonal metal grain + hammered bronze corner chevrons.
   - Text tone: Warm ivory `#FDF4EC` & bronze accent `#E8B692`.
2. **CONTENDER (`contender`, OVR 65-76) — Machined Satin Silver / Platinum**:
   - Base alloy: `#354259 -> #121826 -> #222B3E` with bright brushed titanium `#E2E8F0` and `#94A3B8`.
   - Pattern: Crisp diagonal machined satin sheen lines + precision silver double-fillet rim.
   - Text tone: Ice white `#F8FAFC` & platinum accent `#CBD5E1`.
3. **ELITE (`elite`, OVR 77-87, Verified Gate) — 24K Championship Gold Crest**:
   - Base alloy: `#614713 -> #1B1406 -> #3A2A0B` with radiant championship gold `#F7D774`, `#D4AF37`, `#9E7616`.
   - Pattern: Geometric Minang-inspired diamond filigree watermark in subtle gold leaf + top championship crown accent + specular diagonal gold beam.
   - Text tone: Pure white `#FFFFFF` & bright gold `#FCE79A`.
4. **LEGEND (`legend`, OVR 88-99, Verified Gate + Min 15 Matches) — Prismatic Obsidian & Crimson-Gold Mythic**:
   - Base alloy: `#170B24 -> #070714 -> #380C24` with holographic crimson `#FF3B6B`, championship gold `#F7D774`, and prism violet `#A78BFA` faceted edge trim.
   - Pattern: Carbon-diamond faceted mesh + dynamic holographic shimmer veil on tilt + mythic crowned crest header.
   - Text tone: Pure white `#FFFFFF` with gold OVR numeral and crimson-gold foil accents.

## 4. Technical & Accessibility Invariants
- Strictly locked aspect ratio (`aspect-[5/7]`, never distorted across `sm`, `md`, `lg`, `mobile`, `fluid`).
- Every text label on card readable (`>= 10px` only for micro codes like `MEC`, `>= 12px` for primary labels/IDs, `>= 30px` for OVR numeral) with `>= 4.5:1` contrast against dark backing scrims.
- Interactive 3D tilt (`max ±9deg`) + realistic specular foil glare follows pointer, respecting `prefers-reduced-motion: reduce`.
- Accessible `Balik` flip control (`min-h-[36px]`, keyboard Enter/Space) revealing the Back Face with real `ESPORT ID`, Rating History Snapshot / Achievements, dynamic `NEXT_PUBLIC_SITE_URL` verification link, and crisp `>= 76px` scannable QR code on pure white backing.
- Export-ready: SVG/CSS structure renders identically inside `ShareCardModal` and `html-to-image` PNG downloads without missing clip-paths or cross-origin image taints.
