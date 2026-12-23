---
name: tournament-eo-platform-architect
description: End-to-end Event Organizer (EO) Entity #8 and Tournament Platform architecture for ESPORT SUMBAR. Governs EO registration (with Co-Manager support), complete tournament classification forms, solo/team registration with roster lock & eligibility validation, EO management workspace, match result & stat recording wired to the ESBR Rating Engine, and Admin Tier 1-2 rating approval governance.
---

# Tournament & Event Organizer (EO) Platform Architect

## 1. Entity #8: Event Organizer (`organizer`)
- `organizer` is a first-class ecosystem entity alongside `player`, `team`, `coach`, `community`, `venue`, `campus`, `school`.
- **Co-Manager Support**: Users keep 1 personal account (`player`/`coach`) and can create/co-manage one or more `organizer` profiles via `profile_managers` and the Profile Switcher.
- **Public Profile**: `/organizer/[slug]` renders the EO Collector Crest card, EO reputation metrics (Events Hosted, Rated Events, Total Participants), Hosted Tournaments list, Partner Venues/Communities, and Verification Gold Seal.
- **EO Strict Anti-Fraud Registration, Mandatory T&C Gate & Admin Review (V12 Upgrade):**
  - Before an `organizer` profile enters Admin review (`approval_status = 'pending_approval'`), the registration wizard and `createProfileAction` MUST strictly validate: Organization Name, Region, Legal/Organization Type, Founded Year, Coverage Area, Focus Game, PIC Full Name, PIC Role, Official WhatsApp (isolated strictly in `profile_private`, NEVER leaked to public `attributes`), Official Email (`profile_private`), Secretariat Address (`profile_private`), Official Social/Portfolio Link, and Event Experience Summary.
  - Applicants MUST explicitly read the full 6-clause **Syarat & Ketentuan Resmi EO ESPORT SUMBAR (`v12-eo-strict-2026`)** covering anti-scam identity verification, prize-pool & refund accountability, ESBR match integrity, UU PDP privacy, Admin approval gating, and sanctions, confirmed via mandatory multi-clause checkboxes saved to `profiles` and `consents`.
  - Admin Tab 1 (`org_approval`) MUST expose a complete **Tinjau Detail EO / Organisasi** inspection drawer displaying all public attributes, private PIC contacts, portfolio links, and T&C acceptance timestamp before Admin approves or rejects.
- **EO Verification & Anti-Boosting Gate:**
  - Pending Admin Approval EO -> Cannot publish any tournament until `approval_status = 'approved'`.
  - Approved (Unverified Gold) EO -> Can create and run open tournaments (`is_rated = false`, tagged **Open / Non-Rated**).
  - Verified Gold EO -> Can create **Rated Tier 4 (Community)** and **Rated Tier 3 (Regional Kab/Kota)** tournaments immediately (`rating_approval_status = 'approved'`).
  - **Tier 2 (Provincial / Sumbar Major)** & **Tier 1 (National / Pro)** -> Require `platform_admin` approval (`rating_approval_status = 'pending_admin' -> 'approved'`) before matches award 1.75x-2.2x ESBR rating multipliers!

## 2. Complete Tournament Classification Form (Required Fields)
Every tournament created by an EO MUST expose a structured multi-section classification wizard/form covering:
1. **Identitas & Media**: Judul turnamen, slug unik, deskripsi/ringkasan, poster/banner upload (Supabase Storage `media` bucket), cabang game (`game_id`), kategori mode (`online`, `offline`, `hybrid`), lokasi wilayah (`region_id`) & nama venue/tautan platform.
2. **Klasifikasi Kompetisi**:
   - `tier`: `tier_4_community` | `tier_3_regional` | `tier_2_provincial` | `tier_1_national`
   - `entry_type`: `solo` | `duo` | `team`
   - `format`: `single_elimination` | `double_elimination` | `group_playoff` | `round_robin` | `swiss` | `battle_royale_points`
   - `series_format`: `bo1` | `bo3` | `bo5` | `bo7` | `multi_lobby`
   - `max_participants` (e.g. 8, 16, 32, 64, 128), `min_roster_size`, `max_roster_size`, `max_subs`, `allow_coach_slot`.
3. **Syarat Kelayakan (Eligibility Rules)**:
   - `require_verified_account` (boolean)
   - `region_restriction_id` (nullable = terbuka seluruh Sumbar/Nasional, atau khusus 1 Kab/Kota)
   - `min_ovr` & `max_ovr` (opsional, misal Rookie Cup maksimal OVR 68!)
   - `age_or_category_rule` (Umum / Pelajar SMA-SMK / Mahasiswa Kampus / Ladies)
4. **Jadwal, Biaya & Hadiah**:
   - `registration_open_at`, `registration_close_at`, `check_in_at`, `start_at`, `end_at`
   - `entry_fee_idr` (0 = Gratis), `prize_pool_idr`, `prize_distribution_jsonb` (Juara 1, 2, 3, MVP)
5. **Regulasi & Formulir Pendaftaran Kustom**:
   - `rules_markdown` / ringkasan peraturan, `contact_link` (WA/Discord grup panitia)
   - `custom_fields_jsonb` (EO bisa menambah kolom pendaftaran tambahan seperti ID Server, Bukti Transfer, Tag Discord).

## 3. Registration & Roster Lock Lifecycle
- **Solo Registration**: Authenticated user selects their `player` profile; server validates game match, region eligibility, OVR bounds, verification status, capacity, and duplicate prevention.
- **Team Registration**: Team owner/co-manager selects their `team` profile, picks active core roster players (`min_roster_size..max_roster_size`) + optional subs + optional active coach from live verified ecosystem members, and submits custom form answers.
- **EO Approval & Check-In**: EO views applicants in `/me/organizer/tournaments/[id]`, approves/rejects entries, marks check-in, and locks roster before starting the tournament.

## 4. Match Reporting & Rating Engine Trigger
- EO creates matches (Round label, Side A vs Side B, OR Multi-Team Lobby for Battle Royale), enters final score & winner, and optionally records per-player stats (`kills`, `deaths`, `assists`, `objective_score`, `performance_score`, `is_mvp`).
- Marking a match `completed` on an approved Rated tournament atomically triggers:
  1. Player ESBR & 6-Stat recalculation + immutable `rating_history` insert.
  2. Connected Team Rating recalculation for all participating teams.
  3. Connected Coach Rating recalculation for active coaches of participating teams.
  4. Card Rarity Tier auto-sync (respecting Gold Verification gate for Elite/Legend).
- Finalizing the tournament awards Podium Bonuses (1st, 2nd, 3rd, MVP) and updates EO stats (`total_events_hosted`, `total_participants_served`).

## 5. Security & Integrity Rules
- Never trust client-supplied OVR or rating deltas; all rating calculations run exclusively inside authenticated Server Actions / server services using service-role DB writes AFTER verifying the actor owns/co-manages the tournament's `organizer` profile.
- An EO cannot rate a match twice (`rating_processed_at` idempotency guard).
- Every public route (`/tournaments`, `/tournaments/[slug]`, `/organizer/[slug]`, `/leaderboard`, `/rating-rules`) must show 100% live Supabase data with graceful empty states (zero hardcoded dummy tournaments in production).
