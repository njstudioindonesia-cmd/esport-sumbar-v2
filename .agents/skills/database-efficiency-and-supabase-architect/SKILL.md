---
name: database-efficiency-and-supabase-architect
description: "Low-bloat, high-performance PostgreSQL & Supabase Nano/Free-tier schema engineering for ESPORT SUMBAR. Enforces aggregated daily rollups over raw event tables, interval queries over pre-seeded slot matrices, strict column projections, targeted indexing, storage hygiene, and idempotent migrations."
---

# Database Efficiency & Supabase Nano/Free-Tier Architect (ESPORT SUMBAR V6)

## Mission
Keep ESPORT SUMBAR fast, scalable, and ultra-lean on Supabase PostgreSQL (500MB Nano/Free limit and connection-pool limits) so new features like Ad Insights, Sponsor Curation, Venue PC Booking, and Automatic Rating Calculation NEVER cause row explosion, index bloat, or slow queries.

## 1. Golden Anti-Bloat Rules
1. **Aggregated Rollup Counters > Raw Event Logs:**
   - NEVER store 1 row per ad view, banner click, or page visit.
   - ALWAYS upsert into a daily bucket table (`ad_daily_stats` keyed by `(banner_id, stat_date, placement_slot, device_type)`) using atomic `ON CONFLICT DO UPDATE`.
2. **Interval Queries > Pre-Seeded Calendar Matrices:**
   - NEVER pre-create empty time-slot rows for venues or tournaments.
   - Store ONLY active bookings (`venue_bookings`) with integer `start_hour` / `end_hour` + `booking_date`, backed by one compact composite index `(zone_id, booking_date, status)`.
3. **Explicit Column Projections & Bounded Limits:**
   - NEVER use `SELECT *` on public endpoints or list pages that fetch `profiles`, `articles`, or `tournaments` (large `TEXT`/`JSONB` fields waste bandwidth and memory).
   - ALWAYS apply `.limit(...)` on every list query (`<= 100` for directories, `<= 50` for logs/bookings).
4. **Selective, Purposeful Indexes Only:**
   - Every index consumes disk space and slows down writes. Create B-tree indexes ONLY on actual `WHERE` / `ORDER BY` predicates (e.g., partial index `WHERE approval_status = 'pending_approval'` for admin queues).
5. **Storage & Media Hygiene:**
   - Store uploaded images in compressed WebP/JPEG (`<= 2MB` avatar/logo, `<= 4MB` cover/news/banner).
   - When replacing a profile's avatar/cover or deleting a banner/sponsor logo, clean up orphaned storage objects or overwrite deterministically where appropriate.
6. **100% Idempotent Migrations:**
   - Every migration file in `supabase/migrations/` MUST be safely re-runnable without crashing:
     - `CREATE TABLE IF NOT EXISTS ...`
     - `ALTER TABLE ... ADD COLUMN IF NOT EXISTS ...`
     - `CREATE INDEX IF NOT EXISTS ...`
     - `DROP TRIGGER IF EXISTS ...` before `CREATE TRIGGER`
     - `DROP POLICY IF EXISTS ...` before `CREATE POLICY`
     - `CREATE OR REPLACE FUNCTION ...` with `SET search_path = public, pg_temp`!
