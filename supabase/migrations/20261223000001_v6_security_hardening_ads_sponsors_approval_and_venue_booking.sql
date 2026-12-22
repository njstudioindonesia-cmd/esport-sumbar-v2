-- =============================================================================
-- ESPORT SUMBAR V6 MASTER MIGRATION (100% SELF-CONTAINED, IDEMPOTENT & LOW-BLOAT)
-- 0. Prasyarat CMS & Banners (aman bila migrasi V3 CMS belum pernah dijalankan)
-- 1. Super Security & RLS Hardening (Fixes C-03, C-04, C-07, C-08, H-07, H-08, H-09, L-04)
-- 2. Institutional / Organization Admin Approval Gate + Terms Acceptance
-- 3. Rich Profile Customization (cover_url, social_links_jsonb) & Storage Bucket 4MB
-- 4. Rating Engine Drift Fix (base_team_esbr_points)
-- 5. 3-Tier Advertising Platform (Premium/Standard/Basic) + Daily Rollup Insights + Sponsor Logos
-- 6. Indonesian Warnet / PC Rental Venue Booking Engine (Zero-Slot-Bloat Interval Architecture)
-- =============================================================================

-- =============================================================================
-- PART 0: PRASYARAT FUNGSI ADMIN & TABEL CMS / BANNERS (IDEMPOTEN)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.accounts
    WHERE id = auth.uid()
      AND role = 'platform_admin'
      AND COALESCE(is_active, TRUE) = TRUE
  );
$$;

-- Pastikan tabel pengaturan situs & CMS dasar tersedia (aman bila sudah ada)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  site_name TEXT NOT NULL DEFAULT 'ESPORT SUMBAR',
  tagline TEXT NOT NULL DEFAULT 'Pusat Ekosistem & Identitas Digital Atlet Sumatera Barat',
  contact_email TEXT DEFAULT 'kontak@esportsumbar.com',
  contact_phone TEXT DEFAULT '+62 751 123456',
  contact_address TEXT DEFAULT 'Padang, Sumatera Barat, Indonesia',
  legal_entity_name TEXT NOT NULL DEFAULT 'Pengprov ESI Sumatera Barat',
  copyright_year INT NOT NULL DEFAULT 2026,
  maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE,
  registration_open BOOLEAN NOT NULL DEFAULT TRUE,
  announcement_banner JSONB DEFAULT NULL,
  social_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  metadata_defaults JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES auth.users(id)
);

INSERT INTO public.site_settings (id, site_name, tagline, legal_entity_name, copyright_year)
VALUES ('default', 'ESPORT SUMBAR', 'Pusat Ekosistem & Identitas Digital Atlet Sumatera Barat', 'Pengprov ESI Sumatera Barat', 2026)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.content_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page TEXT NOT NULL,
  slot TEXT NOT NULL,
  type TEXT NOT NULL,
  title TEXT,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  order_index INT NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  current_version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES auth.users(id),
  CONSTRAINT uq_content_block_page_slot UNIQUE (page, slot)
);

CREATE TABLE IF NOT EXISTS public.content_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_block_id UUID NOT NULL REFERENCES public.content_blocks(id) ON DELETE CASCADE,
  version INT NOT NULL,
  content JSONB NOT NULL,
  change_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  CONSTRAINT uq_content_revision UNIQUE (content_block_id, version)
);

CREATE TABLE IF NOT EXISTS public.banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  placement TEXT NOT NULL DEFAULT 'home_premium_prime',
  desktop_image_url TEXT NOT NULL,
  mobile_image_url TEXT NOT NULL,
  alt_text TEXT NOT NULL,
  target_url TEXT,
  open_in_new_tab BOOLEAN NOT NULL DEFAULT TRUE,
  is_ad BOOLEAN NOT NULL DEFAULT TRUE,
  sponsor_name TEXT,
  priority INT NOT NULL DEFAULT 0,
  target_device TEXT NOT NULL DEFAULT 'all' CHECK (target_device IN ('all', 'desktop', 'mobile')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'published', 'ended', 'archived')),
  start_at TIMESTAMPTZ,
  end_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

CREATE TABLE IF NOT EXISTS public.banner_stats_daily (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  banner_id UUID NOT NULL REFERENCES public.banners(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  impressions INT NOT NULL DEFAULT 0,
  clicks INT NOT NULL DEFAULT 0,
  unique_impressions INT NOT NULL DEFAULT 0,
  CONSTRAINT uq_banner_stats_daily UNIQUE (banner_id, date)
);

CREATE TABLE IF NOT EXISTS public.nav_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location TEXT NOT NULL CHECK (location IN ('header', 'footer_col1', 'footer_col2', 'footer_col3', 'footer_legal')),
  label TEXT NOT NULL,
  href TEXT NOT NULL,
  order_index INT NOT NULL DEFAULT 0,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  is_external BOOLEAN NOT NULL DEFAULT FALSE,
  target_role TEXT DEFAULT 'all',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.legal_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  summary TEXT,
  content_markdown TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT '1.0',
  effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
  is_reviewed_by_legal BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES auth.users(id)
);

CREATE TABLE IF NOT EXISTS public.faq_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL DEFAULT 'umum',
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  order_index INT NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.feature_flags (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  owner_only BOOLEAN NOT NULL DEFAULT FALSE,
  percentage INT NOT NULL DEFAULT 100 CHECK (percentage >= 0 AND percentage <= 100),
  attributes JSONB DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES auth.users(id)
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banner_stats_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nav_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legal_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faq_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read site settings" ON public.site_settings;
CREATE POLICY "Public read site settings" ON public.site_settings FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "Admin manage site settings" ON public.site_settings;
CREATE POLICY "Admin manage site settings" ON public.site_settings FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

DROP POLICY IF EXISTS "Public read published content blocks" ON public.content_blocks;
CREATE POLICY "Public read published content blocks" ON public.content_blocks FOR SELECT USING (is_published = TRUE);
DROP POLICY IF EXISTS "Admin manage content blocks" ON public.content_blocks;
CREATE POLICY "Admin manage content blocks" ON public.content_blocks FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

DROP POLICY IF EXISTS "Admin manage content revisions" ON public.content_revisions;
CREATE POLICY "Admin manage content revisions" ON public.content_revisions FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

DROP POLICY IF EXISTS "Public read active banners" ON public.banners;
CREATE POLICY "Public read active banners" ON public.banners FOR SELECT USING (
  status = 'published'
  AND (start_at IS NULL OR start_at <= NOW())
  AND (end_at IS NULL OR end_at >= NOW())
);
DROP POLICY IF EXISTS "Admin manage banners" ON public.banners;
CREATE POLICY "Admin manage banners" ON public.banners FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

DROP POLICY IF EXISTS "Public read visible nav items" ON public.nav_items;
CREATE POLICY "Public read visible nav items" ON public.nav_items FOR SELECT USING (is_visible = TRUE);
DROP POLICY IF EXISTS "Admin manage nav items" ON public.nav_items;
CREATE POLICY "Admin manage nav items" ON public.nav_items FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

DROP POLICY IF EXISTS "Public read legal pages" ON public.legal_pages;
CREATE POLICY "Public read legal pages" ON public.legal_pages FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "Admin manage legal pages" ON public.legal_pages;
CREATE POLICY "Admin manage legal pages" ON public.legal_pages FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

DROP POLICY IF EXISTS "Public read published faq" ON public.faq_items;
CREATE POLICY "Public read published faq" ON public.faq_items FOR SELECT USING (is_published = TRUE);
DROP POLICY IF EXISTS "Admin manage faq items" ON public.faq_items;
CREATE POLICY "Admin manage faq items" ON public.faq_items FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

DROP POLICY IF EXISTS "Public read feature flags" ON public.feature_flags;
CREATE POLICY "Public read feature flags" ON public.feature_flags FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "Admin manage feature flags" ON public.feature_flags;
CREATE POLICY "Admin manage feature flags" ON public.feature_flags FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

-- =============================================================================
-- PART 1: STORAGE BUCKET UPGRADE (4MB, STRICT IMAGE MIMES, ZERO SVG XSS)
-- =============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'public-media',
  'public-media',
  TRUE,
  4194304,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = TRUE,
  file_size_limit = 4194304,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

UPDATE storage.buckets
SET
  file_size_limit = 4194304,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
WHERE id = 'avatars';

-- Storage RLS for public-media (public read; authenticated write strictly under own folder or admin)
DROP POLICY IF EXISTS "Public read public-media" ON storage.objects;
CREATE POLICY "Public read public-media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'public-media');

DROP POLICY IF EXISTS "Users manage own public-media folder" ON storage.objects;
CREATE POLICY "Users manage own public-media folder"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'public-media'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_platform_admin()
    )
  );

DROP POLICY IF EXISTS "Users update own public-media folder" ON storage.objects;
CREATE POLICY "Users update own public-media folder"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'public-media'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_platform_admin()
    )
  )
  WITH CHECK (
    bucket_id = 'public-media'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_platform_admin()
    )
  );

DROP POLICY IF EXISTS "Users delete own public-media folder" ON storage.objects;
CREATE POLICY "Users delete own public-media folder"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'public-media'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_platform_admin()
    )
  );

-- Fix C-07: Lock down legacy verification-proofs bucket strictly to owner folder or platform admin
DROP POLICY IF EXISTS "Authenticated users can upload verification proofs" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can view verification proofs" ON storage.objects;

DROP POLICY IF EXISTS "Scoped verification-proofs select" ON storage.objects;
CREATE POLICY "Scoped verification-proofs select"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'verification-proofs'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_platform_admin()
    )
  );

DROP POLICY IF EXISTS "Scoped verification-proofs insert" ON storage.objects;
CREATE POLICY "Scoped verification-proofs insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'verification-proofs'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_platform_admin()
    )
  );

-- =============================================================================
-- PART 2: PROFILES EXPANSION (COVER, SOCIALS, ORG APPROVAL GATE) & TRIGGER HARDENING
-- =============================================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS cover_url TEXT,
  ADD COLUMN IF NOT EXISTS social_links_jsonb JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS approval_status VARCHAR(30) NOT NULL DEFAULT 'approved',
  ADD COLUMN IF NOT EXISTS approval_notes TEXT,
  ADD COLUMN IF NOT EXISTS approved_by_admin_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS terms_version VARCHAR(30);

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_approval_status_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_approval_status_check
  CHECK (approval_status IN ('approved', 'pending_approval', 'rejected'));

CREATE INDEX IF NOT EXISTS idx_profiles_pending_approval
  ON public.profiles (entity_type, created_at DESC)
  WHERE approval_status = 'pending_approval';

-- Fix rating recursive drift: store true raw team match ESBR points separately from blended display points
ALTER TABLE IF EXISTS public.profile_ratings
  ADD COLUMN IF NOT EXISTS base_team_esbr_points INT NOT NULL DEFAULT 1200;

-- Fix C-04 & H-08: Harden BEFORE INSERT and BEFORE UPDATE protection on public.profiles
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
      -- Prevent self-minting Gold Verified / Legend / Demo / Pre-approved org status via REST API
      NEW.verification_status := 'unverified';
      NEW.verified_at := NULL;
      NEW.verification_expires_at := NULL;
      NEW.verified_badge_no := NULL;
      NEW.rarity_tier := 'rookie';
      NEW.is_demo := FALSE;
      NEW.approved_by_admin_id := NULL;
      NEW.approved_at := NULL;
      NEW.approval_notes := NULL;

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
    THEN
      RAISE EXCEPTION 'Unauthorized modification of protected profile system columns';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_system_columns ON public.profiles;
CREATE TRIGGER trg_protect_profile_system_columns
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_system_columns();

-- Fix C-04: Protect achievements validation_status / validated_by from self-validation
CREATE OR REPLACE FUNCTION public.protect_achievement_validation()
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
  IF NOT v_is_privileged THEN
    IF TG_OP = 'INSERT' THEN
      NEW.validation_status := 'pending';
      NEW.validated_by := NULL;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.validation_status IS DISTINCT FROM OLD.validation_status
         OR NEW.validated_by IS DISTINCT FROM OLD.validated_by THEN
        RAISE EXCEPTION 'Unauthorized modification of achievement validation status';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_achievement_validation ON public.achievements;
CREATE TRIGGER trg_protect_achievement_validation
  BEFORE INSERT OR UPDATE ON public.achievements
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_achievement_validation();

-- Fix H-07: Protect accounts.is_active & accounts.role from self-escalation / self-unban
CREATE OR REPLACE FUNCTION public.protect_account_system_columns()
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
  IF NOT v_is_privileged THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      RAISE EXCEPTION 'Unauthorized modification of account governance fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_account_system_columns ON public.accounts;
CREATE TRIGGER trg_protect_account_system_columns
  BEFORE UPDATE ON public.accounts
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_account_system_columns();

-- Fix C-04: Tighten verification_requests INSERT policy (compatible with profile_managers without status column)
DROP POLICY IF EXISTS "Users can submit verification requests" ON public.verification_requests;
DROP POLICY IF EXISTS "Users can insert own verification request" ON public.verification_requests;
DROP POLICY IF EXISTS "Owner can insert verification requests" ON public.verification_requests;
CREATE POLICY "Owner can insert verification requests"
  ON public.verification_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    status = 'submitted'
    AND decided_at IS NULL
    AND reviewer_id IS NULL
    AND current_reviewer_id IS NULL
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = verification_requests.profile_id
        AND (
          p.account_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM public.profile_managers pm
            WHERE pm.profile_id = p.id AND pm.account_id = auth.uid()
          )
        )
    )
  );

-- Fix H-07: Lock down audit_logs INSERT & audit_logs_view
DROP POLICY IF EXISTS "Authenticated users can insert audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Allow authenticated insert audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Admin only insert audit logs" ON public.audit_logs;
CREATE POLICY "Admin only insert audit logs"
  ON public.audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (public.is_platform_admin());

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.views
    WHERE table_schema = 'public' AND table_name = 'audit_logs_view'
  ) THEN
    EXECUTE 'ALTER VIEW public.audit_logs_view SET (security_invoker = true)';
    EXECUTE 'REVOKE ALL ON public.audit_logs_view FROM PUBLIC, anon, authenticated';
    EXECUTE 'GRANT SELECT ON public.audit_logs_view TO service_role';
  END IF;
END $$;

-- Drop legacy 6-arg transition_verification overload if still present
DROP FUNCTION IF EXISTS public.transition_verification(UUID, VARCHAR, TEXT, TEXT, JSONB, VARCHAR);

-- Fix L-04: Drop wide-open public media policy on profile gallery table
DROP POLICY IF EXISTS "Public read public media" ON public.media_assets;

-- Fix H-08: Enforce search_path on existing SECURITY DEFINER functions
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'get_auth_role' AND pronamespace = 'public'::regnamespace) THEN
    EXECUTE 'ALTER FUNCTION public.get_auth_role() SET search_path = public, pg_temp';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'cascade_end_relations_on_suspend_or_delete' AND pronamespace = 'public'::regnamespace) THEN
    EXECUTE 'ALTER FUNCTION public.cascade_end_relations_on_suspend_or_delete() SET search_path = public, pg_temp';
  END IF;
END $$;

-- Fix C-03: Revoke PUBLIC / anon / authenticated EXECUTE on destructive maintenance RPCs
DO $$
DECLARE
  fn_record RECORD;
BEGIN
  FOR fn_record IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN (
        'purge_stale_notifications',
        'get_storage_summary',
        'get_expired_evidence_records',
        'purge_processed_outbox_events',
        'purge_expired_evidence_records',
        'run_storage_maintenance'
      )
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', fn_record.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', fn_record.sig);
  END LOOP;

  FOR fn_record IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'generate_esport_id'
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', fn_record.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', fn_record.sig);
  END LOOP;
END $$;

-- Fix H-09: Update public_profiles view safely (preserves region/game joins, masks minor avatar_url & avatar_path)
DROP VIEW IF EXISTS public.public_profiles;
CREATE VIEW public.public_profiles AS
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
  AND p.verification_status NOT IN ('draft', 'suspended')
  AND p.approval_status = 'approved';

GRANT SELECT ON public.public_profiles TO anon, authenticated, service_role;

-- =============================================================================
-- PART 3: 3-TIER ADVERTISING PLATFORM (PREMIUM / STANDARD / BASIC) + AD INSIGHTS
-- =============================================================================
ALTER TABLE public.banners
  ADD COLUMN IF NOT EXISTS ad_tier VARCHAR(20) NOT NULL DEFAULT 'standard',
  ADD COLUMN IF NOT EXISTS advertiser_name VARCHAR(120),
  ADD COLUMN IF NOT EXISTS cta_label VARCHAR(60),
  ADD COLUMN IF NOT EXISTS subtitle TEXT,
  ADD COLUMN IF NOT EXISTS impressions_total BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS clicks_total BIGINT NOT NULL DEFAULT 0;

ALTER TABLE public.banners DROP CONSTRAINT IF EXISTS banners_ad_tier_check;
ALTER TABLE public.banners
  ADD CONSTRAINT banners_ad_tier_check
  CHECK (ad_tier IN ('premium', 'standard', 'basic'));

ALTER TABLE public.banners DROP CONSTRAINT IF EXISTS banners_placement_check;
ALTER TABLE public.banners
  ADD CONSTRAINT banners_placement_check
  CHECK (
    placement IN (
      'home_premium_prime',
      'tournaments_premium_top',
      'leaderboard_premium_top',
      'home_standard_mid',
      'explore_standard_mid',
      'news_standard_mid',
      'news_detail_basic',
      'profile_basic_footer',
      'directory_basic_inline',
      'home_top',
      'home_middle',
      'explore',
      'news',
      'profile_sidebar'
    )
  );

CREATE INDEX IF NOT EXISTS idx_banners_active_placement_tier
  ON public.banners (placement, ad_tier, priority DESC)
  WHERE status = 'published';

-- Fix C-08: Drop wide-open RLS policy on legacy banner_stats_daily
DROP POLICY IF EXISTS "Public increment banner stats" ON public.banner_stats_daily;
DROP POLICY IF EXISTS "Admin read banner stats" ON public.banner_stats_daily;
CREATE POLICY "Admin read banner stats"
  ON public.banner_stats_daily FOR SELECT
  TO authenticated
  USING (public.is_platform_admin());

-- Zero-Bloat Aggregated Daily Ad Rollup Table (1 row per ad/day/placement/device -> ~50KB for 1M views!)
CREATE TABLE IF NOT EXISTS public.ad_daily_stats (
  banner_id UUID NOT NULL REFERENCES public.banners(id) ON DELETE CASCADE,
  stat_date DATE NOT NULL DEFAULT (NOW() AT TIME ZONE 'Asia/Jakarta')::date,
  placement_slot VARCHAR(48) NOT NULL DEFAULT 'home_premium_prime',
  device_type VARCHAR(16) NOT NULL DEFAULT 'desktop' CHECK (device_type IN ('desktop', 'mobile')),
  impressions INT NOT NULL DEFAULT 0 CHECK (impressions >= 0),
  clicks INT NOT NULL DEFAULT 0 CHECK (clicks >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (banner_id, stat_date, placement_slot, device_type)
);

CREATE INDEX IF NOT EXISTS idx_ad_daily_stats_date ON public.ad_daily_stats (stat_date DESC);

ALTER TABLE public.ad_daily_stats ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin read ad_daily_stats" ON public.ad_daily_stats;
CREATE POLICY "Admin read ad_daily_stats"
  ON public.ad_daily_stats FOR SELECT
  TO authenticated
  USING (public.is_platform_admin());

-- Atomic zero-bloat RPC called ONLY via server API (/api/ads/track) using service_role
CREATE OR REPLACE FUNCTION public.record_ad_metric(
  p_banner_id UUID,
  p_event_type TEXT,
  p_placement_slot TEXT DEFAULT 'home_premium_prime',
  p_device_type TEXT DEFAULT 'desktop'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_today DATE := (NOW() AT TIME ZONE 'Asia/Jakarta')::date;
  v_device TEXT := CASE WHEN p_device_type = 'mobile' THEN 'mobile' ELSE 'desktop' END;
  v_slot TEXT := LEFT(COALESCE(NULLIF(TRIM(p_placement_slot), ''), 'home_premium_prime'), 48);
BEGIN
  IF p_event_type NOT IN ('impression', 'click') THEN
    RETURN FALSE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.banners
    WHERE id = p_banner_id AND status = 'published'
  ) THEN
    RETURN FALSE;
  END IF;

  INSERT INTO public.ad_daily_stats (banner_id, stat_date, placement_slot, device_type, impressions, clicks, updated_at)
  VALUES (
    p_banner_id,
    v_today,
    v_slot,
    v_device,
    CASE WHEN p_event_type = 'impression' THEN 1 ELSE 0 END,
    CASE WHEN p_event_type = 'click' THEN 1 ELSE 0 END,
    NOW()
  )
  ON CONFLICT (banner_id, stat_date, placement_slot, device_type)
  DO UPDATE SET
    impressions = public.ad_daily_stats.impressions + (CASE WHEN p_event_type = 'impression' THEN 1 ELSE 0 END),
    clicks = public.ad_daily_stats.clicks + (CASE WHEN p_event_type = 'click' THEN 1 ELSE 0 END),
    updated_at = NOW();

  UPDATE public.banners
  SET
    impressions_total = impressions_total + (CASE WHEN p_event_type = 'impression' THEN 1 ELSE 0 END),
    clicks_total = clicks_total + (CASE WHEN p_event_type = 'click' THEN 1 ELSE 0 END)
  WHERE id = p_banner_id;

  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.record_ad_metric(UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_ad_metric(UUID, TEXT, TEXT, TEXT) TO service_role;

-- =============================================================================
-- PART 4: ADMIN-CURATED SPONSOR LOGO STRIP (REPLACES REGIONAL TICKER)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.sponsor_logos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  logo_url TEXT NOT NULL,
  website_url TEXT,
  sponsor_tier VARCHAR(24) NOT NULL DEFAULT 'resmi'
    CHECK (sponsor_tier IN ('utama', 'resmi', 'komunitas')),
  display_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  clicks_total BIGINT NOT NULL DEFAULT 0,
  created_by UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sponsor_logos_active_order
  ON public.sponsor_logos (display_order ASC, created_at DESC)
  WHERE is_active = TRUE;

ALTER TABLE public.sponsor_logos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read active sponsor logos" ON public.sponsor_logos;
CREATE POLICY "Public read active sponsor logos"
  ON public.sponsor_logos FOR SELECT
  USING (is_active = TRUE OR public.is_platform_admin());

DROP POLICY IF EXISTS "Admin manage sponsor logos" ON public.sponsor_logos;
CREATE POLICY "Admin manage sponsor logos"
  ON public.sponsor_logos FOR ALL
  TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

CREATE OR REPLACE FUNCTION public.record_sponsor_click(p_sponsor_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE public.sponsor_logos
  SET clicks_total = clicks_total + 1
  WHERE id = p_sponsor_id AND is_active = TRUE;
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.record_sponsor_click(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_sponsor_click(UUID) TO service_role;

-- =============================================================================
-- PART 5: VENUE PC RENTAL & WARNET BOOKING ENGINE (ZERO-SLOT-BLOAT)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.venue_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  zone_type VARCHAR(30) NOT NULL DEFAULT 'regular_pc'
    CHECK (zone_type IN ('regular_pc', 'vip_pc', 'bootcamp_room', 'console_booth', 'tournament_stage')),
  unit_count INT NOT NULL DEFAULT 10 CHECK (unit_count BETWEEN 1 AND 200),
  price_per_hour_idr INT NOT NULL DEFAULT 8000 CHECK (price_per_hour_idr >= 0),
  min_duration_hours INT NOT NULL DEFAULT 1 CHECK (min_duration_hours BETWEEN 1 AND 12),
  max_duration_hours INT NOT NULL DEFAULT 12 CHECK (max_duration_hours BETWEEN 1 AND 24),
  specs_summary TEXT,
  open_hour SMALLINT NOT NULL DEFAULT 9 CHECK (open_hour BETWEEN 0 AND 23),
  close_hour SMALLINT NOT NULL DEFAULT 23 CHECK (close_hour BETWEEN 1 AND 24),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_venue_zones_venue ON public.venue_zones (venue_profile_id, is_active);

CREATE TABLE IF NOT EXISTS public.venue_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code VARCHAR(24) NOT NULL UNIQUE,
  venue_profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  zone_id UUID NOT NULL REFERENCES public.venue_zones(id) ON DELETE CASCADE,
  customer_account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  customer_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  customer_name VARCHAR(120) NOT NULL,
  customer_contact VARCHAR(40) NOT NULL,
  team_name VARCHAR(120),
  booking_date DATE NOT NULL,
  start_hour SMALLINT NOT NULL CHECK (start_hour BETWEEN 0 AND 23),
  duration_hours SMALLINT NOT NULL CHECK (duration_hours BETWEEN 1 AND 12),
  end_hour SMALLINT NOT NULL CHECK (end_hour BETWEEN 1 AND 24),
  units_booked SMALLINT NOT NULL DEFAULT 1 CHECK (units_booked BETWEEN 1 AND 50),
  total_price_idr BIGINT NOT NULL DEFAULT 0 CHECK (total_price_idr >= 0),
  payment_method VARCHAR(30) NOT NULL DEFAULT 'pay_at_venue'
    CHECK (payment_method IN ('pay_at_venue', 'transfer_manual', 'qris_venue')),
  status VARCHAR(24) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'checked_in', 'completed', 'cancelled', 'no_show')),
  notes TEXT,
  operator_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_booking_hours CHECK (end_hour = start_hour + duration_hours AND end_hour <= 24)
);

-- Single compact composite index powering all overlap & venue queue lookups
CREATE INDEX IF NOT EXISTS idx_venue_bookings_overlap
  ON public.venue_bookings (zone_id, booking_date, status);
CREATE INDEX IF NOT EXISTS idx_venue_bookings_venue_date
  ON public.venue_bookings (venue_profile_id, booking_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_venue_bookings_customer
  ON public.venue_bookings (customer_account_id, created_at DESC);

ALTER TABLE public.venue_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.venue_bookings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read active venue zones" ON public.venue_zones;
CREATE POLICY "Public read active venue zones"
  ON public.venue_zones FOR SELECT
  USING (
    is_active = TRUE
    OR public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = venue_zones.venue_profile_id
        AND (
          p.account_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM public.profile_managers pm
            WHERE pm.profile_id = p.id AND pm.account_id = auth.uid()
          )
        )
    )
  );

DROP POLICY IF EXISTS "Venue managers manage own zones" ON public.venue_zones;
CREATE POLICY "Venue managers manage own zones"
  ON public.venue_zones FOR ALL
  TO authenticated
  USING (
    public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = venue_zones.venue_profile_id
        AND (
          p.account_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM public.profile_managers pm
            WHERE pm.profile_id = p.id AND pm.account_id = auth.uid()
          )
        )
    )
  )
  WITH CHECK (
    public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = venue_zones.venue_profile_id
        AND (
          p.account_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM public.profile_managers pm
            WHERE pm.profile_id = p.id AND pm.account_id = auth.uid()
          )
        )
    )
  );

DROP POLICY IF EXISTS "Read own or managed venue bookings" ON public.venue_bookings;
CREATE POLICY "Read own or managed venue bookings"
  ON public.venue_bookings FOR SELECT
  TO authenticated
  USING (
    customer_account_id = auth.uid()
    OR public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = venue_bookings.venue_profile_id
        AND (
          p.account_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM public.profile_managers pm
            WHERE pm.profile_id = p.id AND pm.account_id = auth.uid()
          )
        )
    )
  );

-- Atomic Concurrency-Safe Venue Booking RPC (row-locks venue_zones, zero overbooking!)
CREATE OR REPLACE FUNCTION public.create_venue_booking_atomic(
  p_zone_id UUID,
  p_customer_account_id UUID,
  p_customer_profile_id UUID,
  p_customer_name TEXT,
  p_customer_contact TEXT,
  p_team_name TEXT,
  p_booking_date DATE,
  p_start_hour SMALLINT,
  p_duration_hours SMALLINT,
  p_units_booked SMALLINT,
  p_payment_method TEXT,
  p_notes TEXT
)
RETURNS TABLE (
  booking_id UUID,
  booking_code VARCHAR,
  total_price_idr BIGINT,
  error_message TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_zone RECORD;
  v_venue RECORD;
  v_end_hour SMALLINT;
  v_hr INT;
  v_used INT;
  v_peak_used INT := 0;
  v_code VARCHAR(24);
  v_total BIGINT;
  v_new_id UUID;
BEGIN
  v_end_hour := p_start_hour + p_duration_hours;

  -- Lock zone row to prevent concurrent overbooking race condition
  SELECT * INTO v_zone
  FROM public.venue_zones
  WHERE id = p_zone_id AND is_active = TRUE
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT NULL::UUID, NULL::VARCHAR, 0::BIGINT, 'Zona PC / ruangan tidak ditemukan atau sedang nonaktif.';
    RETURN;
  END IF;

  SELECT id, entity_type, approval_status, verification_status, region_id INTO v_venue
  FROM public.profiles
  WHERE id = v_zone.venue_profile_id;

  IF NOT FOUND OR v_venue.entity_type <> 'venue' OR v_venue.approval_status <> 'approved' OR v_venue.verification_status = 'suspended' THEN
    RETURN QUERY SELECT NULL::UUID, NULL::VARCHAR, 0::BIGINT, 'Venue ini belum disetujui untuk menerima pemesanan publik.';
    RETURN;
  END IF;

  IF p_start_hour < v_zone.open_hour OR v_end_hour > v_zone.close_hour THEN
    RETURN QUERY SELECT NULL::UUID, NULL::VARCHAR, 0::BIGINT, format('Jam booking harus dalam jam operasional zona (%s:00 - %s:00).', v_zone.open_hour, v_zone.close_hour);
    RETURN;
  END IF;

  IF p_duration_hours < v_zone.min_duration_hours OR p_duration_hours > v_zone.max_duration_hours THEN
    RETURN QUERY SELECT NULL::UUID, NULL::VARCHAR, 0::BIGINT, format('Durasi bermain harus antara %s sampai %s jam.', v_zone.min_duration_hours, v_zone.max_duration_hours);
    RETURN;
  END IF;

  IF p_units_booked < 1 OR p_units_booked > v_zone.unit_count THEN
    RETURN QUERY SELECT NULL::UUID, NULL::VARCHAR, 0::BIGINT, format('Jumlah unit/kursi harus antara 1 sampai %s unit.', v_zone.unit_count);
    RETURN;
  END IF;

  -- Exact hour-by-hour peak overlap calculation
  FOR v_hr IN p_start_hour .. (v_end_hour - 1) LOOP
    SELECT COALESCE(SUM(vb.units_booked), 0) INTO v_used
    FROM public.venue_bookings vb
    WHERE vb.zone_id = p_zone_id
      AND vb.booking_date = p_booking_date
      AND vb.status IN ('pending', 'confirmed', 'checked_in')
      AND vb.start_hour <= v_hr
      AND vb.end_hour > v_hr;

    IF v_used > v_peak_used THEN
      v_peak_used := v_used;
    END IF;
  END LOOP;

  IF (v_peak_used + p_units_booked) > v_zone.unit_count THEN
    RETURN QUERY SELECT NULL::UUID, NULL::VARCHAR, 0::BIGINT,
      format('Slot penuh pada jam tersebut. Sisa kapasitas tersedia: %s unit.', GREATEST(0, v_zone.unit_count - v_peak_used));
    RETURN;
  END IF;

  v_total := (v_zone.price_per_hour_idr::BIGINT) * p_duration_hours * p_units_booked;
  v_code := 'BK-' || UPPER(SUBSTRING(MD5(gen_random_uuid()::TEXT), 1, 6));

  INSERT INTO public.venue_bookings (
    booking_code,
    venue_profile_id,
    zone_id,
    customer_account_id,
    customer_profile_id,
    customer_name,
    customer_contact,
    team_name,
    booking_date,
    start_hour,
    duration_hours,
    end_hour,
    units_booked,
    total_price_idr,
    payment_method,
    status,
    notes
  ) VALUES (
    v_code,
    v_zone.venue_profile_id,
    p_zone_id,
    p_customer_account_id,
    p_customer_profile_id,
    LEFT(TRIM(p_customer_name), 120),
    LEFT(TRIM(p_customer_contact), 40),
    NULLIF(LEFT(TRIM(COALESCE(p_team_name, '')), 120), ''),
    p_booking_date,
    p_start_hour,
    p_duration_hours,
    v_end_hour,
    p_units_booked,
    v_total,
    CASE WHEN p_payment_method IN ('pay_at_venue', 'transfer_manual', 'qris_venue') THEN p_payment_method ELSE 'pay_at_venue' END,
    'pending',
    NULLIF(LEFT(TRIM(COALESCE(p_notes, '')), 400), '')
  )
  RETURNING id INTO v_new_id;

  RETURN QUERY SELECT v_new_id, v_code, v_total, NULL::TEXT;
END;
$$;

REVOKE ALL ON FUNCTION public.create_venue_booking_atomic(UUID, UUID, UUID, TEXT, TEXT, TEXT, DATE, SMALLINT, SMALLINT, SMALLINT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_venue_booking_atomic(UUID, UUID, UUID, TEXT, TEXT, TEXT, DATE, SMALLINT, SMALLINT, SMALLINT, TEXT, TEXT) TO service_role;
