---
name: pro-design-reference-modeler
description: >-
  Generates professional, real-world UI/UX design reference models, visual direction specs
  (DESIGN.md), component anatomies, and interactive layout blueprints before writing UI code.
  Combines Mobbin real-world reference research, visual concept generation, and strict antislop craft.
---

# Professional Design Reference Modeler

Use this skill BEFORE redesigning or creating any page, layout, card, or user flow. Never design blindly from LLM defaults.

## Prerequisites (Mandatory Reads)

Before producing any reference model, read:
1. `.agents/skills/antislop/SKILL.md` (Core filter & 3 Dials: ENERGY, RHYTHM, MOTION)
2. `.agents/skills/antislop-ui/SKILL.md`
3. `.agents/skills/antislop-human/SKILL.md` (WCAG AA contrast rules + `contrast-check.py`)
4. `.agents/skills/antislop-layoutmobile/SKILL.md`
5. `.agents/skills/antislop-copywriting/SKILL.md`
6. Project brand anchor: `docs/design/brief.md` (or current `DESIGN.md` at repo root)

## 5-Step Reference Modeling Workflow

### Step 1: Lock Design Direction & Three Dials
Define in root `DESIGN.md`:
- Brand soul & target emotion (never a generic clone of another product).
- Strict color palette: max 2-3 core tonal surfaces + 1 deliberate brand accent + semantic status colors.
- Run `python .agents/skills/antislop-human/contrast-check.py` on EVERY text/surface and button/text color pair. Every normal text pair MUST pass `>= 4.5:1` and every UI boundary/large text `>= 3.0:1`. Never eyeball contrast.
- Explicit Typography pairing (Display + Body + Mono/Tabular), verified for Indonesian words and `>= 12px` legibility floor.
- Explicit Three Dials (`ENERGY 1-3`, `RHYTHM 1-3`, `MOTION 1-3`) and one-line written reasons (R-31).

### Step 2: Gather Real-World Structural References (One Screen/Flow at a Time)
- When Mobbin MCP is connected, follow Mobbin `best-practices` and `search` skills to inspect real-world production references for one specific screen or flow at a time (for example: Esports Player Profile & Stats Card, Directory Filter & Discovery Grid, Mutual Connection/Invite Inbox, Onboarding Multi-Step Wizard, Admin Verification Queue).
- Synthesize **structural patterns only** (hierarchy, density, filter ergonomics, card proportions, empty/loading states, mobile reflow). Never copy another product's brand identity or clone a layout verbatim (R-30).

### Step 3: Build Concrete Visual Reference Models
For each key screen (Home, Explore Directory, `EsportCard` 5:7 Front/Back, Public Entity Profile + Ecosystem Connections, Onboarding Wizard, Admin Verification Portal), produce:
1. **Desktop (1440px), Tablet (768px), and Mobile (390px) Structural Blueprint**: Exact section rhythm, grid tracks, breakpoints, tap target dimensions (`>= 44x44px`), and what collapses or moves to bottom sheet/drawer.
2. **Component & State Matrix**: Explicit design for `Default`, `Loading`, `Empty` (cause + single next CTA), `Error` (cause + retry), `Hover`, `Focus-Visible`, and `Disabled` states.
3. **Visual Mockup / Interactive Prototype Preview** (when requested or before major visual overhaul): Generate high-fidelity visual concept stills (`image-generator`, ONLY after confirming with user per R-23) OR build an interactive HTML/sandbox preview showing the exact real palette, typography, and real content before refactoring production routes.

### Step 4: Anti-Slop Pre-Flight Audit on the Reference
Check the reference model against all Hard Gates before presenting it:
- Zero glow spam (max 1-2 focus accents), zero excessive glassmorphism (max 1-2 surfaces: sticky header / modal), zero generic radial orbs or background wireframe grids.
- Zero eyebrow pill badges with pulsing decorative dots above H1.
- Zero fabricated stats, fake roster numbers, or placeholder people disguised as real users.
- Zero em dashes (`—`), zero generic CTAs ("Explore", "Get Started", "Learn More"), zero AI buzzwords.

### Step 5: Stakeholder Sign-Off
Present the reference model clearly (visual tokens, card anatomy, screen structure, ecosystem interaction UX) and obtain explicit owner approval before invoking `reference-faithful-execution`.
