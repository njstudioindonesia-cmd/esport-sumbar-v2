-- ==============================================================================
-- ESPORT SUMBAR V16 - ANTI-SPAM VERIFICATION LOCK & DUPLICATE CLEANUP MIGRATION
-- ==============================================================================
-- Tujuan:
-- 1. Membersihkan duplikasi pengajuan verifikasi aktif (submitted / under_review)
--    pada profile_id yang sama agar hanya menyisakan 1 pengajuan terbaru.
-- 2. Menutup seluruh pengajuan pending sisa untuk profil yang sudah berstatus
--    verified atau suspended agar tidak pernah muncul ulang di antrean Admin.
-- 3. Mengunci di level database dengan Partial Unique Index sehingga 1 profil
--    MUSTAHIL memiliki lebih dari 1 pengajuan verifikasi aktif secara bersamaan
--    (anti-spam, anti-double-click, anti-race-condition).
-- ==============================================================================

-- 1. Tutup sisa pengajuan aktif pada profil yang sebenarnya sudah verified/suspended
UPDATE public.verification_requests vr
SET
  status = CASE
    WHEN p.verification_status = 'verified' THEN 'verified'
    ELSE 'rejected'
  END,
  review_notes = COALESCE(
    vr.review_notes,
    'Ditutup otomatis oleh sistem anti-duplikasi V16 sesuai status profil terbaru.'
  ),
  reviewed_at = COALESCE(vr.reviewed_at, NOW()),
  updated_at = NOW()
FROM public.profiles p
WHERE vr.profile_id = p.id
  AND vr.status IN ('submitted', 'under_review')
  AND p.verification_status IN ('verified', 'suspended');

-- 2. Deduplikasi pengajuan aktif (submitted/under_review) per profile_id:
--    Pertahankan tepat 1 pengajuan terbaru (created_at DESC, id DESC) dan tutup duplikat lama.
WITH ranked_open_requests AS (
  SELECT
    id,
    profile_id,
    ROW_NUMBER() OVER (
      PARTITION BY profile_id
      ORDER BY created_at DESC, id DESC
    ) AS rn
  FROM public.verification_requests
  WHERE status IN ('submitted', 'under_review')
)
UPDATE public.verification_requests vr
SET
  status = 'expired',
  review_notes = COALESCE(
    vr.review_notes,
    'Pengajuan duplikat lama ditutup otomatis oleh sistem anti-spam V16.'
  ),
  reviewed_at = COALESCE(vr.reviewed_at, NOW()),
  updated_at = NOW()
FROM ranked_open_requests r
WHERE vr.id = r.id
  AND r.rn > 1;

-- 3. Kunci keras (Database-level Partial Unique Index):
--    Maksimal 1 pengajuan aktif (submitted / under_review) per profile_id.
CREATE UNIQUE INDEX IF NOT EXISTS uq_verification_requests_one_active_per_profile
  ON public.verification_requests (profile_id)
  WHERE status IN ('submitted', 'under_review');

NOTIFY pgrst, 'reload schema';
