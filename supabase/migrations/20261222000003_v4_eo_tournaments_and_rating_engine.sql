-- =============================================================================
-- ESPORT SUMBAR V4: EVENT ORGANIZER (ENTITAS #8), TURNAMEN & ESBR RATING ENGINE
-- =============================================================================
-- 1. Tabel tournaments (Form klasifikasi lengkap + gerbang rating berjenjang)
-- 2. Tabel tournament_registrations (Pendaftaran Solo/Duo/Tim + Roster Lock)
-- 3. Tabel tournament_matches & match_player_stats (Skor + stat opsional hibrida)
-- 4. Tabel profile_ratings & rating_history (Player -> Team -> Coach Rating)
-- 5. Aturan relasi ekosistem untuk Event Organizer (#8)
-- 6. RLS ketat & indeks performa
-- =============================================================================

-- 1. Pastikan profiles.entity_type mengizinkan 'organizer'
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_entity_type_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_entity_type_check
  CHECK (entity_type IN ('player', 'coach', 'team', 'community', 'venue', 'campus', 'school', 'organizer'));

-- 2. Tabel profile_ratings (Rating ESBR & OVR 40-99 terhubung langsung ke kartu)
CREATE TABLE IF NOT EXISTS public.profile_ratings (
  profile_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  entity_type VARCHAR(30) NOT NULL,
  esbr_points INT NOT NULL DEFAULT 1200,
  ovr INT NOT NULL DEFAULT 58 CHECK (ovr BETWEEN 40 AND 99),
  peak_ovr INT NOT NULL DEFAULT 58 CHECK (peak_ovr BETWEEN 40 AND 99),
  matches_played INT NOT NULL DEFAULT 0,
  wins INT NOT NULL DEFAULT 0,
  losses INT NOT NULL DEFAULT 0,
  draws INT NOT NULL DEFAULT 0,
  mvp_count INT NOT NULL DEFAULT 0,
  podium_count INT NOT NULL DEFAULT 0,
  is_provisional BOOLEAN NOT NULL DEFAULT TRUE,
  sub_stats_jsonb JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_match_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profile_ratings_entity_ovr
  ON public.profile_ratings (entity_type, ovr DESC, esbr_points DESC);

-- 3. Tabel tournaments (Klasifikasi Turnamen Lengkap oleh Event Organizer)
CREATE TABLE IF NOT EXISTS public.tournaments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_by_account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  slug VARCHAR(160) NOT NULL UNIQUE,
  title VARCHAR(180) NOT NULL,
  description TEXT,
  banner_url TEXT,
  game_id VARCHAR(50) NOT NULL REFERENCES public.games(id) ON DELETE RESTRICT,
  region_id VARCHAR(50) REFERENCES public.regions(id) ON DELETE SET NULL,
  venue_name VARCHAR(160),
  mode VARCHAR(20) NOT NULL DEFAULT 'online' CHECK (mode IN ('online', 'offline', 'hybrid')),

  -- Klasifikasi Kompetisi & Bobot Rating
  tier VARCHAR(30) NOT NULL DEFAULT 'tier_4_community'
    CHECK (tier IN ('unrated', 'tier_4_community', 'tier_3_regional', 'tier_2_provincial', 'tier_1_national')),
  entry_type VARCHAR(20) NOT NULL DEFAULT 'team' CHECK (entry_type IN ('solo', 'duo', 'team')),
  format VARCHAR(40) NOT NULL DEFAULT 'single_elimination'
    CHECK (format IN ('single_elimination', 'double_elimination', 'group_playoff', 'round_robin', 'swiss', 'battle_royale_points')),
  series_format VARCHAR(20) NOT NULL DEFAULT 'bo3'
    CHECK (series_format IN ('bo1', 'bo3', 'bo5', 'bo7', 'multi_lobby')),

  -- Kuota & Roster Lock
  max_participants INT NOT NULL DEFAULT 16 CHECK (max_participants BETWEEN 2 AND 512),
  min_roster_size INT NOT NULL DEFAULT 5 CHECK (min_roster_size BETWEEN 1 AND 10),
  max_roster_size INT NOT NULL DEFAULT 5 CHECK (max_roster_size BETWEEN 1 AND 12),
  max_subs INT NOT NULL DEFAULT 2 CHECK (max_subs BETWEEN 0 AND 5),
  allow_coach_slot BOOLEAN NOT NULL DEFAULT TRUE,

  -- Syarat Kelayakan Peserta
  require_verified_account BOOLEAN NOT NULL DEFAULT FALSE,
  region_restriction_id VARCHAR(50) REFERENCES public.regions(id) ON DELETE SET NULL,
  min_ovr INT CHECK (min_ovr IS NULL OR (min_ovr BETWEEN 40 AND 99)),
  max_ovr INT CHECK (max_ovr IS NULL OR (max_ovr BETWEEN 40 AND 99)),
  age_category VARCHAR(40) NOT NULL DEFAULT 'open',

  -- Biaya & Hadiah
  entry_fee_idr BIGINT NOT NULL DEFAULT 0 CHECK (entry_fee_idr >= 0),
  prize_pool_idr BIGINT NOT NULL DEFAULT 0 CHECK (prize_pool_idr >= 0),
  prize_distribution_jsonb JSONB NOT NULL DEFAULT '[]'::jsonb,

  -- Jadwal
  registration_open_at TIMESTAMPTZ,
  registration_close_at TIMESTAMPTZ,
  check_in_at TIMESTAMPTZ,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ,

  -- Regulasi & Form Pendaftaran Kustom EO
  rules_markdown TEXT,
  contact_link TEXT,
  custom_fields_jsonb JSONB NOT NULL DEFAULT '[]'::jsonb,

  -- Tata Kelola & Gerbang Anti-Boosting Rating
  is_rated BOOLEAN NOT NULL DEFAULT FALSE,
  rating_approval_status VARCHAR(30) NOT NULL DEFAULT 'not_applicable'
    CHECK (rating_approval_status IN ('not_applicable', 'pending_admin', 'approved', 'rejected')),
  approved_by_admin_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,

  -- Siklus Hidup Turnamen
  status VARCHAR(30) NOT NULL DEFAULT 'registration_open'
    CHECK (status IN ('draft', 'registration_open', 'registration_closed', 'ongoing', 'completed', 'cancelled')),
  mvp_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  podium_finalized_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tournaments_status_start ON public.tournaments (status, start_at DESC);
CREATE INDEX IF NOT EXISTS idx_tournaments_organizer ON public.tournaments (organizer_profile_id);
CREATE INDEX IF NOT EXISTS idx_tournaments_game ON public.tournaments (game_id);

-- 4. Tabel tournament_registrations (Pendaftaran Pemain Solo atau Tim + Roster)
CREATE TABLE IF NOT EXISTS public.tournament_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  participant_profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  registered_by_account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  entry_type VARCHAR(20) NOT NULL CHECK (entry_type IN ('solo', 'duo', 'team')),
  roster_player_ids UUID[] NOT NULL DEFAULT '{}'::uuid[],
  sub_player_ids UUID[] NOT NULL DEFAULT '{}'::uuid[],
  coach_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  custom_answers_jsonb JSONB NOT NULL DEFAULT '{}'::jsonb,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'checked_in', 'withdrawn', 'disqualified')),
  seed_number INT,
  final_placement INT,
  total_points NUMERIC(10, 2) NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_tournament_participant UNIQUE (tournament_id, participant_profile_id)
);

CREATE INDEX IF NOT EXISTS idx_tourn_reg_tournament ON public.tournament_registrations (tournament_id, status);
CREATE INDEX IF NOT EXISTS idx_tourn_reg_participant ON public.tournament_registrations (participant_profile_id);

-- 5. Tabel tournament_matches (Pertandingan H2H & Lobby Battle Royale)
CREATE TABLE IF NOT EXISTS public.tournament_matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  round_name VARCHAR(80) NOT NULL DEFAULT 'Babak Penyisihan',
  round_number INT NOT NULL DEFAULT 1,
  match_number INT NOT NULL DEFAULT 1,
  match_mode VARCHAR(20) NOT NULL DEFAULT 'head_to_head'
    CHECK (match_mode IN ('head_to_head', 'battle_royale_lobby')),
  side_a_registration_id UUID REFERENCES public.tournament_registrations(id) ON DELETE SET NULL,
  side_b_registration_id UUID REFERENCES public.tournament_registrations(id) ON DELETE SET NULL,
  score_a INT NOT NULL DEFAULT 0,
  score_b INT NOT NULL DEFAULT 0,
  winner_registration_id UUID REFERENCES public.tournament_registrations(id) ON DELETE SET NULL,
  is_draw BOOLEAN NOT NULL DEFAULT FALSE,
  lobby_results_jsonb JSONB NOT NULL DEFAULT '[]'::jsonb,
  mvp_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'live', 'completed', 'cancelled')),
  scheduled_at TIMESTAMPTZ,
  played_at TIMESTAMPTZ,
  rating_processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tourn_matches_tournament ON public.tournament_matches (tournament_id, round_number, match_number);

-- 6. Tabel match_player_stats (Statistik Opsional Hibrida per Pemain di Tiap Match)
CREATE TABLE IF NOT EXISTS public.match_player_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.tournament_matches(id) ON DELETE CASCADE,
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  registration_id UUID REFERENCES public.tournament_registrations(id) ON DELETE SET NULL,
  kills INT,
  deaths INT,
  assists INT,
  objective_score NUMERIC(6, 2),
  performance_score NUMERIC(4, 2) CHECK (performance_score IS NULL OR (performance_score BETWEEN 1.0 AND 10.0)),
  is_mvp BOOLEAN NOT NULL DEFAULT FALSE,
  rating_delta INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_match_player_stat UNIQUE (match_id, profile_id)
);

CREATE INDEX IF NOT EXISTS idx_match_player_stats_profile ON public.match_player_stats (profile_id);

-- 7. Tabel rating_history (Audit Ledger Immutable untuk Transparansi Rating)
CREATE TABLE IF NOT EXISTS public.rating_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  entity_type VARCHAR(30) NOT NULL,
  tournament_id UUID REFERENCES public.tournaments(id) ON DELETE SET NULL,
  match_id UUID REFERENCES public.tournament_matches(id) ON DELETE SET NULL,
  reason VARCHAR(60) NOT NULL,
  previous_points INT NOT NULL,
  new_points INT NOT NULL,
  delta INT NOT NULL,
  previous_ovr INT NOT NULL,
  new_ovr INT NOT NULL,
  breakdown_jsonb JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rating_history_profile ON public.rating_history (profile_id, created_at DESC);

-- 8. Seed Aturan Relasi untuk Event Organizer (Entitas #8)
INSERT INTO public.relation_rules
  (source_entity_type, target_entity_type, relation_type, requires_approval, max_active_limit, game_match_required, is_active)
VALUES
  ('organizer', 'venue', 'mitra_venue', TRUE, 20, FALSE, TRUE),
  ('organizer', 'community', 'mitra_komunitas', TRUE, 20, FALSE, TRUE),
  ('organizer', 'campus', 'mitra_kampus', TRUE, 20, FALSE, TRUE),
  ('organizer', 'school', 'mitra_sekolah', TRUE, 20, FALSE, TRUE),
  ('organizer', 'team', 'mitra_kompetisi', TRUE, 50, FALSE, TRUE),
  ('team', 'organizer', 'peserta_sirkuit', TRUE, 20, FALSE, TRUE),
  ('community', 'organizer', 'mitra_event', TRUE, 10, FALSE, TRUE),
  ('venue', 'organizer', 'tuan_rumah_event', TRUE, 20, FALSE, TRUE)
ON CONFLICT (source_entity_type, target_entity_type, relation_type) DO NOTHING;

-- 9. Row-Level Security (RLS) Policies
ALTER TABLE public.profile_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_player_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rating_history ENABLE ROW LEVEL SECURITY;

-- Public Read Policies (Transparansi Rating & Turnamen)
DROP POLICY IF EXISTS "Public can view profile ratings" ON public.profile_ratings;
CREATE POLICY "Public can view profile ratings" ON public.profile_ratings
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can view published tournaments" ON public.tournaments;
CREATE POLICY "Public can view published tournaments" ON public.tournaments
  FOR SELECT TO anon, authenticated
  USING (status <> 'draft' OR created_by_account_id = auth.uid());

DROP POLICY IF EXISTS "Public can view tournament registrations" ON public.tournament_registrations;
CREATE POLICY "Public can view tournament registrations" ON public.tournament_registrations
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can view tournament matches" ON public.tournament_matches;
CREATE POLICY "Public can view tournament matches" ON public.tournament_matches
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can view match player stats" ON public.match_player_stats;
CREATE POLICY "Public can view match player stats" ON public.match_player_stats
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can view rating history" ON public.rating_history;
CREATE POLICY "Public can view rating history" ON public.rating_history
  FOR SELECT TO anon, authenticated USING (true);

-- Note: All writes to profile_ratings, rating_history, tournaments, registrations, matches, and match_player_stats
-- are enforced server-side via authenticated Server Actions using createAdminClient() after strict ownership & Co-Manager validation,
-- guaranteeing zero client-side rating spoofing or unauthorized score manipulation.
