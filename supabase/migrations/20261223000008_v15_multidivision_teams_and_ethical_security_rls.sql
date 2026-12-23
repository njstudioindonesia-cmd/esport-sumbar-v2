-- ==============================================================================
-- ESPORT SUMBAR V15 - MASTER DATABASE MIGRATION:
-- 1. Unlimited Multi-Division Esport Clubs (team_group_id + division_label)
--    with independent Card, Roster & ESBR Rating per Game Division
-- 2. Restore Strict Same-Game Matching on player/coach <-> team relations
-- 3. UU PDP Minor (<18) Avatar Masking Function (SECURITY DEFINER) +
--    Rebuilt public.public_profiles (security_invoker = true, approval_status enforced)
-- 4. Ethical Hacker RLS Hardening (Drop 3 legacy permissive policies, lock
--    tournament_registrations PII, player_connections/profile_likes ownership,
--    user_reports anti-flood, memberships anti-self-accept)
-- 5. Sync Official Brand Contact Defaults (@esport.sumbar, 089514236189, esportssumbar@gmail.com)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. KOLOM MULTI-DIVISI TIM PADA public.profiles (UNLIMITED DIVISIONS PER CLUB)
-- ------------------------------------------------------------------------------
ALTER TABLE IF EXISTS public.profiles
  ADD COLUMN IF NOT EXISTS team_group_id UUID DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS division_label VARCHAR(80) DEFAULT NULL;

UPDATE public.profiles
SET team_group_id = id
WHERE entity_type = 'team'
  AND team_group_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_team_group_id
  ON public.profiles (team_group_id)
  WHERE team_group_id IS NOT NULL;

-- Cegah duplikasi divisi aktif pada game yang sama dalam 1 klub, tetapi izinkan unlimited game berbeda
CREATE UNIQUE INDEX IF NOT EXISTS uq_team_group_game_division
  ON public.profiles (team_group_id, main_game_id)
  WHERE entity_type = 'team'
    AND team_group_id IS NOT NULL
    AND main_game_id IS NOT NULL
    AND verification_status <> 'suspended';

-- ------------------------------------------------------------------------------
-- 2. KEMBALIKAN KETEGASAN CABANG GAME SAMA UNTUK ROSTER TIM & PELATIH TIM
-- ------------------------------------------------------------------------------
UPDATE public.relation_rules
SET game_match_required = TRUE
WHERE (source_entity_type = 'player' AND target_entity_type = 'team' AND relation_type = 'anggota')
   OR (source_entity_type = 'coach' AND target_entity_type = 'team' AND relation_type = 'pelatih');

-- ------------------------------------------------------------------------------
-- 3. FUNGSI UU PDP ANAK (<18 TANPA PERSETUJUAN WALI) + REBUILD public_profiles
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_account_minor_unconsented(p_account_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.accounts a
    WHERE a.id = p_account_id
      AND a.birth_date IS NOT NULL
      AND age(CURRENT_DATE, a.birth_date) < interval '18 years'
      AND NOT EXISTS (
        SELECT 1
        FROM public.guardian_consents gc
        WHERE gc.account_id = a.id
      )
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_account_minor_unconsented(UUID) TO anon, authenticated, service_role;

DROP VIEW IF EXISTS public.public_profiles;
CREATE VIEW public.public_profiles
WITH (security_invoker = true) AS
SELECT
  p.id,
  p.account_id,
  p.entity_type,
  p.esport_id,
  p.slug,
  CASE
    WHEN (p.visibility_jsonb->>'realName')::boolean = FALSE AND p.ign IS NOT NULL AND p.ign <> '' THEN p.ign
    ELSE p.display_name
  END AS display_name,
  p.ign,
  p.region_id,
  r.name AS region_name,
  r.code AS region_code,
  r.type AS region_type,
  p.main_game_id,
  g.name AS main_game_name,
  g.short_name AS main_game_short,
  p.role_name,
  CASE
    WHEN public.is_account_minor_unconsented(p.account_id) THEN NULL
    ELSE COALESCE(p.avatar_url, p.avatar_path)
  END AS avatar_url,
  CASE
    WHEN public.is_account_minor_unconsented(p.account_id) THEN NULL
    ELSE COALESCE(p.avatar_url, p.avatar_path)
  END AS avatar_path,
  COALESCE(p.cover_url, p.cover_path) AS cover_url,
  COALESCE(p.cover_url, p.cover_path) AS cover_path,
  p.bio,
  p.social_links_jsonb,
  p.attributes,
  p.visibility_jsonb,
  p.verification_status,
  p.verified_at,
  p.verification_expires_at,
  p.verified_badge_no,
  p.approval_status,
  p.rarity_tier,
  p.special_card_type,
  p.special_card_label,
  p.special_card_granted_at,
  p.team_group_id,
  p.division_label,
  COALESCE(p.likes_count, 0) AS likes_count,
  COALESCE(p.followers_count, 0) AS followers_count,
  COALESCE(p.following_count, 0) AS following_count,
  p.completeness_score,
  p.is_demo,
  p.is_published,
  p.created_at,
  p.updated_at
FROM public.profiles p
LEFT JOIN public.regions r ON p.region_id = r.id
LEFT JOIN public.games g ON p.main_game_id = g.id
WHERE p.is_published = TRUE
  AND p.verification_status NOT IN ('draft', 'suspended')
  AND (p.approval_status IS NULL OR p.approval_status = 'approved');

GRANT SELECT ON public.public_profiles TO anon, authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 4. ETHICAL HACKER RLS HARDENING (HAPUS POLICY WARISAN & KUNCI PII)
-- ------------------------------------------------------------------------------
-- C-02: Hapus tepat 3 nama policy warisan yang belum terhapus sebelumnya
DROP POLICY IF EXISTS "Allow system and transition functions to insert audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Users can submit verification request" ON public.verification_requests;
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;

-- Pastikan SELECT publik pada profiles selalu menyaring approval_status & status draft/suspended
DROP POLICY IF EXISTS "Public can view published profiles" ON public.profiles;
CREATE POLICY "Public can view published profiles"
  ON public.profiles FOR SELECT
  USING (
    (
      is_published = TRUE
      AND verification_status NOT IN ('draft', 'suspended')
      AND (approval_status IS NULL OR approval_status = 'approved')
    )
    OR account_id = auth.uid()
    OR public.is_platform_admin()
  );

-- H-01: Kunci SELECT tournament_registrations agar custom_answers_jsonb (PII/WA/bukti bayar) tidak bocor ke publik
DROP POLICY IF EXISTS "Public can view tournament registrations" ON public.tournament_registrations;
CREATE POLICY "Authorized parties can view tournament registrations"
  ON public.tournament_registrations FOR SELECT
  TO authenticated
  USING (
    registered_by_account_id = auth.uid()
    OR public.is_platform_admin()
    OR EXISTS (
      SELECT 1
      FROM public.tournaments t
      JOIN public.profiles org ON org.id = t.organizer_profile_id
      WHERE t.id = tournament_registrations.tournament_id
        AND (
          org.account_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM public.profile_managers pm
            WHERE pm.profile_id = org.id AND pm.account_id = auth.uid()
          )
        )
    )
  );

-- H-03: Kunci ownership follower_profile_id & liker_profile_id + cegah self-like/follow & akun banned
DROP POLICY IF EXISTS "Authenticated users manage own connections" ON public.player_connections;
CREATE POLICY "Authenticated users manage own connections"
  ON public.player_connections FOR INSERT
  TO authenticated
  WITH CHECK (
    follower_account_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.accounts a
      WHERE a.id = auth.uid() AND COALESCE(a.is_active, TRUE) = TRUE
    )
    AND EXISTS (
      SELECT 1 FROM public.profiles fp
      WHERE fp.id = follower_profile_id AND fp.account_id = auth.uid()
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.profiles tp
      WHERE tp.id = target_profile_id AND tp.account_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Authenticated users insert own likes" ON public.profile_likes;
CREATE POLICY "Authenticated users insert own likes"
  ON public.profile_likes FOR INSERT
  TO authenticated
  WITH CHECK (
    liker_account_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.accounts a
      WHERE a.id = auth.uid() AND COALESCE(a.is_active, TRUE) = TRUE
    )
    AND (
      liker_profile_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.profiles lp
        WHERE lp.id = liker_profile_id AND lp.account_id = auth.uid()
      )
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.profiles tp
      WHERE tp.id = profile_id AND tp.account_id = auth.uid()
    )
  );

-- H-07: Cegah flooding anonim langsung ke REST user_reports
DROP POLICY IF EXISTS "Anyone can submit a report" ON public.user_reports;
DROP POLICY IF EXISTS "Public can insert user reports" ON public.user_reports;
CREATE POLICY "Authenticated users submit own reports"
  ON public.user_reports FOR INSERT
  TO authenticated
  WITH CHECK (reporter_id = auth.uid());

-- H-02: Kunci tabel warisan memberships dari self-acceptance
DROP POLICY IF EXISTS "Org owners can update memberships" ON public.memberships;
DROP POLICY IF EXISTS "Users can update own memberships" ON public.memberships;
CREATE POLICY "Only admin manages legacy memberships"
  ON public.memberships FOR UPDATE
  TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

-- ------------------------------------------------------------------------------
-- 5. SINKRONISASI KONTAK RESMI TERBARU PADA site_settings
-- ------------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'site_settings'
  ) THEN
    UPDATE public.site_settings
    SET
      contact_email = 'esportssumbar@gmail.com',
      contact_phone = '+62 895-1423-6189',
      social_links_jsonb = jsonb_build_array(
        jsonb_build_object('platform', 'instagram', 'url', 'https://instagram.com/esport.sumbar', 'label', '@esport.sumbar'),
        jsonb_build_object('platform', 'whatsapp', 'url', 'https://wa.me/6289514236189', 'label', '0895-1423-6189')
      ),
      updated_at = NOW()
    WHERE TRUE;
  END IF;
END;
$$;

NOTIFY pgrst, 'reload schema';
