import { createAdminClient, createPublicServerClient } from "@/lib/supabase/server";

export type VenueZoneType =
  | "regular_pc"
  | "vip_pc"
  | "bootcamp_room"
  | "console_booth"
  | "tournament_stage";

export type VenueBookingStatus =
  | "pending"
  | "confirmed"
  | "checked_in"
  | "completed"
  | "cancelled"
  | "no_show";

export type VenuePaymentMethod = "pay_at_venue" | "transfer_manual" | "qris_venue";

export interface VenueZoneItem {
  id: string;
  venueProfileId: string;
  name: string;
  zoneType: VenueZoneType;
  unitCount: number;
  pricePerHourIdr: number;
  minDurationHours: number;
  maxDurationHours: number;
  specsSummary: string;
  openHour: number;
  closeHour: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VenueBookingItem {
  id: string;
  bookingCode: string;
  venueProfileId: string;
  venueName: string;
  venueSlug: string;
  zoneId: string;
  zoneName: string;
  zoneType: VenueZoneType;
  customerAccountId: string;
  customerProfileId: string | null;
  customerName: string;
  customerContact: string;
  teamName: string | null;
  bookingDate: string;
  startHour: number;
  durationHours: number;
  endHour: number;
  unitsBooked: number;
  totalPriceIdr: number;
  paymentMethod: VenuePaymentMethod;
  status: VenueBookingStatus;
  notes: string | null;
  operatorNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ZoneAvailabilitySnapshot {
  zoneId: string;
  bookingDate: string;
  unitCount: number;
  openHour: number;
  closeHour: number;
  hourlyRemaining: Record<number, number>;
}

export interface VenueOwnerDashboardData {
  zones: VenueZoneItem[];
  bookings: VenueBookingItem[];
  todayDate: string;
  todayStats: {
    totalBookingsToday: number;
    pendingCount: number;
    activeUnitsToday: number;
    estimatedRevenueTodayIdr: number;
  };
}

export const ZONE_TYPE_LABELS: Record<VenueZoneType, string> = {
  regular_pc: "Area Reguler PC",
  vip_pc: "VIP / Arena PC",
  bootcamp_room: "Ruang Bootcamp Tim",
  console_booth: "Console / PS5 Booth",
  tournament_stage: "Panggung Turnamen",
};

export const BOOKING_STATUS_LABELS: Record<VenueBookingStatus, string> = {
  pending: "Menunggu Konfirmasi",
  confirmed: "Dikonfirmasi",
  checked_in: "Sedang Bermain",
  completed: "Selesai",
  cancelled: "Dibatalkan",
  no_show: "Tidak Hadir",
};

export const PAYMENT_METHOD_LABELS: Record<VenuePaymentMethod, string> = {
  pay_at_venue: "Bayar di Kasir Warnet",
  qris_venue: "QRIS Venue",
  transfer_manual: "Transfer Manual",
};

export function getJakartaTodayDateString(): string {
  const now = new Date();
  const jakartaMs = now.getTime() + 7 * 60 * 60 * 1000;
  const jakartaDate = new Date(jakartaMs);
  return jakartaDate.toISOString().slice(0, 10);
}

export function formatIdr(amount: number): string {
  return `Rp ${Math.max(0, Math.round(amount)).toLocaleString("id-ID")}`;
}

export function formatHourRange(startHour: number, endHour: number): string {
  const s = `${String(startHour).padStart(2, "0")}:00`;
  const e = `${String(endHour).padStart(2, "0")}:00`;
  return `${s} - ${e} WIB`;
}

function mapZoneRow(row: any): VenueZoneItem {
  return {
    id: String(row.id),
    venueProfileId: String(row.venue_profile_id),
    name: String(row.name || "Zona PC"),
    zoneType: (row.zone_type || "regular_pc") as VenueZoneType,
    unitCount: Number(row.unit_count) || 1,
    pricePerHourIdr: Number(row.price_per_hour_idr) || 0,
    minDurationHours: Number(row.min_duration_hours) || 1,
    maxDurationHours: Number(row.max_duration_hours) || 12,
    specsSummary: String(row.specs_summary || ""),
    openHour: Number(row.open_hour ?? 9),
    closeHour: Number(row.close_hour ?? 23),
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at || ""),
    updatedAt: String(row.updated_at || ""),
  };
}

/**
 * Mengambil seluruh zona aktif publik milik sebuah venue, diurutkan dari tarif termurah.
 * Graceful fallback ke [] bila tabel venue_zones belum dimigrasi.
 */
export async function getPublicVenueZones(venueProfileId: string): Promise<VenueZoneItem[]> {
  if (!venueProfileId) return [];
  try {
    const supabase = createPublicServerClient();
    const { data, error } = await (supabase as any)
      .from("venue_zones")
      .select(
        "id, venue_profile_id, name, zone_type, unit_count, price_per_hour_idr, min_duration_hours, max_duration_hours, specs_summary, open_hour, close_hour, is_active, created_at, updated_at"
      )
      .eq("venue_profile_id", venueProfileId)
      .eq("is_active", true)
      .order("price_per_hour_idr", { ascending: true });

    if (error || !Array.isArray(data)) return [];
    return data.map(mapZoneRow);
  } catch {
    return [];
  }
}

/**
 * Menghitung sisa unit PC/kursi per jam (0..23) secara langsung dari interval overlap
 * tabel venue_bookings (tanpa baris slot kosong).
 */
export async function getZoneHourlyAvailability(
  zoneId: string,
  bookingDate: string
): Promise<ZoneAvailabilitySnapshot | null> {
  if (!zoneId || !bookingDate) return null;
  try {
    const admin = createAdminClient();
    const { data: zoneRow, error: zoneErr } = await (admin as any)
      .from("venue_zones")
      .select("id, unit_count, open_hour, close_hour, is_active")
      .eq("id", zoneId)
      .maybeSingle();

    if (zoneErr || !zoneRow) return null;

    const unitCount = Number(zoneRow.unit_count) || 1;
    const openHour = Number(zoneRow.open_hour ?? 9);
    const closeHour = Number(zoneRow.close_hour ?? 23);

    const { data: bookings } = await (admin as any)
      .from("venue_bookings")
      .select("start_hour, end_hour, units_booked")
      .eq("zone_id", zoneId)
      .eq("booking_date", bookingDate)
      .in("status", ["pending", "confirmed", "checked_in"]);

    const hourlyRemaining: Record<number, number> = {};
    for (let hr = 0; hr <= 23; hr++) {
      if (hr < openHour || hr >= closeHour || !zoneRow.is_active) {
        hourlyRemaining[hr] = 0;
        continue;
      }
      let used = 0;
      for (const b of bookings || []) {
        const bStart = Number(b.start_hour);
        const bEnd = Number(b.end_hour);
        const bUnits = Number(b.units_booked) || 0;
        if (bStart <= hr && bEnd > hr) {
          used += bUnits;
        }
      }
      hourlyRemaining[hr] = Math.max(0, unitCount - used);
    }

    return {
      zoneId,
      bookingDate,
      unitCount,
      openHour,
      closeHour,
      hourlyRemaining,
    };
  } catch {
    return null;
  }
}

/**
 * Data Command Center Pemilik Venue: seluruh zona, 50 booking terbaru, dan ringkasan hari ini.
 */
export async function getVenueOwnerDashboardData(
  venueProfileId: string
): Promise<VenueOwnerDashboardData> {
  const todayDate = getJakartaTodayDateString();
  const empty: VenueOwnerDashboardData = {
    zones: [],
    bookings: [],
    todayDate,
    todayStats: {
      totalBookingsToday: 0,
      pendingCount: 0,
      activeUnitsToday: 0,
      estimatedRevenueTodayIdr: 0,
    },
  };

  if (!venueProfileId) return empty;

  try {
    const admin = createAdminClient();
    const [zonesRes, bookingsRes, venueRes] = await Promise.all([
      (admin as any)
        .from("venue_zones")
        .select("*")
        .eq("venue_profile_id", venueProfileId)
        .order("price_per_hour_idr", { ascending: true }),
      (admin as any)
        .from("venue_bookings")
        .select("*")
        .eq("venue_profile_id", venueProfileId)
        .order("booking_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(50),
      admin
        .from("profiles")
        .select("id, display_name, slug")
        .eq("id", venueProfileId)
        .maybeSingle(),
    ]);

    const zones: VenueZoneItem[] = Array.isArray(zonesRes.data)
      ? zonesRes.data.map(mapZoneRow)
      : [];
    const zoneMap = new Map<string, VenueZoneItem>();
    zones.forEach((z) => zoneMap.set(z.id, z));

    const venueName = venueRes.data?.display_name || "Venue";
    const venueSlug = venueRes.data?.slug || "";

    const bookings: VenueBookingItem[] = Array.isArray(bookingsRes.data)
      ? bookingsRes.data.map((b: any) => {
          const z = zoneMap.get(String(b.zone_id));
          return {
            id: String(b.id),
            bookingCode: String(b.booking_code),
            venueProfileId: String(b.venue_profile_id),
            venueName,
            venueSlug,
            zoneId: String(b.zone_id),
            zoneName: z?.name || "Zona PC",
            zoneType: z?.zoneType || "regular_pc",
            customerAccountId: String(b.customer_account_id),
            customerProfileId: b.customer_profile_id ? String(b.customer_profile_id) : null,
            customerName: String(b.customer_name || ""),
            customerContact: String(b.customer_contact || ""),
            teamName: b.team_name ? String(b.team_name) : null,
            bookingDate: String(b.booking_date),
            startHour: Number(b.start_hour),
            durationHours: Number(b.duration_hours),
            endHour: Number(b.end_hour),
            unitsBooked: Number(b.units_booked),
            totalPriceIdr: Number(b.total_price_idr) || 0,
            paymentMethod: (b.payment_method || "pay_at_venue") as VenuePaymentMethod,
            status: (b.status || "pending") as VenueBookingStatus,
            notes: b.notes ? String(b.notes) : null,
            operatorNotes: b.operator_notes ? String(b.operator_notes) : null,
            createdAt: String(b.created_at || ""),
            updatedAt: String(b.updated_at || ""),
          };
        })
      : [];

    let totalBookingsToday = 0;
    let pendingCount = 0;
    let activeUnitsToday = 0;
    let estimatedRevenueTodayIdr = 0;

    for (const b of bookings) {
      if (b.status === "pending") {
        pendingCount++;
      }
      if (b.bookingDate === todayDate) {
        totalBookingsToday++;
        if (b.status === "pending" || b.status === "confirmed" || b.status === "checked_in") {
          activeUnitsToday += b.unitsBooked;
        }
        if (b.status !== "cancelled" && b.status !== "no_show") {
          estimatedRevenueTodayIdr += b.totalPriceIdr;
        }
      }
    }

    return {
      zones,
      bookings,
      todayDate,
      todayStats: {
        totalBookingsToday,
        pendingCount,
        activeUnitsToday,
        estimatedRevenueTodayIdr,
      },
    };
  } catch {
    return empty;
  }
}

/**
 * Mengambil 30 riwayat booking terbaru milik gamer beserta nama venue dan zona.
 */
export async function getCustomerBookings(accountId: string): Promise<VenueBookingItem[]> {
  if (!accountId) return [];
  try {
    const admin = createAdminClient();
    const { data: rows, error } = await (admin as any)
      .from("venue_bookings")
      .select("*")
      .eq("customer_account_id", accountId)
      .order("created_at", { ascending: false })
      .limit(30);

    if (error || !Array.isArray(rows) || rows.length === 0) return [];

    const venueIds = Array.from(new Set(rows.map((r: any) => String(r.venue_profile_id))));
    const zoneIds = Array.from(new Set(rows.map((r: any) => String(r.zone_id))));

    const [venuesRes, zonesRes] = await Promise.all([
      admin
        .from("profiles")
        .select("id, display_name, slug")
        .in("id", venueIds),
      (admin as any)
        .from("venue_zones")
        .select("id, name, zone_type")
        .in("id", zoneIds),
    ]);

    const venueMap = new Map<string, { display_name: string; slug: string }>();
    for (const v of venuesRes.data || []) {
      venueMap.set(String(v.id), { display_name: v.display_name, slug: v.slug });
    }

    const zoneMap = new Map<string, { name: string; zone_type: VenueZoneType }>();
    for (const z of zonesRes.data || []) {
      zoneMap.set(String(z.id), {
        name: String(z.name || "Zona PC"),
        zone_type: (z.zone_type || "regular_pc") as VenueZoneType,
      });
    }

    return rows.map((b: any) => {
      const venue = venueMap.get(String(b.venue_profile_id));
      const zone = zoneMap.get(String(b.zone_id));
      return {
        id: String(b.id),
        bookingCode: String(b.booking_code),
        venueProfileId: String(b.venue_profile_id),
        venueName: venue?.display_name || "Venue Gaming",
        venueSlug: venue?.slug || "",
        zoneId: String(b.zone_id),
        zoneName: zone?.name || "Zona PC",
        zoneType: zone?.zone_type || "regular_pc",
        customerAccountId: String(b.customer_account_id),
        customerProfileId: b.customer_profile_id ? String(b.customer_profile_id) : null,
        customerName: String(b.customer_name || ""),
        customerContact: String(b.customer_contact || ""),
        teamName: b.team_name ? String(b.team_name) : null,
        bookingDate: String(b.booking_date),
        startHour: Number(b.start_hour),
        durationHours: Number(b.duration_hours),
        endHour: Number(b.end_hour),
        unitsBooked: Number(b.units_booked),
        totalPriceIdr: Number(b.total_price_idr) || 0,
        paymentMethod: (b.payment_method || "pay_at_venue") as VenuePaymentMethod,
        status: (b.status || "pending") as VenueBookingStatus,
        notes: b.notes ? String(b.notes) : null,
        operatorNotes: b.operator_notes ? String(b.operator_notes) : null,
        createdAt: String(b.created_at || ""),
        updatedAt: String(b.updated_at || ""),
      };
    });
  } catch {
    return [];
  }
}
