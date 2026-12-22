-- ==============================================================================
-- ESPORT SUMBAR V9 - Database Migration: Supabase Security Advisor Zero-Error
-- & Defense-in-Depth Hardening (100% Idempotent)
-- ==============================================================================
-- Mengatasi seluruh temuan Supabase Security Advisor:
--   1. ERROR: Security Definer View pada public.public_profiles -> security_invoker = true
--   2. ERROR: RLS Disabled in Public pada public.entity_relations -> ENABLE RLS + Policies ketat
--   3. WARN (5x): Function Search Path Mutable -> SET search_path = public, pg_temp
--   4. WARN (18x): Public / Signed-In Can Execute SECURITY DEFINER Trigger/Admin Functions
--   5. WARN (3x): Public Bucket Allows Listing pada avatars, gallery, public-media
--   6. BONUS: Defense-in-depth RLS UPDATE pada public.notifications_queue untuk pemilik akun
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. FIX ERROR #1: public.public_profiles -> security_invoker = true
-- ------------------------------------------------------------------------------
ALTER VIEW IF EXISTS public.public_profiles SET (security_invoker = true);

-- Pastikan public.profiles, regions, dan games tetap dapat dibaca publik secara aman
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'profiles'
      AND policyname = 'Public can view published profiles'
  ) THEN
    CREATE POLICY "Public can view published profiles"
      ON public.profiles FOR SELECT
      TO public
      USING (is_published = TRUE AND verification_status <> 'suspended');
  END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 2. FIX ERROR #2: Aktifkan RLS pada public.entity_relations + Kebijakan Ketat
-- ------------------------------------------------------------------------------
ALTER TABLE IF EXISTS public.entity_relations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view active relations" ON public.entity_relations;
CREATE POLICY "Public can view active relations"
  ON public.entity_relations FOR SELECT
  TO public
  USING (status = 'active');

DROP POLICY IF EXISTS "Involved profiles can view pending relations" ON public.entity_relations;
CREATE POLICY "Involved profiles can view pending relations"
  ON public.entity_relations FOR SELECT
  TO authenticated
  USING (
    source_profile_id IN (SELECT id FROM public.profiles WHERE account_id = auth.uid())
    OR target_profile_id IN (SELECT id FROM public.profiles WHERE account_id = auth.uid())
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS "Service role full access entity_relations" ON public.entity_relations;
CREATE POLICY "Service role full access entity_relations"
  ON public.entity_relations FOR ALL
  TO service_role
  USING (TRUE)
  WITH CHECK (TRUE);

-- ------------------------------------------------------------------------------
-- 3. FIX 5 WARNINGS: Function Search Path Mutable
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  fn_rec RECORD;
BEGIN
  FOR fn_rec IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN (
        'cascade_end_relations_on_profile_state',
        'prevent_audit_logs_tampering',
        'update_updated_at_column',
        'get_auth_region_id',
        'get_auth_role',
        'prevent_entity_type_change'
      )
  LOOP
    EXECUTE format('ALTER FUNCTION %s SET search_path = public, pg_temp', fn_rec.sig);
  END LOOP;
END $$;

-- ------------------------------------------------------------------------------
-- 4. FIX 18 WARNINGS: Cabut EXECUTE dari PUBLIC/anon/authenticated pada
--    fungsi TRIGGER & fungsi Admin-only SECURITY DEFINER
--    (Trigger PostgreSQL tetap berjalan normal tanpa izin EXECUTE publik)
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  fn_rec RECORD;
BEGIN
  FOR fn_rec IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN (
        'cascade_end_relations_on_suspend_or_delete',
        'handle_new_user',
        'protect_account_role_escalation',
        'protect_account_system_columns',
        'protect_achievement_validation',
        'protect_profile_system_columns',
        'protect_profile_verification_columns',
        'trg_fn_auto_esport_id',
        'transition_verification'
      )
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', fn_rec.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', fn_rec.sig);
  END LOOP;
END $$;

-- ------------------------------------------------------------------------------
-- 5. FIX 3 WARNINGS: Public Bucket Allows Listing (avatars, gallery, public-media)
--    Catatan: URL CDN publik (/storage/v1/object/public/<bucket>/...) tetap
--    dapat diakses semua pengunjung tanpa policy SELECT terbuka pada storage.objects.
--    Policy SELECT hanya dibatasi ke folder milik user sendiri (auth.uid()).
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Avatars are publicly readable" ON storage.objects;
DROP POLICY IF EXISTS "Gallery is publicly readable" ON storage.objects;
DROP POLICY IF EXISTS "Public read public-media" ON storage.objects;

DROP POLICY IF EXISTS "Users can list own avatars folder" ON storage.objects;
CREATE POLICY "Users can list own avatars folder"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can list own gallery folder" ON storage.objects;
CREATE POLICY "Users can list own gallery folder"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'gallery'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can list own public-media folder" ON storage.objects;
CREATE POLICY "Users can list own public-media folder"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'public-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ------------------------------------------------------------------------------
-- 6. BONUS DEFENSE-IN-DEPTH: Izinkan pemilik akun memperbarui is_read notifikasinya
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications_queue;
CREATE POLICY "Users can update own notifications"
  ON public.notifications_queue FOR UPDATE
  TO authenticated
  USING (account_id = auth.uid())
  WITH CHECK (account_id = auth.uid());

-- Reload PostgREST schema cache agar perubahan segera aktif
NOTIFY pgrst, 'reload schema';
