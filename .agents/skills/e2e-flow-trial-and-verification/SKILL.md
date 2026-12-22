---
name: e2e-flow-trial-and-verification
description: >-
  Live browser interactive trial and end-to-end flow verification skill. Executes real
  click-throughs across Desktop and Mobile viewports, captures visual evidence, checks
  console and network logs, and produces an element-by-element PASS/FAIL sign-off report.
---

# Live Browser E2E Flow Trial & Verification

Use this skill to physically test every implemented feature and user journey in a real browser (via the `browser` subagent or local dev/preview/production deployment) before declaring any work complete (Antislop R-35).

## Mandatory Viewport Matrix
Test every modified or core page across at least 3 widths:
1. **Desktop**: `1440 x 900`
2. **Tablet**: `768 x 1024`
3. **Mobile**: `390 x 844` (plus spot-check `360 x 800` for zero horizontal overflow)

## Mandatory End-to-End User Journeys

### Journey 1: Public Discovery & Navigation
- Visit `/` (Home): Verify zero React hydration errors, zero CSP violations, zero broken `<img>` tags, real live stats matching `/explore`, and clicking every hero card / banner / CTA navigates cleanly without crashing.
- Visit `/explore` and entity directories (`/players`, `/teams`, `/coaches`, `/communities`, `/venues`, `/campuses`, `/schools`): Test search input, entity tabs, game filter, region filter (including deep link `/explore?region=PDG`), verification filter, rarity filter, and sort on BOTH Desktop and Mobile.
- Visit `/regions` -> click a region (`/regions/kota-padang`) -> verify regional counts match the listed profiles -> click a card to open its public profile.
- Visit `/news`, `/games`, `/about`, `/how-it-works`, `/verification-standard`, `/faq`, `/contact`, `/privacy`, `/terms`: Verify every Footer & Navbar link returns HTTP 200 (zero 404s, zero unintended login walls).

### Journey 2: Authentication & Onboarding Card Issuance
- Test `/register` & `/login`: Verify UU PDP consent checkbox is NOT pre-checked by default, validation errors display clearly, and `?redirectTo=` returns the user to their intended destination.
- Test `/onboarding` across entity types (Player, Team, Community, Venue): Verify live `<EsportCard>` preview updates in real time (name, game division/focus, region, avatar), step navigation has no infinite redirect loops, and card issuance produces accurate data across Home, Explore, and Profile.

### Journey 3: Signature Card (`EsportCard`) & Profile Page
- Open public profiles for Player, Team, Coach, and Community:
  - Verify `<EsportCard>` renders with crisp `5:7` ratio, front/back flip works via click AND keyboard, QR resolves to the real `/entity/slug` URL, and Share/Export PNG does not clip.
  - Verify `/verify/[esport-id]` and `/verify/[badge-no]` both resolve real verification status accurately.

### Journey 4: 7-Entity Ecosystem Interconnection Flow (Full Loop)
- **Request Flow**: Log in as Player -> open a Team/Community profile -> click real Connect/Join button -> verify request saves to Supabase -> log in as Team/Community owner -> see pending request in Ecosystem Inbox -> Approve -> verify BOTH public profiles AND `EsportCard` immediately display the active connection!
- **Invite Flow**: Log in as Team/Community -> open a Player/Coach profile -> click Invite -> log in as Player/Coach -> Accept -> verify dual-sided display!
- **End & Reconnect Flow**: End the relation -> verify both profiles update and history logs -> request again -> verify reconnection succeeds (no Postgres unique violation).

### Journey 5: Verification & Admin Portal Security
- Verify `https://urangdalamesportsumbar.vercel.app/` (Admin Portal) **blocks unauthenticated guests** with a real login gate (never exposes live dashboard data without `platform_admin` auth).
- As logged-in User: Submit verification proof in Profile -> verify real file upload and status transition to `submitted`.
- As authenticated `platform_admin`: Review queue -> approve/request revision/reject -> verify user profile updates immediately, disappears from pending queue, and writes a valid entry visible in `/audit`.

## Evidence & Sign-Off Rule (R-35)
Every verification report MUST include:
1. Console error count (`0` required) and failed network/CSP request count (`0` required).
2. Element-by-element recorded click-through log (`Control -> Observed Outcome`).
3. Host-verified screenshots for Desktop and Mobile.
Any unverified or failing journey blocks release sign-off.
