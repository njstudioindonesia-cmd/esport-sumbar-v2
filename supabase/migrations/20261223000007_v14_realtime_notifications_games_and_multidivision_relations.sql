-- ==============================================================================
-- ESPORT SUMBAR V14 - MASTER DATABASE MIGRATION:
-- 1. Enable Supabase Realtime & fast account index on public.notifications_queue
--    for always-active live in-app notifications across all user & admin actions
-- 2. Enable multi-division team connections (game_match_required = FALSE on
--    player/coach <-> team) + seed Event Organizer (organizer) relation rules
-- 3. Ensure public.games RLS cleanly recognizes platform_admin
-- ==============================================================================

-- 1. Index cepat & Realtime publication untuk public.notifications_queue
CREATE INDEX IF NOT EXISTS idx_notifications_queue_account_created
  ON public.notifications_queue (account_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_queue_account_channel
  ON public.notifications_queue (account_id, created_at DESC)
  WHERE (payload_jsonb->>'channel') = 'in_app';

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'notifications_queue'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications_queue;
    END IF;
  END IF;
END;
$$;

-- 2. Aturan relasi ekosistem multi-divisi & Event Organizer (8 Entitas Lengkap)
UPDATE public.relation_rules
SET game_match_required = FALSE
WHERE (source_entity_type = 'player' AND target_entity_type = 'team' AND relation_type = 'anggota')
   OR (source_entity_type = 'coach' AND target_entity_type = 'team' AND relation_type = 'pelatih');

-- Perluas constraint entity_type pada relation_rules bila masih versi 7 entitas
ALTER TABLE IF EXISTS public.relation_rules
  DROP CONSTRAINT IF EXISTS relation_rules_source_entity_type_check;
ALTER TABLE IF EXISTS public.relation_rules
  DROP CONSTRAINT IF EXISTS relation_rules_target_entity_type_check;

ALTER TABLE IF EXISTS public.relation_rules
  ADD CONSTRAINT relation_rules_source_entity_type_check
  CHECK (source_entity_type IN ('player', 'coach', 'team', 'community', 'venue', 'campus', 'school', 'organizer'));

ALTER TABLE IF EXISTS public.relation_rules
  ADD CONSTRAINT relation_rules_target_entity_type_check
  CHECK (target_entity_type IN ('player', 'coach', 'team', 'community', 'venue', 'campus', 'school', 'organizer'));

-- Seed aturan relasi untuk Event Organizer (idempoten)
INSERT INTO public.relation_rules (
  source_entity_type,
  target_entity_type,
  relation_type,
  requires_approval,
  max_active_limit,
  game_match_required,
  is_active
)
SELECT v.src, v.tgt, v.rel, TRUE, v.lim, FALSE, TRUE
FROM (
  VALUES
    ('organizer', 'venue', 'kerja_sama', 20),
    ('organizer', 'community', 'kerja_sama', 20),
    ('organizer', 'team', 'kerja_sama', 30),
    ('organizer', 'campus', 'kerja_sama', 15),
    ('organizer', 'school', 'kerja_sama', 15)
) AS v(src, tgt, rel, lim)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.relation_rules r
  WHERE r.source_entity_type = v.src
    AND r.target_entity_type = v.tgt
    AND r.relation_type = v.rel
);

-- 3. Pastikan policy RLS public.games modern (platform_admin)
DROP POLICY IF EXISTS "Games are viewable by everyone" ON public.games;
CREATE POLICY "Games are viewable by everyone"
  ON public.games FOR SELECT
  USING (is_active = TRUE OR public.is_platform_admin());

DROP POLICY IF EXISTS "Platform admin manages games" ON public.games;
CREATE POLICY "Platform admin manages games"
  ON public.games FOR ALL
  TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

NOTIFY pgrst, 'reload schema';
