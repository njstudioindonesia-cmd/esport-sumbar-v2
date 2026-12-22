-- =============================================================================
-- ESPORT SUMBAR V3: GELOMBANG 0 SECURITY & RLS HARDENING MIGRATION
-- =============================================================================
-- 1. Lindungi kolom sistem pada tabel `profiles` (anti self-verify / anti legend-spoof)
-- 2. Aktifkan RLS ketat pada tabel `outbox_events` dan `profiles_archived`
-- =============================================================================

-- 1. Trigger proteksi kolom sistem pada public.profiles
CREATE OR REPLACE FUNCTION public.protect_profile_system_columns()
RETURNS TRIGGER AS $$
DECLARE
  v_jwt_role TEXT := current_setting('request.jwt.claim.role', true);
  v_caller_role TEXT;
BEGIN
  -- Izinkan penuh bagi service_role (Server Actions terverifikasi & RPC SECURITY DEFINER)
  IF v_jwt_role = 'service_role' OR current_user IN ('postgres', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  -- Periksa apakah pemanggil adalah platform_admin aktif
  SELECT role INTO v_caller_role
  FROM public.accounts
  WHERE id = auth.uid() AND COALESCE(is_active, true) = true;

  IF v_caller_role = 'platform_admin' THEN
    RETURN NEW;
  END IF;

  -- Pengguna biasa dilarang mengubah kolom verifikasi & rarity secara langsung
  IF NEW.verification_status IS DISTINCT FROM OLD.verification_status THEN
    -- Hanya izinkan transisi mandiri ke 'submitted' dari unverified/revision_requested via jalur sah
    IF NOT (
      OLD.verification_status IN ('unverified', 'revision_requested')
      AND NEW.verification_status = 'submitted'
    ) THEN
      RAISE EXCEPTION 'Akses ditolak: Status verifikasi hanya dapat diubah oleh Administrator Platform.';
    END IF;
  END IF;

  IF NEW.verified_at IS DISTINCT FROM OLD.verified_at
     OR NEW.verification_expires_at IS DISTINCT FROM OLD.verification_expires_at
     OR NEW.verified_badge_no IS DISTINCT FROM OLD.verified_badge_no
     OR NEW.rarity_tier IS DISTINCT FROM OLD.rarity_tier THEN
    RAISE EXCEPTION 'Akses ditolak: Kolom lencana verifikasi dan tier rarity dilindungi oleh sistem.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_protect_profile_system_columns ON public.profiles;
CREATE TRIGGER trg_protect_profile_system_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_system_columns();

-- 2. Aktifkan RLS pada outbox_events (hanya platform_admin / service_role)
ALTER TABLE IF EXISTS public.outbox_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Only platform admin can read outbox_events" ON public.outbox_events;
CREATE POLICY "Only platform admin can read outbox_events"
  ON public.outbox_events
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.accounts
      WHERE accounts.id = auth.uid()
        AND accounts.role = 'platform_admin'
        AND COALESCE(accounts.is_active, true) = true
    )
  );

-- 3. Aktifkan RLS pada profiles_archived (pemilik arsip atau platform_admin)
ALTER TABLE IF EXISTS public.profiles_archived ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owner or admin can read profiles_archived" ON public.profiles_archived;
CREATE POLICY "Owner or admin can read profiles_archived"
  ON public.profiles_archived
  FOR SELECT
  TO authenticated
  USING (
    account_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.accounts
      WHERE accounts.id = auth.uid()
        AND accounts.role = 'platform_admin'
        AND COALESCE(accounts.is_active, true) = true
    )
  );
