# ESPORT SUMBAR — DESIGN.md (V4: Dynamic Esports Arena & EA FC Collector System)

## 1. Visual Identity & Atmospheric Direction
- **Theme**: **Dynamic Esports Arena** — deep dark navy-slate canvas (`#060814`) enriched with purposeful, context-matched atmospheric stadium lighting (`Stadium Spotlight` on Home, `Discovery Horizon` on Explore, `Championship Gold` on Tournaments, `Analytics Command` on Leaderboard, and `Tier-Matched Halo` behind cards on Public Profiles).
- **Surface Hierarchy**:
  - Canvas Base: `#060814`
  - Elevated Dock / Card Panel: `bg-gradient-to-b from-[#131830] to-[#0B0E1D]` with subtle specular top edge (`border-white/[0.10]`)
  - Frosted Navigation Docks: `bg-[#0B0F24]/84 backdrop-blur-xl border-white/[0.12]`
- **Color Roles**:
  - Primary Brand Action: `#D91147` (hover `#B80D3B`, glow shadow `rgba(217,17,71,0.35)`), accent text `#FF4D79`
  - Prestige & Verified Gold: `#F7D774` / `#D4AF37` (Verified Seal, Championship Prize Pool, OVR Highlight, Elite Card)
  - Success / Rated Active: `#2BB673` / `#34D399`
  - Typography: `#FFFFFF` primary, `#CBD5E1` body, `#94A3B8` metadata (`>= 4.5:1` WCAG AA)
- **Typography**: `Barlow Condensed` (bold uppercase sports headlines, OVR numerals, nameplates) paired with `Plus Jakarta Sans` (crisp UI & body copy).

## 2. Dynamic Navigation Ergonomics
- **Desktop Top Hotbar (`Navbar.tsx`)**: Floating frosted-glass capsule (`sticky top-0 pt-2.5`) with centered pill nav track (`Beranda`, `Jelajah`, `Turnamen`, `Peringkat`, `Berita`), crimson-gold active indicator bar, circular Quick Search (`Ctrl+K`), prominent `+ Buat Event` / `Buat Kartu` CTA, notifications, and profile switcher.
- **Mobile Bottom Dock (`MobileBottomNav.tsx`, `< 1024px`)**: Floating elevated frosted dock (`fixed bottom-3 inset-x-3`) with 5 clear touch targets (`Beranda`, `Jelajah`, `Turnamen`, `Rating`, `Profil`/`Masuk`) and glowing active pill highlight.

## 3. Collector-Grade EA FC `EsportCard` System (Hybrid 8-Entity)
- **Competitive Entities (`player`, `team`, `coach`)**: Sculpted **Heraldic Shield** SVG double-bevel frame (`5:7` locked aspect ratio), top `"ESPORT SUMBAR"` crest ribbon (+ 3-point crown on `Legend`), left vertical rail (`OVR 40-99`, Role Code, Region, Game, Verified Gold Seal), seamless feathered hero portrait or emblem, and 2-column **6-Stat Grid** (`MEC/IMP/OBJ/CON/EXP/TWR`, `POW/SYN/WIN/DIS/EXP/COA`, `TAC/DEV/WIN/DIS/EXP/LDR`).
- **Ecosystem Entities (`organizer`, `community`, `venue`, `campus`, `school`)**: Harmonized diamond-cut **Collector Crest** displaying Organization OVR/Reputation and 4 key capability metrics (`EVT/RAT/PRT/REP` for Event Organizer).
- **4 Distinct Collector Materials**:
  1. `rookie` (`40-64` / Provisional): **Burnished Matte Bronze**
  2. `contender` (`65-76` / Unverified Cap): **Brushed Platinum Silver**
  3. `elite` (`77-87` + Verified Gold): **24K Championship Gold + Songket Minang Filigree**
  4. `legend` (`88-99` + Verified Gold + 15 Matches): **Crowned Forged Carbon Obsidian + Iridescent Crimson-Gold-Violet Prismatic Bevel**
- **Back Face**: Matching sculpted shield showing `ESPORT ID`, ESBR Rating Points, Win-Loss record, track record/achievements, and a generous `76px` scannable QR code.

## 4. Connected Platform Governance
- **8 Entities**: `player`, `coach`, `team`, `organizer`, `community`, `venue`, `campus`, `school` with Co-Manager organization ownership.
- **Event Organizer & Tournaments**: Complete classification wizard (`/me/organizer/tournaments/new`), Solo/Team roster registration (`/tournaments/[slug]`), EO Control Center (`/me/organizer/tournaments/[id]`), and Admin Tier 1-2 rating approval (`apps/admin/src/app/tournaments`).
- **ESBR V1 Rating Engine**: Pure deterministic engine in `packages/domain/src/rating/` transparently documented at `/rating-rules` and displayed live on `/leaderboard`.
