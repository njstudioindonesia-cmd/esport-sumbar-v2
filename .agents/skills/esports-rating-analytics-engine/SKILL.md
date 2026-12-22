---
name: esports-rating-analytics-engine
description: Esports Analyst mathematical rating architecture for ESPORT SUMBAR (ESBR Rating Engine). Governs Player Rating (OVR 40-99 + 6 sub-attributes), Connected Team Rating (derived from active roster player ratings + team performance + synergy), Connected Coach Rating (derived from coached teams + player rating growth), tournament tier K-factors, anti-smurf confidence ramps, inactivity decay, and official governance rules.
---

# Esports Rating Analytics Engine (ESBR V1)

## 1. Core Principles
A serious competitive rating system MUST be:
- **Deterministic & Auditable**: Pure TypeScript functions in `packages/domain/src/rating/` producing identical outputs from immutable match & stat inputs, with every rating delta recorded in `rating_history`.
- **Connected Across Entities**: Player ratings dynamically feed Team Rating; Team results and Roster Player Rating Growth (`ΔOVR`) dynamically feed Coach Rating.
- **Anti-Inflation & Anti-Boosting**: Unverified EO events produce 0 official rating delta; 1-win wonders cannot jump to 90+ OVR; beating weaker opponents yields small gains while upsetting stronger opponents yields major gains.

## 2. Player Rating Mathematical Model
Every competitive player carries:
- `esbr_points` (Continuous Rating Points, initial baseline `1200`, typical range `700 - 2400`).
- `matches_played` (Total verified official matches).
- `ovr` (Integer `40 - 99`, displayed on the EA FC Card).
- `is_provisional` (`true` when `matches_played < 3`).
- **6 Sub-Attributes (`40 - 99`)**: `MEC`, `IMP`, `OBJ`, `CON`, `EXP`, `TWR`.

### 2.1 Expected Win Probability (Elo/Glicko Core)
For a match between Side A (rating `R_A`) and Opponent Side B (rating `R_B`):
- `E_A = 1 / (1 + 10 ^ ((R_B - R_A) / 400))`
- For Battle Royale multi-team lobbies (`N` teams, rank `p` from `1..N`), pairwise normalized score `S_actual = (N - p) / (N - 1)` against lobby mean rating `R_lobby`.

### 2.2 Tournament Tier Multiplier (`K_tier`)
- **Tier 4 (Community / Grassroots, Verified EO)**: `K_base = 20`, `TierWeight = 1.00`, max delta per match `±24`
- **Tier 3 (Regional Kab/Kota, Verified EO)**: `K_base = 27`, `TierWeight = 1.35`, max delta per match `±34`
- **Tier 2 (Provincial / Sumbar Major, Verified EO + Admin Approved)**: `K_base = 35`, `TierWeight = 1.75`, max delta per match `±45`
- **Tier 1 (National / Pro Invitational, Verified EO + Admin Approved)**: `K_base = 44`, `TierWeight = 2.20`, max delta per match `±58`
- **Unrated / Community Open (Unverified EO)**: `K_base = 0` (records match history only; zero official rating change).

### 2.3 Hybrid Performance Modifier (`IPI`)
- **Base Match Delta**: `Δ_match = K_tier * MOV_mult * (S_actual - E_expected)` where Margin of Victory multiplier `MOV_mult = clamp(1 + 0.12 * (scoreDiff - 1), 1.0, 1.30)`.
- **Optional Individual Performance Index (IPI)** (when EO submits K/D/A, objective score, performance 1-10, or MVP):
  - `IPI_delta = clamp((perfScore - 6.0) * 2.5, -8, +10) + (isMvp ? 6 : 0)`.
  - When EO only enters match result without player stats, `IPI_delta = 0` (fair baseline using match result only).
- **Placement Podium Bonus** (at Tournament Finalization, scaled by `TierWeight`):
  - Champion (1st): `+18 * TierWeight`, Runner-Up (2nd): `+10 * TierWeight`, 3rd-4th: `+5 * TierWeight`, Tournament MVP: `+12 * TierWeight`.

### 2.4 Bayesian Confidence Shrinkage (Anti-Smurf OVR Mapping)
Raw OVR mapped smoothly from `esbr_points` via logistic/piecewise curve (`1000 -> 58`, `1200 -> 64`, `1450 -> 74`, `1700 -> 83`, `2000 -> 92`, `2250+ -> 97-99`), then shrunk toward provisional baseline `58` using confidence factor:
- `confidence = 1 - exp(-matches_played / 6)` (at 1 match ~15%, 3 matches ~39%, 6 matches ~63%, 15 matches ~92%, 25+ matches ~98%).
- `effective_ovr = round(clamp(58 + (raw_ovr - 58) * (0.45 + 0.55 * confidence), 40, 99))`
- This guarantees a brand-new player winning 1 match moves realistically (e.g. `58 -> 61`), while consistent tournament winners climb steadily into `Elite (77-87)` and `Legend (88-99)`.

### 2.5 Inactivity Decay & Card Tier Gate
- After **90 days** without an official verified match: gentle decay of `-15 esbr_points` per 30 days (floor `1050` points, never drops below floor).
- **Card Tier Mapping**:
  - `rookie`: `OVR < 65` (or provisional with `< 3` matches)
  - `contender`: `OVR 65 - 76` (or `OVR >= 77` without Verified Gold badge!)
  - `elite`: `OVR 77 - 87` AND `verification_status === 'verified'`
  - `legend`: `OVR 88 - 99` AND `verification_status === 'verified'` AND `matches_played >= 15`

## 3. Connected Team Rating Model
Team OVR (`40 - 99`) is strictly linked to the **active registered roster's Player Ratings**:
1. **Roster Power (`POW`, 65% weight)**: Weighted average of the top `N` active core players (`N = min(5, activeRoster.length)`), with a small penalty if roster has fewer than 3 players so 1-player solo teams cannot game team rankings.
2. **Team Competitive Record (`WIN`, 20% weight)**: Team's own ESBR match points & verified tournament podium placements.
3. **Roster Synergy & Coaching (`SYN + COA`, 15% weight)**:
   - Synergy rises with shared matches played together (`min(+6, sharedMatches * 0.4)`).
   - Active verified Coach contributes up to `+3 OVR` tactical synergy bonus based on Coach OVR.
- Whenever a player completes a rated match OR joins/leaves a team roster, `recalculateTeamRating(teamProfileId)` MUST execute automatically!

## 4. Connected Coach Rating Model
Coach OVR (`40 - 99`) is strictly linked to the **teams and players they actively coach**:
1. **Coached Team Performance (`WIN`, 40% weight)**: Weighted win rate & ESBR tier performance of teams during the coach's active tenure.
2. **Roster Development (`DEV`, 35% weight)**: Average positive rating growth (`ΔOVR`) achieved by players on their roster under their coaching tenure.
3. **Championship Leadership (`LDR`, 15% weight)**: Verified tournament podiums achieved by coached teams.
4. **Experience & Consistency (`EXP + DIS`, 10% weight)**: Total verified official matches coached.
- Whenever a coached team's match is finalized, `recalculateCoachRating(coachProfileId)` MUST execute automatically!

## 5. Verification Checklist
- Write pure unit tests in `packages/domain/src/rating/__tests__/rating-engine.test.ts` testing: expected probability symmetry, tier K-factor scaling, Battle Royale placement math, provisional confidence shrinkage, verified-badge tier cap, Player -> Team propagation, Team -> Coach propagation, and inactivity decay.
- Document every formula transparently on `/rating-rules`.
