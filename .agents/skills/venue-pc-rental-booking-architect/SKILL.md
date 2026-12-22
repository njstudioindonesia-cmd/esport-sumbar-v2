---
name: venue-pc-rental-booking-architect
description: "Indonesian Warnet, iCafe, PC Rental, and Gaming Arena booking architecture for ESPORT SUMBAR. Governs multi-zone PC/VIP/Bootcamp station inventory, hourly & package pricing, atomic interval-overlap anti-overbooking checks, zero-slot-bloat database schema, owner operations dashboard, and gamer reservation UX."
---

# Venue PC Rental & Warnet Booking Architect (ESPORT SUMBAR V6)

## Mission
Turn ESPORT SUMBAR Venue profiles into real revenue-generating booking storefronts tailored specifically for **West Sumatra PC rentals, warnet, iCafe, PlayStation lounges, and esports bootcamp arenas**, while keeping database storage ultra-lean.

## 1. Real-World Warnet / PC Rental Domain Model
Warnet & PC rental operators do NOT sell a single generic room; they sell **distinct hardware zones & seat blocks**:
- **Zone Categories (`zone_type`):**
  1. `regular_pc` (Area Reguler: mis. GTX 1660 / RTX 3060, 144Hz, Rp 5.000 - Rp 8.000/jam)
  2. `vip_pc` (Area VIP / Arena: mis. RTX 4060/4070, 240Hz, kursi gaming, Rp 10.000 - Rp 15.000/jam)
  3. `bootcamp_room` (Ruang Bootcamp / Scrim Tim Privat: 5-6 PC dalam 1 ruangan tertutup, tarif per jam atau paket sesi)
  4. `console_booth` (PlayStation 5 / Racing Sim Booth)
  5. `tournament_stage` (Panggung Mini-Turnamen Offline)
- **Essential Zone Attributes (`public.venue_zones`):**
  - `name` (e.g., "VIP Arena RTX 4060"), `zone_type`, `unit_count` (total PC/kursi tersedia, mis. 10 unit), `price_per_hour_idr`, `min_duration_hours` (default 1), `max_duration_hours` (default 12), `specs_summary` (CPU/GPU/Monitor/Peripheral), `open_time` & `close_time` (mis. `09:00` - `23:00` atau `24 Jam`), `is_active`.

## 2. Zero-Bloat Interval-Overlap Anti-Overbooking Engine
**NEVER pre-generate hourly time-slot rows for every day of the year!**
- Store ONLY actual reservations in `public.venue_bookings` (`venue_profile_id`, `zone_id`, `customer_account_id`, `booking_code`, `customer_name`, `customer_contact`, `booking_date`, `start_hour`, `duration_hours`, `end_hour`, `units_booked`, `total_price_idr`, `payment_method` e.g. `pay_at_venue` / `qris_manual`, `status`, `notes`).
- **Exact Overlap Check Before Confirming Insert:**
  - Two bookings overlap if `existing.booking_date = new.booking_date` AND `existing.start_hour < new.end_hour` AND `existing.end_hour > new.start_hour` AND `existing.status IN ('pending', 'confirmed', 'checked_in')`.
  - Compute `used_units = SUM(existing.units_booked)` for every hour in `[start_hour, end_hour)`.
  - Require `peak_used_units + new.units_booked <= zone.unit_count`!
  - Execute inside an atomic PostgreSQL RPC (`public.create_venue_booking(...)` with row-level lock `SELECT ... FROM venue_zones WHERE id = p_zone_id FOR UPDATE`) to eliminate race-condition double bookings completely!

## 3. End-to-End Booking Lifecycle & Governance
- **Approval Gate:** Only Venue profiles with `approval_status = 'approved'` (approved by Admin ESPORT SUMBAR) can publish active booking zones and accept public bookings!
- **Status Flow:**
  - `pending` (Menunggu konfirmasi operator warnet) -> `confirmed` (Kursi/PC terkunci) -> `checked_in` (Pelanggan tiba & mulai bermain) -> `completed` (Selesai).
  - Cancellation: Customer may cancel while `pending` or before start time; Venue operator may mark `cancelled` or `no_show` with reason (immediately freeing unit capacity!).
- **Booking Code Format:** `BK-{REGION_CODE}-{6_CHAR_HEX}` (e.g. `BK-PDG-8F4A2C`) shown clearly to gamer and operator for instant front-desk check-in.

## 4. Dual UX Surfaces (V5 Multi-Tonal Editorial Style)
1. **Public Venue Profile (`/venue/[slug]`):**
   - Displays Venue Cover Banner, operating hours, facilities, PC spec breakdown per Zone, live remaining unit check per selected date/time, instant Total Cost calculator (`units * duration * price_per_hour`), and one-click Booking Drawer/Panel!
2. **Venue Owner Command Center (`/me/venue`):**
   - Manage PC Zones (Add/Edit/Pause Reguler, VIP, Bootcamp rooms with specs & hourly rates).
   - Incoming Booking Queue with instant **Konfirmasi**, **Check-In**, **Selesai**, and **Tolak/Batalkan** buttons + today's seat occupancy & estimated revenue summary.
3. **Gamer Booking Tracker (inside `/me/bookings` + link from `/me/ecosystem`):**
   - Lists user's active booking codes, venue address, status badge, and self-cancel button.
