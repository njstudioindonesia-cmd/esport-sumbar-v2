-- ==============================================================================
-- ESPORT SUMBAR V11 - MASTER DATABASE MIGRATION:
-- 1. Player-to-Player Instant Connections (1-way Follow/Pertemanan) + Zero-Bloat Counters
-- 2. Public Profile Likes (1x per account per profile) + Atomic Counters
-- 3. Explicit Admin Ban Metadata on public.accounts (banned_at, banned_until, banned_reason, banned_by)
-- 4. Updated public_profiles VIEW (security_invoker = true, 0 Security Advisor errors)
-- 5. Zero-Bloat Scalability Aggregation RPCs (get_platform_stats_agg & get_region_map_stats_agg)
--    supporting 1,000,000+ accounts without PostgREST 1,000-row cap
-- 6. Safe Audit Log Append-Only Trigger (FOR EACH ROW so ON DELETE SET NULL never blocks)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. KOLOM METADATA BAN PADA public.accounts & COUNTER SOSIAL PADA public.profiles
-- ------------------------------------------------------------------------------
ALTER TABLE IF EXISTS public.accounts
  ADD COLUMN IF NOT EXISTS banned_at TIMESTAMPTZ DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS banned_until TIMESTAMPTZ DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS banned_reason TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS banned_by UUID DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_accounts_active_created
  ON public.accounts (is_active, created_at DESC);

ALTER TABLE IF EXISTS public.profiles
  ADD COLUMN IF NOT EXISTS likes_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS followers_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS following_count INTEGER NOT NULL DEFAULT 0;

-- Pastikan kolom kartu khusus V10 juga tersedia secara idempoten
ALTER TABLE IF EXISTS public.profiles
  ADD COLUMN IF NOT EXISTS special_card_type VARCHAR(32) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS special_card_label VARCHAR(48) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS special_card_granted_by UUID DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS special_card_granted_at TIMESTAMPTZ DEFAULT NULL;

-- ------------------------------------------------------------------------------
-- 2. TABEL KONEKSI PERTEMANAN 1-ARAH (public.player_connections)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.player_connections (
  follower_account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  follower_profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (follower_account_id, target_profile_id),
  CONSTRAINT chk_player_connections_no_self CHECK (follower_profile_id <> target_profile_id)
);

CREATE INDEX IF NOT EXISTS idx_player_connections_target
  ON public.player_connections (target_profile_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_player_connections_follower_profile
  ON public.player_connections (follower_profile_id, created_at DESC);

ALTER TABLE public.player_connections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read player connections" ON public.player_connections;
CREATE POLICY "Public can read player connections"
  ON public.player_connections FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Authenticated users manage own connections" ON public.player_connections;
CREATE POLICY "Authenticated users manage own connections"
  ON public.player_connections FOR INSERT
  TO authenticated
  WITH CHECK (follower_account_id = auth.uid());

DROP POLICY IF EXISTS "Authenticated users delete own connections" ON public.player_connections;
CREATE POLICY "Authenticated users delete own connections"
  ON public.player_connections FOR DELETE
  TO authenticated
  USING (follower_account_id = auth.uid() OR public.is_platform_admin());

-- Atomic counter trigger untuk followers_count & following_count
CREATE OR REPLACE FUNCTION public.sync_player_connection_counters()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.profiles
      SET followers_count = GREATEST(0, COALESCE(followers_count, 0) + 1)
      WHERE id = NEW.target_profile_id;
    UPDATE public.profiles
      SET following_count = GREATEST(0, COALESCE(following_count, 0) + 1)
      WHERE id = NEW.follower_profile_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.profiles
      SET followers_count = GREATEST(0, COALESCE(followers_count, 0) - 1)
      WHERE id = OLD.target_profile_id;
    UPDATE public.profiles
      SET following_count = GREATEST(0, COALESCE(following_count, 0) - 1)
      WHERE id = OLD.follower_profile_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_player_connection_counters() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_player_connection_counters() TO service_role;

DROP TRIGGER IF EXISTS trg_sync_player_connection_counters ON public.player_connections;
CREATE TRIGGER trg_sync_player_connection_counters
  AFTER INSERT OR DELETE ON public.player_connections
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_player_connection_counters();

-- ------------------------------------------------------------------------------
-- 3. TABEL LIKE PROFIL PUBLIK (public.profile_likes)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profile_likes (
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  liker_account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  liker_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (profile_id, liker_account_id)
);

CREATE INDEX IF NOT EXISTS idx_profile_likes_profile_recent
  ON public.profile_likes (profile_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_profile_likes_liker
  ON public.profile_likes (liker_account_id);

ALTER TABLE public.profile_likes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read profile likes" ON public.profile_likes;
CREATE POLICY "Public can read profile likes"
  ON public.profile_likes FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Authenticated users insert own likes" ON public.profile_likes;
CREATE POLICY "Authenticated users insert own likes"
  ON public.profile_likes FOR INSERT
  TO authenticated
  WITH CHECK (liker_account_id = auth.uid());

DROP POLICY IF EXISTS "Authenticated users delete own likes" ON public.profile_likes;
CREATE POLICY "Authenticated users delete own likes"
  ON public.profile_likes FOR DELETE
  TO authenticated
  USING (liker_account_id = auth.uid() OR public.is_platform_admin());

-- Atomic counter trigger untuk likes_count
CREATE OR REPLACE FUNCTION public.sync_profile_likes_counter()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.profiles
      SET likes_count = GREATEST(0, COALESCE(likes_count, 0) + 1)
      WHERE id = NEW.profile_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.profiles
      SET likes_count = GREATEST(0, COALESCE(likes_count, 0) - 1)
      WHERE id = OLD.profile_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_profile_likes_counter() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_profile_likes_counter() TO service_role;

DROP TRIGGER IF EXISTS trg_sync_profile_likes_counter ON public.profile_likes;
CREATE TRIGGER trg_sync_profile_likes_counter
  AFTER INSERT OR DELETE ON public.profile_likes
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_profile_likes_counter();

-- ------------------------------------------------------------------------------
-- 4. PROTEKSI ANTI-SPOOF COUNTER SOSIAL & KOLOM SISTEM PADA public.profiles
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.protect_profile_system_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_jwt_role TEXT := COALESCE(current_setting('request.jwt.claim.role', TRUE), '');
  v_is_privileged BOOLEAN :=
    (v_jwt_role = 'service_role')
    OR (current_user IN ('postgres', 'supabase_admin'))
    OR public.is_platform_admin();
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NOT v_is_privileged THEN
      NEW.verification_status := 'unverified';
      NEW.verified_at := NULL;
      NEW.verification_expires_at := NULL;
      NEW.verified_badge_no := NULL;
      NEW.rarity_tier := 'rookie';
      NEW.is_demo := FALSE;
      NEW.approved_by_admin_id := NULL;
      NEW.approved_at := NULL;
      NEW.approval_notes := NULL;
      NEW.special_card_type := NULL;
      NEW.special_card_label := NULL;
      NEW.special_card_granted_by := NULL;
      NEW.special_card_granted_at := NULL;
      NEW.likes_count := 0;
      NEW.followers_count := 0;
      NEW.following_count := 0;

      IF NEW.entity_type IN ('organizer', 'community', 'school', 'campus', 'venue') THEN
        NEW.approval_status := 'pending_approval';
      ELSE
        NEW.approval_status := 'approved';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  IF NOT v_is_privileged THEN
    IF NEW.verification_status IS DISTINCT FROM OLD.verification_status THEN
      IF NOT (
        OLD.verification_status IN ('unverified', 'revision_requested', 'revision', 'revision_needed', 'rejected')
        AND NEW.verification_status = 'submitted'
      ) THEN
        RAISE EXCEPTION 'Unauthorized modification of verification_status';
      END IF;
    END IF;

    IF NEW.verified_at IS DISTINCT FROM OLD.verified_at
       OR NEW.verification_expires_at IS DISTINCT FROM OLD.verification_expires_at
       OR NEW.verified_badge_no IS DISTINCT FROM OLD.verified_badge_no
       OR NEW.rarity_tier IS DISTINCT FROM OLD.rarity_tier
       OR NEW.approval_status IS DISTINCT FROM OLD.approval_status
       OR NEW.approved_by_admin_id IS DISTINCT FROM OLD.approved_by_admin_id
       OR NEW.approved_at IS DISTINCT FROM OLD.approved_at
       OR NEW.is_demo IS DISTINCT FROM OLD.is_demo
       OR NEW.special_card_type IS DISTINCT FROM OLD.special_card_type
       OR NEW.special_card_label IS DISTINCT FROM OLD.special_card_label
       OR NEW.special_card_granted_by IS DISTINCT FROM OLD.special_card_granted_by
       OR NEW.special_card_granted_at IS DISTINCT FROM OLD.special_card_granted_at
       OR NEW.likes_count IS DISTINCT FROM OLD.likes_count
       OR NEW.followers_count IS DISTINCT FROM OLD.followers_count
       OR NEW.following_count IS DISTINCT FROM OLD.following_count
    THEN
      RAISE EXCEPTION 'Unauthorized modification of protected profile system columns';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_profile_system_columns() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.protect_profile_system_columns() TO service_role;

DROP TRIGGER IF EXISTS trg_protect_profile_system_columns ON public.profiles;
CREATE TRIGGER trg_protect_profile_system_columns
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_system_columns();

-- ------------------------------------------------------------------------------
-- 5. PERBARUI VIEW public.public_profiles (security_invoker = true)
-- ------------------------------------------------------------------------------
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
    WHEN (a.birth_date IS NOT NULL AND age(CURRENT_DATE, a.birth_date) < interval '18 years')
         AND gc.id IS NULL
    THEN NULL
    ELSE COALESCE(p.avatar_url, p.avatar_path)
  END AS avatar_url,
  CASE
    WHEN (a.birth_date IS NOT NULL AND age(CURRENT_DATE, a.birth_date) < interval '18 years')
         AND gc.id IS NULL
    THEN NULL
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
LEFT JOIN public.accounts a ON p.account_id = a.id
LEFT JOIN LATERAL (
  SELECT id FROM public.guardian_consents gc_inner
  WHERE gc_inner.account_id = a.id
  LIMIT 1
) gc ON TRUE
WHERE p.is_published = TRUE
  AND p.verification_status NOT IN ('draft', 'suspended');

GRANT SELECT ON public.public_profiles TO anon, authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 6. ZERO-BLOAT SCALABILITY RPCs (SKALA HINGGA JUTAAN AKUN TANPA BATAS 1000 BARIS)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_platform_stats_agg(p_include_demo BOOLEAN DEFAULT FALSE)
RETURNS TABLE (
  total_entities BIGINT,
  total_players BIGINT,
  total_coaches BIGINT,
  total_teams BIGINT,
  total_communities BIGINT,
  total_venues BIGINT,
  total_campuses BIGINT,
  total_schools BIGINT,
  total_organizers BIGINT,
  active_regions BIGINT,
  verified_count BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    COUNT(*)::BIGINT AS total_entities,
    COUNT(*) FILTER (WHERE p.entity_type = 'player')::BIGINT AS total_players,
    COUNT(*) FILTER (WHERE p.entity_type = 'coach')::BIGINT AS total_coaches,
    COUNT(*) FILTER (WHERE p.entity_type = 'team')::BIGINT AS total_teams,
    COUNT(*) FILTER (WHERE p.entity_type = 'community')::BIGINT AS total_communities,
    COUNT(*) FILTER (WHERE p.entity_type = 'venue')::BIGINT AS total_venues,
    COUNT(*) FILTER (WHERE p.entity_type = 'campus')::BIGINT AS total_campuses,
    COUNT(*) FILTER (WHERE p.entity_type = 'school')::BIGINT AS total_schools,
    COUNT(*) FILTER (WHERE p.entity_type = 'organizer')::BIGINT AS total_organizers,
    COUNT(DISTINCT p.region_id)::BIGINT AS active_regions,
    COUNT(*) FILTER (WHERE p.verification_status = 'verified')::BIGINT AS verified_count
  FROM public.profiles p
  WHERE p.is_published = TRUE
    AND p.verification_status NOT IN ('draft', 'suspended')
    AND (p.approval_status IS NULL OR p.approval_status = 'approved')
    AND (p_include_demo = TRUE OR COALESCE(p.is_demo, FALSE) = FALSE);
$$;

GRANT EXECUTE ON FUNCTION public.get_platform_stats_agg(BOOLEAN) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_region_map_stats_agg(p_include_demo BOOLEAN DEFAULT FALSE)
RETURNS TABLE (
  region_id VARCHAR(50),
  region_name VARCHAR(150),
  region_code VARCHAR(10),
  region_slug VARCHAR(150),
  region_type VARCHAR(20),
  total_entities BIGINT,
  players BIGINT,
  teams BIGINT,
  venues BIGINT,
  verified BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    r.id AS region_id,
    r.name AS region_name,
    r.code AS region_code,
    r.slug AS region_slug,
    r.type AS region_type,
    COUNT(p.id)::BIGINT AS total_entities,
    COUNT(p.id) FILTER (WHERE p.entity_type = 'player')::BIGINT AS players,
    COUNT(p.id) FILTER (WHERE p.entity_type = 'team')::BIGINT AS teams,
    COUNT(p.id) FILTER (WHERE p.entity_type = 'venue')::BIGINT AS venues,
    COUNT(p.id) FILTER (WHERE p.verification_status = 'verified')::BIGINT AS verified
  FROM public.regions r
  LEFT JOIN public.profiles p
    ON p.region_id = r.id
    AND p.is_published = TRUE
    AND p.verification_status NOT IN ('draft', 'suspended')
    AND (p.approval_status IS NULL OR p.approval_status = 'approved')
    AND (p_include_demo = TRUE OR COALESCE(p.is_demo, FALSE) = FALSE)
  GROUP BY r.id, r.name, r.code, r.slug, r.type
  ORDER BY r.name;
$$;

GRANT EXECUTE ON FUNCTION public.get_region_map_stats_agg(BOOLEAN) TO anon, authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 7. AUDIT LOG TRIGGER AMAN (FOR EACH ROW) — MENDUKUNG HARD DELETE ACCOUNTS
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_audit_logs_tampering()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Audit Log bersifat append-only dan tidak dapat dihapus.';
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF (NEW.id IS DISTINCT FROM OLD.id OR
        NEW.occurred_at IS DISTINCT FROM OLD.occurred_at OR
        NEW.action IS DISTINCT FROM OLD.action OR
        NEW.target_type IS DISTINCT FROM OLD.target_type OR
        NEW.target_id IS DISTINCT FROM OLD.target_id OR
        NEW.metadata_jsonb IS DISTINCT FROM OLD.metadata_jsonb) THEN
      RAISE EXCEPTION 'Audit Log bersifat append-only dan isinya tidak dapat dimanipulasi.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_audit_tampering ON public.audit_logs;
CREATE TRIGGER trg_prevent_audit_tampering
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_audit_logs_tampering();

NOTIFY pgrst, 'reload schema';
