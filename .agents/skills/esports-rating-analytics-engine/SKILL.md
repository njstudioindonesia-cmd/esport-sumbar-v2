---
name: esports-rating-analytics-engine
description: Esports Analyst mathematical rating architecture for ESPORT SUMBAR (ESBR Rating Engine V2). Governs 4-Pillar Balanced Player Rating OVR = (MEC x 0.4) + (PRF x 0.3) + (MAC x 0.2) + (MNT x 0.1) with zero single-game or opponent-gap drop and anti-spike progression, Connected Team Rating, Connected Coach Rating, tournament tier ceilings, and official governance rules.
---

# Esports Rating Analytics Engine (ESBR V2 — 4-Pillar Balanced Model)

## 1. Core Principles
A serious regional competitive rating system MUST be:
- **Rule 0 — Strict Match-Only Player OVR Purity**: Joining a team, joining a community, completing profile fields, or receiving an Admin Special Holographic Card MUST NEVER increase or alter a Player's OVR. Every unrated Player starts at pure baseline `OVR = 58 (Provisional, 0 match)` and `rarity_tier = rookie`. Player OVR moves ONLY from actual rated tournament/match performance. (Team OVR is derived from its roster players, NEVER the other way around.)
- **Deterministic & Auditable**: Pure TypeScript functions in `packages/domain/src/rating/` producing identical outputs from immutable match & stat inputs, with every rating delta recorded in `rating_history`.
- **Event-Performance Driven (Zero Unfair Single-Game Drop)**: Playing 1 match or losing a match NEVER drops a player's OVR, and another player's rating gap NEVER subtracts points from a player. Ratings adjust cleanly from actual event performance.
- **Balanced Anti-Spike Progression**: Winning a match or event raises each pillar smoothly within strict per-match caps (`+0` to `+3` per pillar), preventing overnight inflation while rewarding consistent tournament execution.
- **Connected Across Entities**: Player 4-pillar OVR dynamically feeds Team Rating; Team results and Roster Player Rating Growth (`ΔOVR`) dynamically feed Coach Rating.

## 2. Official 4-Pillar Player OVR Formula
Every competitive player carries **4 core attributes (`40 - 99`)** and their exact weighted OVR:
1. **Mechanic (`MEC`)** — Weight **40%** (`0.40`): Individual mechanical precision, KDA efficiency, combat execution.
2. **Performance (`PRF`)** — Weight **30%** (`0.30`): Match/event performance score (1-10), win/placement impact, MVP honors.
3. **Macro (`MAC`)** — Weight **20%** (`0.20`): Objective control, map awareness, assists, series/lobby control.
4. **Mentality (`MNT`)** — Weight **10%** (`0.10`): Competitive composure, tournament consistency, match resilience & experience.

```
OVR = round((MEC * 0.40) + (PRF * 0.30) + (MAC * 0.20) + (MNT * 0.10))
```

### 2.1 Tournament Tier Ceilings & Balanced Step Caps
- **Unrated / Community Open**: `tierWeight = 0` -> zero official rating change (records match history only).
- **Tier 4 (Komunitas / Grassroots)**: `tierWeight = 1.00`, performance ceiling `78`, max pillar step `+2` per match.
- **Tier 3 (Regional Kab/Kota)**: `tierWeight = 1.35`, performance ceiling `85`, max pillar step `+2` per match.
- **Tier 2 (Provinsi / Sumbar Major, Admin Approved)**: `tierWeight = 1.75`, performance ceiling `92`, max pillar step `+3` per match.
- **Tier 1 (Nasional / Pro Invitational, Admin Approved)**: `tierWeight = 2.20`, performance ceiling `99`, max pillar step `+3` per match.

### 2.2 Anti-Drop & Anti-Spike Guarantees
- **Zero Opponent-Rating Penalty**: We never subtract `(S_actual - E_opponent)` to penalize a player for facing lower-rated opponents.
- **Zero Single-Game Drop**: Any single match or tournament loss floors pillar delta at `0` (`newPillar >= prevPillar`, `newOvr >= prevOvr`). Strong individual stats even in a loss (SVP / high KDA) can earn small recognition (`+0..+1`) without harming earned OVR.
- **Balanced Winner Progression**: Smooth dampened EMA blend (`alpha` ~ `0.14 - 0.20`) + strict per-match pillar cap ensures winning 1 game gives a fair `+1` to `+2` OVR lift (at most `+3` in Tier 1 MVP), never a sudden `+15` jump.
- **Podium Finalization**: Top-3 tournament placements and Tournament MVP gently raise the 4 pillars (`+1..+3`, clamped `<= 99`) and recompute OVR from the exact `0.4 / 0.3 / 0.2 / 0.1` formula.

### 2.3 Card Tier Mapping (Gold Verification Gate)
- `rookie`: `OVR < 65` (or provisional with `< 3` matches)
- `contender`: `OVR 65 - 76` (or `OVR >= 77` without Verified Gold badge)
- `elite`: `OVR 77 - 87` AND `verification_status === 'verified'`
- `legend`: `OVR 88 - 99` AND `verification_status === 'verified'` AND `matches_played >= 15`

## 3. Connected Team & Coach Rating Models
- **Team OVR (`40 - 99`)**: `0.65 * POW_roster + 0.20 * WIN_record + 0.15 * (SYN + COA)` — strictly linked to active registered roster Players' 4-pillar OVR.
- **Coach OVR (`40 - 99`)**: `0.40 * WIN_TAC + 0.35 * DEV_deltaOVR + 0.25 * LDR_EXP` — strictly linked to coached teams' win rate and player `ΔOVR` growth.
- Whenever a player completes a rated match or joins/leaves a team roster, `recalculateTeamRating` and `recalculateCoachRating` cascade automatically.
