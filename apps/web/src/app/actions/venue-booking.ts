"use server";

import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { getProfileManagerRole } from "@/lib/services/managed-profiles";
import { getProfileByAccountId } from "@/lib/services/core/profile";
import { isValidUuid, checkSlidingRateLimit } from "@/lib/security/hardening";
import {
  getPublicVenueZones,
  getZoneHourlyAvailability,
  getJakartaTodayDateString,
  type VenueZoneType,
  type VenueBookingStatus,
  type VenuePaymentMethod,
  type VenueZoneItem,
  type ZoneAvailabilitySnapshot,
} from "@/lib/services/venue-booking";

const ALLOWED_ZONE_TYPES = new Set<VenueZoneType>([
  "regular_pc",
  "vip_pc",
  "bootcamp_room",
  "console_booth",
  "tournament_stage",
]);

const ALLOWED_PAYMENT_METHODS = new Set<VenuePaymentMethod>([
  "pay_at_venue",
  "transfer_manual",
  "qris_venue",
]);

const OPERATOR_ALLOWED_STATUSES = new Set<VenueBookingStatus>([
  "confirmed",
  "checked_in",
  "completed",
  "cancelled",
  "no_show",
]);

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

async function sendVenueBookingNotification(
  admin: ReturnType<typeof createAdminClient>,
  params: {
    accountId: string | null | undefined;
    type: string;
    title: string;
    body: string;
    actionUrl: string;
    metadata?: Record<string, unknown>;
  }
) {
  if (!params.accountId) return;
  try {
    const { error: notifErr } = await (admin as any).from("notifications_queue").insert({
      account_id: params.accountId,
      type: params.type,
      status: "sent",
      sent_at: new Date().toISOString(),
      payload_jsonb: {
        channel: "in_app",
        title: params.title,
        body: params.body,
        actionUrl: params.actionUrl,
        is_read: false,
        metadata: params.metadata || {},
      },
    });
    if (notifErr) {
      console.warn("[notify] notifications_queue insert error:", notifErr.message);
    }
  } catch (err: any) {
    console.warn("[notify] notifications_queue insert exception:", err?.message || err);
  }
}

async function getVenueOperatorAccountIds(
  admin: ReturnType<typeof createAdminClient>,
  venueProfileId: string,
  ownerAccountId?: string | null
): Promise<string[]> {
  const accounts = new Set<string>();
  if (ownerAccountId) accounts.add(ownerAccountId);
  try {
    const { data: mgrs } = await (admin as any)
      .from("profile_managers")
      .select("account_id")
      .eq("profile_id", venueProfileId);
    for (const m of mgrs || []) {
      if (m?.account_id) accounts.add(String(m.account_id));
    }
  } catch {
    // Fallback hanya pemilik utama venue
  }
  return Array.from(accounts);
}

export interface SaveVenueZoneInput {
  id?: string;
  venueProfileId: string;
  name: string;
  zoneType: VenueZoneType;
  unitCount: number;
  pricePerHourIdr: number;
  minDurationHours?: number;
  maxDurationHours?: number;
  specsSummary?: string;
  openHour: number;
  closeHour: number;
  isActive?: boolean;
}

export async function getPublicVenueZonesAction(
  venueProfileId: string
): Promise<VenueZoneItem[]> {
  if (!isValidUuid(venueProfileId)) return [];
  return getPublicVenueZones(venueProfileId);
}

export async function checkZoneAvailabilityAction(
  zoneId: string,
  bookingDate: string
): Promise<{ success: boolean; data?: ZoneAvailabilitySnapshot; error?: string }> {
  if (!isValidUuid(zoneId)) {
    return { success: false, error: "Identitas zona tidak valid." };
  }
  if (!DATE_REGEX.test(bookingDate)) {
    return { success: false, error: "Format tanggal booking harus YYYY-MM-DD." };
  }

  const snapshot = await getZoneHourlyAvailability(zoneId, bookingDate);
  if (!snapshot) {
    return { success: false, error: "Gagal memuat ketersediaan jam untuk zona ini." };
  }
  return { success: true, data: snapshot };
}

export async function saveVenueZoneAction(
  input: SaveVenueZoneInput
): Promise<{ success: boolean; zoneId?: string; error?: string }> {
  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData?.user?.id;

    if (!userId) {
      return { success: false, error: "Akses ditolak: Silakan masuk ke akun Anda." };
    }
    if (!isValidUuid(input.venueProfileId)) {
      return { success: false, error: "Identitas profil venue tidak valid." };
    }

    const role = await getProfileManagerRole(userId, input.venueProfileId);
    if (!role) {
      return { success: false, error: "Akses ditolak: Anda bukan pengurus venue ini." };
    }

    const admin = createAdminClient();
    let venueProfile: { id: string; entity_type: string; slug: string | null; approval_status?: string | null } | null = null;
    const primaryRes = await (admin.from("profiles") as any)
      .select("id, entity_type, slug, approval_status")
      .eq("id", input.venueProfileId)
      .maybeSingle();

    if (!primaryRes.error) {
      venueProfile = primaryRes.data;
    } else if (
      primaryRes.error.code === "42703" ||
      String(primaryRes.error.message || "").toLowerCase().includes("approval_status")
    ) {
      const legacyRes = await admin
        .from("profiles")
        .select("id, entity_type, slug")
        .eq("id", input.venueProfileId)
        .maybeSingle();
      venueProfile = legacyRes.data ? { ...legacyRes.data, approval_status: "approved" } : null;
    }

    if (!venueProfile || venueProfile.entity_type !== "venue") {
      return { success: false, error: "Profil target bukan kategori Venue." };
    }

    if (venueProfile.approval_status !== "approved") {
      return {
        success: false,
        error:
          "Profil Venue Anda harus berstatus disetujui oleh Admin ESPORT SUMBAR sebelum dapat membuat atau menerbitkan zona booking.",
      };
    }

    const cleanName = String(input.name || "").trim();
    if (cleanName.length < 2 || cleanName.length > 100) {
      return { success: false, error: "Nama zona wajib diisi (2 sampai 100 karakter)." };
    }

    if (!ALLOWED_ZONE_TYPES.has(input.zoneType)) {
      return { success: false, error: "Kategori zona tidak valid." };
    }

    const unitCount = Math.trunc(Number(input.unitCount));
    const pricePerHourIdr = Math.trunc(Number(input.pricePerHourIdr));
    const openHour = Math.trunc(Number(input.openHour));
    const closeHour = Math.trunc(Number(input.closeHour));
    const minDurationHours = Math.trunc(Number(input.minDurationHours ?? 1));
    const maxDurationHours = Math.trunc(Number(input.maxDurationHours ?? 12));

    if (!Number.isFinite(unitCount) || unitCount < 1 || unitCount > 200) {
      return { success: false, error: "Jumlah unit PC / kursi harus antara 1 sampai 200." };
    }
    if (!Number.isFinite(pricePerHourIdr) || pricePerHourIdr < 0 || pricePerHourIdr > 5000000) {
      return { success: false, error: "Tarif per jam tidak valid (Rp 0 sampai Rp 5.000.000)." };
    }
    if (!Number.isFinite(openHour) || openHour < 0 || openHour > 23) {
      return { success: false, error: "Jam buka harus antara 00:00 sampai 23:00." };
    }
    if (!Number.isFinite(closeHour) || closeHour <= openHour || closeHour > 24) {
      return { success: false, error: "Jam tutup harus lebih besar dari jam buka (maksimal 24:00)." };
    }
    if (minDurationHours < 1 || minDurationHours > 12) {
      return { success: false, error: "Durasi minimal harus antara 1 sampai 12 jam." };
    }
    if (maxDurationHours < minDurationHours || maxDurationHours > 24) {
      return {
        success: false,
        error: "Durasi maksimal harus lebih besar atau sama dengan durasi minimal (maks. 24 jam).",
      };
    }

    const payload = {
      venue_profile_id: input.venueProfileId,
      name: cleanName,
      zone_type: input.zoneType,
      unit_count: unitCount,
      price_per_hour_idr: pricePerHourIdr,
      min_duration_hours: minDurationHours,
      max_duration_hours: maxDurationHours,
      specs_summary: String(input.specsSummary || "").trim().slice(0, 500) || null,
      open_hour: openHour,
      close_hour: closeHour,
      is_active: input.isActive ?? true,
      updated_at: new Date().toISOString(),
    };

    let savedId = input.id;
    if (input.id) {
      if (!isValidUuid(input.id)) {
        return { success: false, error: "ID zona tidak valid." };
      }
      const { data: updated, error } = await (admin as any)
        .from("venue_zones")
        .update(payload)
        .eq("id", input.id)
        .eq("venue_profile_id", input.venueProfileId)
        .select("id")
        .maybeSingle();

      if (error || !updated) {
        return {
          success: false,
          error: error?.message || "Zona tidak ditemukan atau gagal diperbarui.",
        };
      }
      savedId = updated.id;
    } else {
      const { data: inserted, error } = await (admin as any)
        .from("venue_zones")
        .insert(payload)
        .select("id")
        .single();

      if (error || !inserted) {
        return {
          success: false,
          error: error?.message || "Gagal menambahkan zona baru.",
        };
      }
      savedId = inserted.id;
    }

    revalidatePath("/me/venue");
    if (venueProfile.slug) {
      revalidatePath(`/venue/${venueProfile.slug}`);
    }

    return { success: true, zoneId: savedId };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan zona venue.",
    };
  }
}

export async function deleteVenueZoneAction(
  zoneId: string,
  venueProfileId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData?.user?.id;

    if (!userId) {
      return { success: false, error: "Akses ditolak: Silakan masuk terlebih dahulu." };
    }
    if (!isValidUuid(zoneId) || !isValidUuid(venueProfileId)) {
      return { success: false, error: "Parameter zona atau venue tidak valid." };
    }

    const role = await getProfileManagerRole(userId, venueProfileId);
    if (!role) {
      return { success: false, error: "Akses ditolak: Anda bukan pengurus venue ini." };
    }

    const admin = createAdminClient();
    const { data: venueProfile } = await admin
      .from("profiles")
      .select("slug")
      .eq("id", venueProfileId)
      .maybeSingle();

    const { error } = await (admin as any)
      .from("venue_zones")
      .delete()
      .eq("id", zoneId)
      .eq("venue_profile_id", venueProfileId);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath("/me/venue");
    if (venueProfile?.slug) {
      revalidatePath(`/venue/${venueProfile.slug}`);
    }

    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menghapus zona.",
    };
  }
}

export interface CreateVenueBookingInput {
  zoneId: string;
  bookingDate: string;
  startHour: number;
  durationHours: number;
  unitsBooked: number;
  customerName: string;
  customerContact: string;
  teamName?: string;
  paymentMethod: VenuePaymentMethod;
  notes?: string;
}

export interface CreateVenueBookingResult {
  success: boolean;
  bookingId?: string;
  bookingCode?: string;
  totalPriceIdr?: number;
  error?: string;
}

export async function createVenueBookingAction(
  input: CreateVenueBookingInput
): Promise<CreateVenueBookingResult> {
  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData?.user?.id;

    if (!userId) {
      return {
        success: false,
        error: "Anda harus masuk ke akun ESPORT SUMBAR untuk melakukan booking PC / ruang venue.",
      };
    }

    const rate = checkSlidingRateLimit(`venue-booking:${userId}`, 5, 15 * 60 * 1000);
    if (!rate.allowed) {
      return {
        success: false,
        error: `Batas pemesanan sementara tercapai (maksimal 5 booking per 15 menit). Coba lagi dalam ${rate.retryAfterSec} detik.`,
      };
    }

    if (!isValidUuid(input.zoneId)) {
      return { success: false, error: "Zona PC / ruangan yang dipilih tidak valid." };
    }

    if (!DATE_REGEX.test(input.bookingDate)) {
      return { success: false, error: "Format tanggal booking tidak valid." };
    }

    const todayStr = getJakartaTodayDateString();
    const minMs = Date.parse(`${todayStr}T00:00:00Z`);
    const targetMs = Date.parse(`${input.bookingDate}T00:00:00Z`);
    const maxMs = minMs + 14 * 24 * 60 * 60 * 1000;
    if (Number.isNaN(targetMs) || targetMs < minMs || targetMs > maxMs) {
      return {
        success: false,
        error: "Tanggal booking harus antara hari ini sampai 14 hari ke depan.",
      };
    }

    const startHour = Math.trunc(Number(input.startHour));
    const durationHours = Math.trunc(Number(input.durationHours));
    const unitsBooked = Math.trunc(Number(input.unitsBooked));

    if (!Number.isFinite(startHour) || startHour < 0 || startHour > 23) {
      return { success: false, error: "Jam mulai tidak valid." };
    }
    if (!Number.isFinite(durationHours) || durationHours < 1 || durationHours > 12) {
      return { success: false, error: "Durasi bermain harus antara 1 sampai 12 jam." };
    }
    if (startHour + durationHours > 24) {
      return { success: false, error: "Waktu selesai melebihi batas 24:00 WIB." };
    }
    if (!Number.isFinite(unitsBooked) || unitsBooked < 1 || unitsBooked > 50) {
      return { success: false, error: "Jumlah unit PC / kursi harus antara 1 sampai 50." };
    }

    const cleanName = String(input.customerName || "").trim();
    const cleanContact = String(input.customerContact || "").trim();
    if (cleanName.length < 2 || cleanName.length > 120) {
      return { success: false, error: "Nama pemesan wajib diisi (2 sampai 120 karakter)." };
    }
    if (cleanContact.length < 6 || cleanContact.length > 40) {
      return { success: false, error: "Nomor WhatsApp / kontak aktif wajib diisi." };
    }

    const paymentMethod: VenuePaymentMethod = ALLOWED_PAYMENT_METHODS.has(input.paymentMethod)
      ? input.paymentMethod
      : "pay_at_venue";

    const personalProfile = await getProfileByAccountId(userId).catch(() => null);
    const admin = createAdminClient();

    const { data: rpcRows, error: rpcErr } = await (admin as any).rpc(
      "create_venue_booking_atomic",
      {
        p_zone_id: input.zoneId,
        p_customer_account_id: userId,
        p_customer_profile_id: personalProfile?.id || null,
        p_customer_name: cleanName,
        p_customer_contact: cleanContact,
        p_team_name: input.teamName?.trim().slice(0, 120) || null,
        p_booking_date: input.bookingDate,
        p_start_hour: startHour,
        p_duration_hours: durationHours,
        p_units_booked: unitsBooked,
        p_payment_method: paymentMethod,
        p_notes: input.notes?.trim().slice(0, 400) || null,
      }
    );

    if (rpcErr) {
      return {
        success: false,
        error: rpcErr.message || "Gagal memproses reservasi venue.",
      };
    }

    const row = Array.isArray(rpcRows) ? rpcRows[0] : rpcRows;
    if (!row || row.error_message || !row.booking_id) {
      return {
        success: false,
        error: row?.error_message || "Slot tidak tersedia atau gagal membuat booking.",
      };
    }

    // Revalidate venue public page + owner queue + customer booking tracker & send notifications
    const { data: zoneMeta } = await (admin as any)
      .from("venue_zones")
      .select("venue_profile_id, name")
      .eq("id", input.zoneId)
      .maybeSingle();

    const timeSlot = `${String(startHour).padStart(2, "0")}:00 - ${String(
      startHour + durationHours
    ).padStart(2, "0")}:00 WIB`;
    const bookingCode = String(row.booking_code);
    const bookingId = String(row.booking_id);
    let venueDisplayName = "Venue";

    if (zoneMeta?.venue_profile_id) {
      const { data: venueMeta } = await admin
        .from("profiles")
        .select("id, account_id, display_name, slug")
        .eq("id", zoneMeta.venue_profile_id)
        .maybeSingle();

      if (venueMeta?.display_name) {
        venueDisplayName = venueMeta.display_name;
      }
      if (venueMeta?.slug) {
        revalidatePath(`/venue/${venueMeta.slug}`);
      }

      const operatorAccounts = await getVenueOperatorAccountIds(
        admin,
        String(zoneMeta.venue_profile_id),
        venueMeta?.account_id
      );
      await Promise.all(
        operatorAccounts.map((accId) =>
          sendVenueBookingNotification(admin, {
            accountId: accId,
            type: "booking_created",
            title: "Pesanan Booking Venue Baru",
            body: `${cleanName} memesan ${unitsBooked} unit di ${zoneMeta.name || "zona venue"} (${input.bookingDate}, ${timeSlot}). Kode: ${bookingCode}.`,
            actionUrl: "/me/venue",
            metadata: {
              bookingId,
              bookingCode,
              venueProfileId: zoneMeta.venue_profile_id,
              bookingDate: input.bookingDate,
            },
          })
        )
      );
    }

    await sendVenueBookingNotification(admin, {
      accountId: userId,
      type: "booking_submitted",
      title: "Booking Venue Berhasil Dikirim",
      body: `Pesanan Anda di ${venueDisplayName} (${zoneMeta?.name || "Zona"}, ${input.bookingDate} ${timeSlot}) tercatat dengan kode ${bookingCode}.`,
      actionUrl: "/me/bookings",
      metadata: {
        bookingId,
        bookingCode,
        venueProfileId: zoneMeta?.venue_profile_id || null,
        bookingDate: input.bookingDate,
      },
    });

    revalidatePath("/me/bookings");
    revalidatePath("/me/venue");

    return {
      success: true,
      bookingId,
      bookingCode,
      totalPriceIdr: Number(row.total_price_idr) || 0,
    };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Terjadi kesalahan saat membuat booking.",
    };
  }
}

export async function updateVenueBookingStatusAction(
  bookingId: string,
  status: VenueBookingStatus,
  operatorNotes?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData?.user?.id;

    if (!userId) {
      return { success: false, error: "Akses ditolak: Silakan masuk terlebih dahulu." };
    }
    if (!isValidUuid(bookingId)) {
      return { success: false, error: "ID booking tidak valid." };
    }

    const admin = createAdminClient();
    const { data: booking } = await (admin as any)
      .from("venue_bookings")
      .select("id, venue_profile_id, customer_account_id, status, booking_code, customer_name, booking_date")
      .eq("id", bookingId)
      .maybeSingle();

    if (!booking) {
      return { success: false, error: "Data booking tidak ditemukan." };
    }

    const managerRole = await getProfileManagerRole(userId, String(booking.venue_profile_id));
    const isCustomer = String(booking.customer_account_id) === userId;

    if (managerRole) {
      if (!OPERATOR_ALLOWED_STATUSES.has(status)) {
        return { success: false, error: "Transisi status booking tidak valid." };
      }
    } else if (isCustomer) {
      if (status !== "cancelled") {
        return {
          success: false,
          error: "Pelanggan hanya dapat membatalkan booking miliknya sendiri.",
        };
      }
      if (booking.status !== "pending" && booking.status !== "confirmed") {
        return {
          success: false,
          error: "Booking yang sudah berjalan atau selesai tidak dapat dibatalkan.",
        };
      }
    } else {
      return {
        success: false,
        error: "Akses ditolak: Anda tidak memiliki izin mengubah status booking ini.",
      };
    }

    const updatePayload: Record<string, any> = {
      status,
      updated_at: new Date().toISOString(),
    };

    if (managerRole && operatorNotes !== undefined) {
      updatePayload.operator_notes = operatorNotes.trim().slice(0, 400) || null;
    }

    const { error } = await (admin as any)
      .from("venue_bookings")
      .update(updatePayload)
      .eq("id", bookingId);

    if (error) {
      return { success: false, error: error.message };
    }

    const { data: venueMeta } = await admin
      .from("profiles")
      .select("id, account_id, display_name, slug")
      .eq("id", booking.venue_profile_id)
      .maybeSingle();

    const venueName = venueMeta?.display_name || "Venue";
    const bookingCode = booking.booking_code ? ` (${booking.booking_code})` : "";
    const bookingDateText = booking.booking_date || "";

    if (isCustomer && !managerRole) {
      const operatorAccounts = await getVenueOperatorAccountIds(
        admin,
        String(booking.venue_profile_id),
        venueMeta?.account_id
      );
      await Promise.all(
        operatorAccounts.map((accId) =>
          sendVenueBookingNotification(admin, {
            accountId: accId,
            type: "booking_updated",
            title: "Booking Dibatalkan Pelanggan",
            body: `${booking.customer_name || "Pelanggan"} membatalkan pesanan${bookingCode} untuk tanggal ${bookingDateText}.`,
            actionUrl: "/me/venue",
            metadata: {
              bookingId,
              bookingCode: booking.booking_code || null,
              status,
            },
          })
        )
      );
    } else {
      const cleanNote = operatorNotes?.trim() ? ` Catatan: ${operatorNotes.trim()}` : "";
      const customerCopy: Record<string, { title: string; body: string }> = {
        confirmed: {
          title: "Booking Venue Dikonfirmasi",
          body: `Pesanan${bookingCode} di ${venueName} (${bookingDateText}) telah dikonfirmasi oleh pengelola.${cleanNote}`,
        },
        checked_in: {
          title: "Check-In Venue Berhasil",
          body: `Kehadiran Anda untuk pesanan${bookingCode} di ${venueName} telah tercatat Check-In.`,
        },
        completed: {
          title: "Sesi Booking Venue Selesai",
          body: `Sesi bermain untuk pesanan${bookingCode} di ${venueName} telah selesai. Terima kasih.`,
        },
        cancelled: {
          title: "Booking Venue Dibatalkan",
          body: `Pesanan${bookingCode} di ${venueName} dibatalkan oleh pengelola.${cleanNote}`,
        },
        no_show: {
          title: "Booking Ditandai Tidak Hadir",
          body: `Pesanan${bookingCode} di ${venueName} ditandai tidak hadir (No Show).${cleanNote}`,
        },
      };
      const copy = customerCopy[status] || {
        title: "Status Booking Venue Diperbarui",
        body: `Status pesanan${bookingCode} di ${venueName} diperbarui menjadi ${status}.`,
      };
      await sendVenueBookingNotification(admin, {
        accountId: booking.customer_account_id ? String(booking.customer_account_id) : null,
        type: "booking_updated",
        title: copy.title,
        body: copy.body,
        actionUrl: "/me/bookings",
        metadata: {
          bookingId,
          bookingCode: booking.booking_code || null,
          status,
        },
      });
    }

    revalidatePath("/me/bookings");
    revalidatePath("/me/venue");
    if (venueMeta?.slug) {
      revalidatePath(`/venue/${venueMeta.slug}`);
    }

    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal memperbarui status booking.",
    };
  }
}
