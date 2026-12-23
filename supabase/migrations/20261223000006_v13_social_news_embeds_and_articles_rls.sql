-- ==============================================================================
-- ESPORT SUMBAR V13 - ZERO-BLOAT SOCIAL NEWSROOM (INSTAGRAM & YOUTUBE) + ARTICLES RLS
-- 1. Add media_type ('article' | 'instagram' | 'youtube'), external_media_url,
--    embed_id, and embed_meta_jsonb to public.articles (0 bytes Storage bloat!)
-- 2. Update public.articles RLS policies to recognize platform_admin cleanly
--    via public.is_platform_admin() (0 Supabase Security Advisor errors)
-- ==============================================================================

-- 1. Kolom ringan media sosial (Instagram Post/Reel & YouTube Video/Shorts)
ALTER TABLE IF EXISTS public.articles
  ADD COLUMN IF NOT EXISTS media_type VARCHAR(20) NOT NULL DEFAULT 'article',
  ADD COLUMN IF NOT EXISTS external_media_url TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS embed_id VARCHAR(120) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS embed_meta_jsonb JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE IF EXISTS public.articles
  DROP CONSTRAINT IF EXISTS articles_media_type_check;

ALTER TABLE IF EXISTS public.articles
  ADD CONSTRAINT articles_media_type_check
  CHECK (media_type IN ('article', 'instagram', 'youtube'));

CREATE INDEX IF NOT EXISTS idx_articles_media_type_published
  ON public.articles (media_type, status, published_at DESC);

-- 2. Modernisasi RLS public.articles agar mendukung platform_admin secara resmi
DROP POLICY IF EXISTS "Published articles are viewable by everyone" ON public.articles;
CREATE POLICY "Published articles are viewable by everyone"
  ON public.articles FOR SELECT
  USING (
    status = 'published'
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS "Platform operators can manage articles" ON public.articles;
CREATE POLICY "Platform operators can manage articles"
  ON public.articles FOR ALL
  TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

NOTIFY pgrst, 'reload schema';
