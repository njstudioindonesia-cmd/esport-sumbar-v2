-- =============================================================================
-- ESPORT SUMBAR V3: GELOMBANG 2 — EKOSISTEM 7 ENTITAS DUA ARAH & CO-MANAGER
-- =============================================================================
-- 1. Model Akun: 1 Akun = 1 Profil Pribadi (Player/Coach) + Hak Kelola Organisasi
-- 2. Relasi Dua Arah (Request & Invite) + Batas Kuota Target (7 Roster per Tim)
-- 3. Partial Unique Index agar entitas bisa terhubung ulang setelah keluar/ditolak
-- 4. Perbaikan Trigger Cascade BEFORE DELETE pada profiles
-- =============================================================================

-- 1. Tabel profile_managers untuk Co-Manager organisasi (Tim, Komunitas, Venue, Kampus, Sekolah)
CREATE TABLE IF NOT EXISTS public.profile_managers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'manager')) DEFAULT 'manager',
  granted_by UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_profile_manager UNIQUE (profile_id, account_id)
);

CREATE INDEX IF NOT EXISTS idx_profile_managers_account ON public.profile_managers(account_id);
CREATE INDEX IF NOT EXISTS idx_profile_managers_profile ON public.profile_managers(profile_id);

-- Backfill pemilik profil yang sudah ada ke profile_managers sebagai 'owner'
INSERT INTO public.profile_managers (profile_id, account_id, role, granted_by)
SELECT id, account_id, 'owner', account_id
FROM public.profiles
WHERE account_id IS NOT NULL
ON CONFLICT (profile_id, account_id) DO NOTHING;

-- Ganti UNIQUE(account_id) global menjadi partial unique index khusus profil pribadi (player/coach)
-- sehingga 1 orang tetap hanya punya 1 profil individu, namun bisa mendaftarkan profil organisasi
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_account_id_unique;
DROP INDEX IF EXISTS public.uq_profiles_personal_per_account;
CREATE UNIQUE INDEX uq_profiles_personal_per_account
  ON public.profiles (account_id)
  WHERE entity_type IN ('player', 'coach');

-- Aktifkan RLS pada profile_managers
ALTER TABLE public.profile_managers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own managed profiles" ON public.profile_managers;
CREATE POLICY "Users can view own managed profiles"
  ON public.profile_managers
  FOR SELECT
  TO authenticated
  USING (
    account_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = profile_managers.profile_id AND p.account_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.accounts a
      WHERE a.id = auth.uid() AND a.role = 'platform_admin' AND COALESCE(a.is_active, true) = true
    )
  );

-- 2. Partial Unique Index pada entity_relations agar koneksi ulang setelah ended/rejected/cancelled berhasil
ALTER TABLE public.entity_relations DROP CONSTRAINT IF EXISTS uq_active_relation;
DROP INDEX IF EXISTS public.uq_active_or_pending_relation;
CREATE UNIQUE INDEX uq_active_or_pending_relation
  ON public.entity_relations (source_profile_id, target_profile_id, relation_type)
  WHERE status IN ('pending', 'active');

-- 3. Kolom initiated_by_profile_id untuk mendukung Request (source) dan Invite (target) dua arah
ALTER TABLE public.entity_relations
  ADD COLUMN IF NOT EXISTS initiated_by_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

UPDATE public.entity_relations
SET initiated_by_profile_id = source_profile_id
WHERE initiated_by_profile_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_entity_relations_initiator
  ON public.entity_relations(initiated_by_profile_id);

-- 4. Kolom target_max_active_limit pada relation_rules (terapkan batas 7 roster aktif per Tim)
ALTER TABLE public.relation_rules
  ADD COLUMN IF NOT EXISTS target_max_active_limit INT;

UPDATE public.relation_rules
SET target_max_active_limit = 7
WHERE source_entity_type = 'player'
  AND target_entity_type = 'team'
  AND relation_type = 'anggota';

-- 5. Perbaiki urutan trigger cascade relasi menjadi BEFORE DELETE agar status 'ended' sempat tercatat
DROP TRIGGER IF EXISTS trg_cascade_end_relations ON public.profiles;
CREATE OR REPLACE FUNCTION public.cascade_end_relations_on_suspend_or_delete()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE public.entity_relations
    SET status = 'ended',
        ended_at = NOW(),
        rejection_reason = 'Profil diakhiri oleh pemilik atau sistem',
        updated_at = NOW()
    WHERE (source_profile_id = OLD.id OR target_profile_id = OLD.id)
      AND status IN ('pending', 'active');
    RETURN OLD;
  ELSIF TG_OP = 'UPDATE' AND NEW.verification_status = 'suspended' AND OLD.verification_status IS DISTINCT FROM 'suspended' THEN
    UPDATE public.entity_relations
    SET status = 'ended',
        ended_at = NOW(),
        rejection_reason = 'Profil ditangguhkan oleh pengurus',
        updated_at = NOW()
    WHERE (source_profile_id = NEW.id OR target_profile_id = NEW.id)
      AND status IN ('pending', 'active');
    RETURN NEW;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_cascade_end_relations_before_delete ON public.profiles;
CREATE TRIGGER trg_cascade_end_relations_before_delete
  BEFORE DELETE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.cascade_end_relations_on_suspend_or_delete();

DROP TRIGGER IF EXISTS trg_cascade_end_relations_after_suspend ON public.profiles;
CREATE TRIGGER trg_cascade_end_relations_after_suspend
  AFTER UPDATE OF verification_status ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.cascade_end_relations_on_suspend_or_delete();
