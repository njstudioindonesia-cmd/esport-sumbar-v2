-- ==============================================================================
-- ESPORT SUMBAR V10 - Database Migration:
-- 1. 5 Exclusive Admin-Granted Holographic Prestige Cards:
--    Black Card (#1) > Legends (#2) > Pro (#3) > Official (#4) > Gold Esport Sumbar (#5)
-- 2. Tamper-proof trigger guard (hanya platform_admin / service_role yang berhak memberi kartu)
-- 3. public.public_profiles view diperbarui DENGAN security_invoker = true (0 Security Advisor Error)
-- 4. Rating Purity Cleanup: reset rarity_tier atlet tanpa pertandingan (0 match) ke rookie (OVR 58)
-- ==============================================================================

-- 1. Kolom Kartu Khusus Hologram pada public.profiles
ALTER TABLE IF EXISTS public.profiles
  ADD COLUMN IF NOT EXISTS special_card_type VARCHAR(32) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS special_card_label VARCHAR(48) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS special_card_granted_by UUID DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS special_card_granted_at TIMESTAMPTZ DEFAULT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_special_card_type_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_special_card_type_check
      CHECK (
        special_card_type IS NULL
        OR special_card_type IN ('black_card', 'legends', 'pro', 'official', 'gold_esb')
      );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_profiles_special_card_type
  ON public.profiles (special_card_type, special_card_granted_at DESC)
  WHERE special_card_type IS NOT NULL;

-- 2. Proteksi Anti-Tamper Trigger pada kolom sistem & kartu khusus Admin-only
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

      IF NEW.entity_type IN ('organizer', 'community', 'school', 'campus', 'venue') THEN
        NEW.approval_status := 'pending_approval';
      ELSE
        NEW.approval_status := 'approved';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  -- TG_OP = 'UPDATE'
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

-- 3. Perbarui VIEW public.public_profiles dengan security_invoker = true & kolom kartu khusus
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

-- 4. Kemurnian Rating Atlet: atlet yang belum bertanding (0 match di profile_ratings)
--    tetap berada pada tier standar 'rookie' (OVR baseline 58), tidak naik hanya karena masuk tim.
UPDATE public.profiles p
SET rarity_tier = 'rookie',
    updated_at = NOW()
WHERE p.entity_type = 'player'
  AND p.rarity_tier <> 'rookie'
  AND NOT EXISTS (
    SELECT 1 FROM public.profile_ratings pr
    WHERE pr.profile_id = p.id AND COALESCE(pr.matches_played, 0) > 0
  );

-- 5. Perbaikan Trigger Audit Log agar penghapusan akun (ON DELETE SET NULL) berjalan mulus
--    tanpa pernah memicu error P0001 atau memblokir email pemain, sambil tetap menjaga
--    integritas append-only audit_logs (melarang DELETE atau ubah isi log).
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
