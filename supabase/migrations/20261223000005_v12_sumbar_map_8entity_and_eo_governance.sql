-- ==============================================================================
-- ESPORT SUMBAR V12 - MASTER DATABASE MIGRATION:
-- 1. Upgrade get_region_map_stats_agg(BOOLEAN) to return ALL 8 Entity Types
--    for all 19 Kabupaten/Kota Sumatera Barat (O(1) zero-bloat aggregation)
-- 2. Upgrade public.consents for strict EO Terms & Conditions audit trail
-- 3. Fix evidence Storage Bucket RLS policy to recognize platform_admin cleanly
-- 4. Keep public_profiles security_invoker = true (0 Security Advisor errors)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. UPGRADE get_region_map_stats_agg UNTUK SEMUA 8 BIDANG EKOSISTEM (19 DAERAH)
-- ------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.get_region_map_stats_agg(BOOLEAN);

CREATE FUNCTION public.get_region_map_stats_agg(p_include_demo BOOLEAN DEFAULT FALSE)
RETURNS TABLE (
  region_id VARCHAR(50),
  region_name VARCHAR(150),
  region_code VARCHAR(10),
  region_slug VARCHAR(150),
  region_type VARCHAR(20),
  total_entities BIGINT,
  players BIGINT,
  coaches BIGINT,
  teams BIGINT,
  communities BIGINT,
  venues BIGINT,
  organizers BIGINT,
  campuses BIGINT,
  schools BIGINT,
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
    COUNT(p.id) FILTER (WHERE p.entity_type = 'coach')::BIGINT AS coaches,
    COUNT(p.id) FILTER (WHERE p.entity_type = 'team')::BIGINT AS teams,
    COUNT(p.id) FILTER (WHERE p.entity_type = 'community')::BIGINT AS communities,
    COUNT(p.id) FILTER (WHERE p.entity_type = 'venue')::BIGINT AS venues,
    COUNT(p.id) FILTER (WHERE p.entity_type = 'organizer')::BIGINT AS organizers,
    COUNT(p.id) FILTER (WHERE p.entity_type = 'campus')::BIGINT AS campuses,
    COUNT(p.id) FILTER (WHERE p.entity_type = 'school')::BIGINT AS schools,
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
-- 2. AUDIT TRAIL PERSETUJUAN SYARAT & KETENTUAN EO KETAT PADA public.consents
-- ------------------------------------------------------------------------------
ALTER TABLE IF EXISTS public.consents
  ADD COLUMN IF NOT EXISTS profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS metadata_jsonb JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE IF EXISTS public.consents
  DROP CONSTRAINT IF EXISTS consents_type_check;

ALTER TABLE IF EXISTS public.consents
  ADD CONSTRAINT consents_type_check
  CHECK (type IN (
    'terms_of_service',
    'privacy_policy',
    'guardian_consent',
    'competition_rules',
    'org_terms_of_service',
    'eo_terms_of_service'
  ));

CREATE INDEX IF NOT EXISTS idx_consents_profile_id
  ON public.consents (profile_id)
  WHERE profile_id IS NOT NULL;

-- Pastikan kolom persetujuan S&K organisasi/EO tersedia pada profiles
ALTER TABLE IF EXISTS public.profiles
  ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS terms_version VARCHAR(40);

-- ------------------------------------------------------------------------------
-- 3. PERBAIKI POLICY STORAGE BUCKET EVIDENCE AGAR MENDUKUNG platform_admin
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Evidence access policy" ON storage.objects;
CREATE POLICY "Evidence access policy"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'evidence'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR public.is_platform_admin()
  )
);

-- Pastikan bucket evidence mendukung semua format bukti aman (JPG/PNG/WebP/PDF) hingga 10 MB
UPDATE storage.buckets
SET
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']::text[]
WHERE id = 'evidence';

NOTIFY pgrst, 'reload schema';
