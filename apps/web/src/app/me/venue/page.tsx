import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import {
  Monitor,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowUpRight,
  Trash2,
  Power,
  Check,
  XCircle,
  Play,
  Flag,
  UserX,
  Calendar,
  Cpu,
  Edit3,
} from "lucide-react";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LifecycleProgressStrip } from "@/components/journey/LifecycleProgressStrip";
import { WorkspaceFreshSync } from "@/components/journey/WorkspaceFreshSync";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import {
  getVenueOwnerDashboardData,
  ZONE_TYPE_LABELS,
  BOOKING_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  formatIdr,
  formatHourRange,
  type VenueZoneType,
  type VenueBookingStatus,
} from "@/lib/services/venue-booking";
import {
  saveVenueZoneAction,
  deleteVenueZoneAction,
  updateVenueBookingStatusAction,
} from "@/app/actions/venue-booking";

export const metadata: Metadata = {
  title: "Kelola Booking Venue & Zona PC | ESPORT SUMBAR",
  description:
    "Pusat operasi pemilik warnet, iCafe, dan arena gaming: atur zona PC, tarif per jam, dan antrean booking pelanggan secara real-time.",
};

async function submitZoneFormAction(formData: FormData) {
  "use server";
  const venueProfileId = String(formData.get("venueProfileId") || "");
  const id = String(formData.get("zoneId") || "").trim() || undefined;
  const name = String(formData.get("name") || "").trim();
  const zoneType = String(formData.get("zoneType") || "regular_pc") as VenueZoneType;
  const unitCount = Number(formData.get("unitCount") || 10);
  const pricePerHourIdr = Number(formData.get("pricePerHourIdr") || 8000);
  const minDurationHours = Number(formData.get("minDurationHours") || 1);
  const maxDurationHours = Number(formData.get("maxDurationHours") || 12);
  const openHour = Number(formData.get("openHour") || 9);
  const closeHour = Number(formData.get("closeHour") || 23);
  const specsSummary = String(formData.get("specsSummary") || "").trim();
  const isActive = formData.get("isActive") !== "off";

  const res = await saveVenueZoneAction({
    id,
    venueProfileId,
    name,
    zoneType,
    unitCount,
    pricePerHourIdr,
    minDurationHours,
    maxDurationHours,
    openHour,
    closeHour,
    specsSummary,
    isActive,
  });

  if (!res.success) {
    redirect(
      `/me/venue?venue=${encodeURIComponent(venueProfileId)}&status=error&msg=${encodeURIComponent(
        res.error || "Gagal menyimpan zona PC."
      )}`
    );
  }
  redirect(`/me/venue?venue=${encodeURIComponent(venueProfileId)}&status=zone_saved`);
}

async function toggleZoneActiveAction(formData: FormData) {
  "use server";
  const venueProfileId = String(formData.get("venueProfileId") || "");
  const zoneId = String(formData.get("zoneId") || "");
  const nextActive = String(formData.get("nextActive") || "true") === "true";

  const admin = createAdminClient();
  const { data: zone } = await (admin as any)
    .from("venue_zones")
    .select("*")
    .eq("id", zoneId)
    .eq("venue_profile_id", venueProfileId)
    .maybeSingle();

  if (!zone) {
    redirect(`/me/venue?venue=${encodeURIComponent(venueProfileId)}&status=error&msg=Zona+tidak+ditemukan`);
  }

  const res = await saveVenueZoneAction({
    id: zone.id,
    venueProfileId,
    name: zone.name,
    zoneType: zone.zone_type,
    unitCount: zone.unit_count,
    pricePerHourIdr: zone.price_per_hour_idr,
    minDurationHours: zone.min_duration_hours,
    maxDurationHours: zone.max_duration_hours,
    openHour: zone.open_hour,
    closeHour: zone.close_hour,
    specsSummary: zone.specs_summary || "",
    isActive: nextActive,
  });

  if (!res.success) {
    redirect(
      `/me/venue?venue=${encodeURIComponent(venueProfileId)}&status=error&msg=${encodeURIComponent(
        res.error || "Gagal memperbarui status zona."
      )}`
    );
  }
  redirect(`/me/venue?venue=${encodeURIComponent(venueProfileId)}&status=zone_toggled`);
}

async function removeZoneFormAction(formData: FormData) {
  "use server";
  const venueProfileId = String(formData.get("venueProfileId") || "");
  const zoneId = String(formData.get("zoneId") || "");

  const res = await deleteVenueZoneAction(zoneId, venueProfileId);
  if (!res.success) {
    redirect(
      `/me/venue?venue=${encodeURIComponent(venueProfileId)}&status=error&msg=${encodeURIComponent(
        res.error || "Gagal menghapus zona."
      )}`
    );
  }
  redirect(`/me/venue?venue=${encodeURIComponent(venueProfileId)}&status=zone_deleted`);
}

async function bookingStatusFormAction(formData: FormData) {
  "use server";
  const venueProfileId = String(formData.get("venueProfileId") || "");
  const bookingId = String(formData.get("bookingId") || "");
  const nextStatus = String(formData.get("nextStatus") || "confirmed") as VenueBookingStatus;
  const filter = String(formData.get("filter") || "all");

  const res = await updateVenueBookingStatusAction(bookingId, nextStatus);
  if (!res.success) {
    redirect(
      `/me/venue?venue=${encodeURIComponent(venueProfileId)}&filter=${encodeURIComponent(
        filter
      )}&status=error&msg=${encodeURIComponent(res.error || "Gagal mengubah status booking.")}`
    );
  }
  redirect(
    `/me/venue?venue=${encodeURIComponent(venueProfileId)}&filter=${encodeURIComponent(
      filter
    )}&status=booking_updated`
  );
}

const STATUS_BADGE_STYLES: Record<VenueBookingStatus, string> = {
  pending: "bg-[#8A6208]/12 text-[#8A6208] border-[#8A6208]/35",
  confirmed: "bg-[#116B42]/12 text-[#116B42] border-[#116B42]/35",
  checked_in: "bg-[#D91147]/12 text-[#B80D3B] border-[#D91147]/35",
  completed: "bg-[#111216]/10 text-[#111216] border-[#111216]/25",
  cancelled: "bg-[#D92D20]/10 text-[#B42318] border-[#D92D20]/30",
  no_show: "bg-[#4E5260]/12 text-[#4E5260] border-[#4E5260]/30",
};

export default async function VenueOwnerCommandCenterPage({
  searchParams,
}: {
  searchParams: Promise<{
    venue?: string;
    editZone?: string;
    filter?: string;
    status?: string;
    msg?: string;
  }>;
}) {
  await connection();
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();

  if (!authData?.user) {
    redirect("/login?redirect=/me/venue");
  }

  const managed = await getManagedProfilesForAccount(authData.user.id);
  const venueProfiles = managed.filter((m) => m.entityType === "venue");
  const hasAnyProfile = managed.length > 0;
  const anyVerified = managed.some((m) => m.verificationStatus === "verified");

  if (venueProfiles.length === 0) {
    return (
      <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col">
        <Navbar />
        <LifecycleProgressStrip hasProfile={hasAnyProfile} isVerified={anyVerified} tone="dark" />
        <main className="flex-1 flex flex-col">
          <section className="w-full bg-[#0B0C10] border-b border-white/12 py-12">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                Workspace Pemilik Warnet &amp; Arena
              </span>
              <h1 className="font-heading text-3xl sm:text-5xl font-black uppercase text-[#F7F6F2] mt-1">
                Kelola Booking Venue &amp; PC Rental
              </h1>
              <p className="text-sm text-[#A8ABB6] mt-2 max-w-2xl leading-relaxed">
                Ubah warnet, iCafe, PlayStation lounge, atau ruang bootcamp Anda menjadi etalase
                pemesanan kursi PC daring tanpa bentrok jadwal.
              </p>
            </div>
          </section>

          <section className="w-full bg-[#F3F0E8] text-[#111216] flex-1 py-12 pb-24 lg:pb-16">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="p-6 sm:p-8 bg-[#FAF9F5] border-l-4 border-[#D91147] flex flex-col gap-4">
                <div className="flex items-center gap-2.5 text-[#B80D3B]">
                  <Monitor className="w-5 h-5" aria-hidden="true" />
                  <h2 className="font-heading text-2xl font-black uppercase text-[#111216]">
                    Belum Ada Profil Venue Terdaftar
                  </h2>
                </div>
                <p className="text-sm text-[#4E5260] leading-relaxed max-w-2xl">
                  Akun Anda belum mengelola profil kategori <strong>Venue</strong>. Daftarkan
                  warnet, iCafe, atau arena gaming Anda sekarang untuk mulai mengatur zona PC
                  (Reguler, VIP, Bootcamp), tarif per jam, dan antrean booking pelanggan.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href="/onboarding?mode=org&type=venue"
                    className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-colors"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Daftarkan Venue / Warnet</span>
                  </Link>
                  <Link
                    href="/me/bookings"
                    className="min-h-[46px] px-5 py-2.5 rounded-lg border border-[#111216]/24 hover:bg-[#111216] hover:text-white text-xs font-bold text-[#111216] inline-flex items-center gap-2 transition-colors"
                  >
                    <span>Lihat Riwayat Booking Saya</span>
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    );
  }

  const activeVenue =
    (sp.venue ? venueProfiles.find((v) => v.id === sp.venue) : null) || venueProfiles[0];

  const admin = createAdminClient();
  const [venueRowRes, dashboard] = await Promise.all([
    (admin.from("profiles") as any)
      .select("id, slug, display_name, approval_status, approval_notes, verification_status")
      .eq("id", activeVenue.id)
      .maybeSingle(),
    getVenueOwnerDashboardData(activeVenue.id),
  ]);

  const approvalStatus = String(venueRowRes.data?.approval_status || "approved");
  const approvalNotes = String(venueRowRes.data?.approval_notes || "");
  const editingZone = sp.editZone
    ? dashboard.zones.find((z) => z.id === sp.editZone) || null
    : null;

  const activeFilter = sp.filter || "all";
  const filteredBookings =
    activeFilter === "all"
      ? dashboard.bookings
      : dashboard.bookings.filter((b) => b.status === activeFilter);

  const filterTabs: { id: string; label: string }[] = [
    { id: "all", label: `Semua (${dashboard.bookings.length})` },
    {
      id: "pending",
      label: `Menunggu (${dashboard.bookings.filter((b) => b.status === "pending").length})`,
    },
    {
      id: "confirmed",
      label: `Dikonfirmasi (${dashboard.bookings.filter((b) => b.status === "confirmed").length})`,
    },
    {
      id: "checked_in",
      label: `Bermain (${dashboard.bookings.filter((b) => b.status === "checked_in").length})`,
    },
    { id: "completed", label: "Selesai" },
    { id: "cancelled", label: "Batal" },
  ];

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col">
      <Navbar />
      <LifecycleProgressStrip
        hasProfile={true}
        isVerified={activeVenue.verificationStatus === "verified"}
        tone="dark"
      />

      <main className="flex-1 flex flex-col">
        {/* =============================================================== */}
        {/* BAND 1: ARENA OBSIDIAN OWNER COMMAND HEADER & TODAY METRICS     */}
        {/* =============================================================== */}
        <section className="w-full bg-[#0B0C10] border-b border-white/12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col gap-6">
            {venueProfiles.length > 1 && (
              <div className="pb-4 border-b border-white/10 flex flex-wrap items-center gap-2">
                {venueProfiles.map((vp) => (
                  <Link
                    key={vp.id}
                    href={`/me/venue?venue=${vp.id}`}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-2 transition-colors ${
                      vp.id === activeVenue.id
                        ? "bg-[#14161D] border-[#D91147] text-white"
                        : "border-white/14 text-[#A8ABB6] hover:text-white"
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5 text-[#D8A93A]" aria-hidden="true" />
                    <span>{vp.displayName}</span>
                  </Link>
                ))}
              </div>
            )}

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                  Venue Command Center / {dashboard.todayDate}
                </span>
                <h1 className="font-heading text-3xl sm:text-5xl font-black uppercase text-[#F7F6F2] mt-1">
                  {activeVenue.displayName}
                </h1>
                <p className="text-sm text-[#A8ABB6] mt-1">
                  Kelola zona PC, tarif per jam, dan konfirmasi antrean booking pelanggan warnet Anda.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href={`/me/edit?profile=${activeVenue.id}`}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-white/20 hover:bg-white hover:text-[#0B0C10] text-xs font-bold text-[#F7F6F2] inline-flex items-center gap-2 transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Edit Sampul &amp; Profil</span>
                </Link>
                {approvalStatus === "approved" && (
                  <Link
                    href={`/venue/${activeVenue.slug}`}
                    className="min-h-[42px] px-4 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
                  >
                    <span>Lihat Halaman Publik</span>
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>

            {approvalStatus === "approved" && (
              <div className="p-4 sm:p-5 rounded-xl border border-[#2BB673]/40 bg-[#0F241B] text-[#E6F7EF] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#34D399] block">
                      Venue Disetujui Admin ESPORT SUMBAR &bull; Siap Menerima Booking
                    </span>
                    <p className="text-xs sm:text-sm text-[#E6F7EF] mt-0.5 leading-relaxed">
                      {dashboard.zones.length === 0
                        ? `Profil venue ${activeVenue.displayName} sudah aktif di direktori publik. Tambahkan minimal 1 Zona PC & Tarif pada formulir di bawah agar tombol reservasi gamer langsung tampil aktif.`
                        : `Profil venue aktif dengan ${dashboard.zones.filter((z) => z.isActive).length} zona PC tersedia. Gamer dapat langsung memilih jam bermain dan memesan kursi secara daring.`}
                    </p>
                    {approvalNotes && (
                      <p className="text-[11px] text-[#9EE5C5] mt-1 font-mono">
                        Catatan Admin: {approvalNotes}
                      </p>
                    )}
                  </div>
                </div>
                <Link
                  href={`/venue/${activeVenue.slug}`}
                  className="min-h-[42px] px-4 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  <span>Buka Halaman Booking Publik</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            )}

            {approvalStatus === "pending_approval" && (
              <div className="p-4 sm:p-5 rounded-xl border border-[#D8A93A]/45 bg-[#1D1910] text-xs text-[#E5E7EB] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-[#D8A93A] shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="leading-relaxed">
                    <strong className="text-[#D8A93A] block mb-0.5">
                      Menunggu Persetujuan Admin ESPORT SUMBAR
                    </strong>
                    Anda sudah dapat menambahkan zona PC dan tarif sekarang. Pemesanan publik akan
                    aktif otomatis setelah Admin menyetujui profil venue Anda.
                  </p>
                </div>
                <WorkspaceFreshSync
                  profileId={activeVenue.id}
                  expectedApprovalStatus={approvalStatus}
                  showManualButton={true}
                  buttonLabel="Periksa Status Persetujuan"
                />
              </div>
            )}

            {approvalStatus === "rejected" && (
              <div className="p-4 border-l-4 border-[#D92D20] bg-[#14161D] text-xs text-[#FCA5A5] flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 text-[#FF6B63] shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">
                  <strong className="text-white">Persetujuan Venue Ditolak:</strong>{" "}
                  {approvalNotes || "Perbaiki data venue di Studio Profil lalu ajukan kembali."}
                </p>
              </div>
            )}

            {/* Today's 4-Metric Hairline Strip */}
            <dl className="grid grid-cols-2 lg:grid-cols-4 border-y border-white/12 divide-y lg:divide-y-0 lg:divide-x divide-white/12 py-4">
              <div className="py-2 lg:py-0 lg:pr-5">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[#A8ABB6]">
                  Booking Hari Ini
                </dt>
                <dd className="font-heading text-3xl font-black text-[#F7F6F2] tabular-nums mt-0.5">
                  {dashboard.todayStats.totalBookingsToday}
                </dd>
              </div>
              <div className="py-2 lg:py-0 lg:px-5">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[#A8ABB6]">
                  Menunggu Konfirmasi
                </dt>
                <dd className="font-heading text-3xl font-black text-[#FF4D79] tabular-nums mt-0.5">
                  {dashboard.todayStats.pendingCount}
                </dd>
              </div>
              <div className="py-2 lg:py-0 lg:px-5">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[#A8ABB6]">
                  Kursi / PC Terpesan Hari Ini
                </dt>
                <dd className="font-heading text-3xl font-black text-[#F7F6F2] tabular-nums mt-0.5">
                  {dashboard.todayStats.activeUnitsToday} Unit
                </dd>
              </div>
              <div className="py-2 lg:py-0 lg:pl-5">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[#A8ABB6]">
                  Estimasi Omzet Hari Ini
                </dt>
                <dd className="font-heading text-3xl font-black text-[#D8A93A] tabular-nums mt-0.5">
                  {formatIdr(dashboard.todayStats.estimatedRevenueTodayIdr)}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* =============================================================== */}
        {/* BAND 2: WARM EDITORIAL STONE ZONES & BOOKING QUEUE              */}
        {/* =============================================================== */}
        <section className="w-full bg-[#F3F0E8] text-[#111216] flex-1 pb-24 lg:pb-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-12">
            {/* Flash Banners */}
            {sp.status === "zone_saved" && (
              <div
                role="status"
                className="p-4 border-l-4 border-[#116B42] bg-[#FAF9F5] text-xs font-semibold text-[#116B42] flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Zona PC &amp; tarif berhasil disimpan.</span>
              </div>
            )}
            {sp.status === "zone_toggled" && (
              <div
                role="status"
                className="p-4 border-l-4 border-[#116B42] bg-[#FAF9F5] text-xs font-semibold text-[#116B42] flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Status aktif zona berhasil diperbarui.</span>
              </div>
            )}
            {sp.status === "zone_deleted" && (
              <div
                role="status"
                className="p-4 border-l-4 border-[#8A6208] bg-[#FAF9F5] text-xs font-semibold text-[#8A6208] flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Zona PC berhasil dihapus.</span>
              </div>
            )}
            {sp.status === "booking_updated" && (
              <div
                role="status"
                className="p-4 border-l-4 border-[#116B42] bg-[#FAF9F5] text-xs font-semibold text-[#116B42] flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Status booking pelanggan berhasil diperbarui.</span>
              </div>
            )}
            {sp.status === "error" && sp.msg && (
              <div
                role="alert"
                className="p-4 border-l-4 border-[#D92D20] bg-[#FAF9F5] text-xs font-semibold text-[#B42318] flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{sp.msg}</span>
              </div>
            )}

            {/* SECTION A: ZONE PC & TARIF MANAGER */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left 5 Cols: Add / Edit Zone Form */}
              <div className="lg:col-span-5 bg-[#FAF9F5] border-t-2 border-[#111216] p-6 flex flex-col gap-5">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#111216]/12">
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#B80D3B]">
                      {editingZone ? "Mode Ubah Zona" : "Tambah Zona Baru"}
                    </span>
                    <h2 className="font-heading text-2xl font-black uppercase text-[#111216]">
                      {editingZone ? editingZone.name : "Zona PC & Tarif"}
                    </h2>
                  </div>
                  {editingZone && (
                    <Link
                      href={`/me/venue?venue=${activeVenue.id}`}
                      className="text-xs font-bold text-[#B80D3B] hover:underline"
                    >
                      Batal Edit
                    </Link>
                  )}
                </div>

                <form action={submitZoneFormAction} className="flex flex-col gap-4">
                  <input type="hidden" name="venueProfileId" value={activeVenue.id} />
                  {editingZone && <input type="hidden" name="zoneId" value={editingZone.id} />}

                  <div>
                    <label
                      htmlFor="zone-name"
                      className="block text-xs font-mono font-bold uppercase text-[#111216] mb-1.5"
                    >
                      Nama Zona <span className="text-[#B80D3B]">*</span>
                    </label>
                    <input
                      id="zone-name"
                      name="name"
                      type="text"
                      required
                      maxLength={100}
                      defaultValue={editingZone?.name || ""}
                      placeholder="Contoh: VIP Arena RTX 4060"
                      className="w-full min-h-[44px] px-3.5 rounded-lg bg-white border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="zone-type"
                        className="block text-xs font-mono font-bold uppercase text-[#111216] mb-1.5"
                      >
                        Kategori Zona
                      </label>
                      <select
                        id="zone-type"
                        name="zoneType"
                        defaultValue={editingZone?.zoneType || "regular_pc"}
                        className="w-full min-h-[44px] px-3 rounded-lg bg-white border border-[#111216]/20 focus:border-[#D91147] text-xs font-semibold text-[#111216] outline-none cursor-pointer"
                      >
                        <option value="regular_pc">Area Reguler PC</option>
                        <option value="vip_pc">VIP / Arena PC</option>
                        <option value="bootcamp_room">Ruang Bootcamp Tim</option>
                        <option value="console_booth">Console / PS5 Booth</option>
                        <option value="tournament_stage">Panggung Turnamen</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="zone-units"
                        className="block text-xs font-mono font-bold uppercase text-[#111216] mb-1.5"
                      >
                        Jumlah Unit / PC
                      </label>
                      <input
                        id="zone-units"
                        name="unitCount"
                        type="number"
                        min={1}
                        max={200}
                        required
                        defaultValue={editingZone?.unitCount ?? 10}
                        className="w-full min-h-[44px] px-3.5 rounded-lg bg-white border border-[#111216]/20 focus:border-[#D91147] text-sm font-mono text-[#111216] outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-3 sm:col-span-1">
                      <label
                        htmlFor="zone-price"
                        className="block text-xs font-mono font-bold uppercase text-[#111216] mb-1.5"
                      >
                        Tarif / Jam (Rp)
                      </label>
                      <input
                        id="zone-price"
                        name="pricePerHourIdr"
                        type="number"
                        min={0}
                        max={5000000}
                        step={500}
                        required
                        defaultValue={editingZone?.pricePerHourIdr ?? 8000}
                        className="w-full min-h-[44px] px-3 rounded-lg bg-white border border-[#111216]/20 focus:border-[#D91147] text-sm font-mono text-[#111216] outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="zone-open"
                        className="block text-xs font-mono font-bold uppercase text-[#111216] mb-1.5"
                      >
                        Jam Buka
                      </label>
                      <input
                        id="zone-open"
                        name="openHour"
                        type="number"
                        min={0}
                        max={23}
                        required
                        defaultValue={editingZone?.openHour ?? 9}
                        className="w-full min-h-[44px] px-3 rounded-lg bg-white border border-[#111216]/20 focus:border-[#D91147] text-sm font-mono text-[#111216] outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="zone-close"
                        className="block text-xs font-mono font-bold uppercase text-[#111216] mb-1.5"
                      >
                        Jam Tutup
                      </label>
                      <input
                        id="zone-close"
                        name="closeHour"
                        type="number"
                        min={1}
                        max={24}
                        required
                        defaultValue={editingZone?.closeHour ?? 23}
                        className="w-full min-h-[44px] px-3 rounded-lg bg-white border border-[#111216]/20 focus:border-[#D91147] text-sm font-mono text-[#111216] outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="zone-specs"
                      className="block text-xs font-mono font-bold uppercase text-[#111216] mb-1.5"
                    >
                      Spesifikasi Hardware &amp; Fasilitas
                    </label>
                    <textarea
                      id="zone-specs"
                      name="specsSummary"
                      rows={2}
                      maxLength={400}
                      defaultValue={editingZone?.specsSummary || ""}
                      placeholder="Contoh: Core i5-13400F, RTX 4060, RAM 16GB, Monitor 240Hz, Kursi Gaming"
                      className="w-full p-3 rounded-lg bg-white border border-[#111216]/20 focus:border-[#D91147] text-xs text-[#111216] outline-none resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="min-h-[46px] px-5 py-2.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>{editingZone ? "Simpan Perubahan Zona" : "Tambah Zona PC"}</span>
                  </button>
                </form>
              </div>

              {/* Right 7 Cols: Existing Zones List */}
              <div className="lg:col-span-7 flex flex-col">
                <div className="pb-3 border-b-2 border-[#111216] flex items-center justify-between gap-2 mb-2">
                  <h2 className="font-heading text-2xl font-black uppercase text-[#111216]">
                    Daftar Zona Terpasang ({dashboard.zones.length})
                  </h2>
                  <span className="font-mono text-xs text-[#4E5260]">
                    Total{" "}
                    {dashboard.zones.reduce(
                      (acc, z) => acc + (z.isActive ? z.unitCount : 0),
                      0
                    )}{" "}
                    Unit Aktif
                  </span>
                </div>

                {dashboard.zones.length === 0 ? (
                  <div className="py-10 border-b border-[#111216]/14 text-sm text-[#4E5260]">
                    Belum ada zona PC. Tambahkan minimal satu zona (mis. Area Reguler PC atau VIP
                    Arena) di formulir sebelah kiri agar gamer dapat melakukan booking.
                  </div>
                ) : (
                  <div className="divide-y divide-[#111216]/14 border-b border-[#111216]/14">
                    {dashboard.zones.map((zone) => (
                      <div
                        key={zone.id}
                        className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[10px] font-bold uppercase text-[#B80D3B]">
                              {ZONE_TYPE_LABELS[zone.zoneType] || zone.zoneType}
                            </span>
                            <span
                              className={`font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-sm ${
                                zone.isActive
                                  ? "bg-[#116B42]/15 text-[#116B42]"
                                  : "bg-[#4E5260]/15 text-[#4E5260]"
                              }`}
                            >
                              {zone.isActive ? "AKTIF" : "NONAKTIF"}
                            </span>
                          </div>
                          <h3 className="font-heading text-xl font-black uppercase text-[#111216] mt-0.5">
                            {zone.name}
                          </h3>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#4E5260] mt-1">
                            <strong className="text-[#111216]">{formatIdr(zone.pricePerHourIdr)}/jam</strong>
                            <span>/</span>
                            <span>{zone.unitCount} Unit</span>
                            <span>/</span>
                            <span>{formatHourRange(zone.openHour, zone.closeHour)}</span>
                          </div>
                          {zone.specsSummary && (
                            <p className="text-xs text-[#4E5260] mt-1 flex items-start gap-1.5">
                              <Cpu className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                              <span>{zone.specsSummary}</span>
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Link
                            href={`/me/venue?venue=${activeVenue.id}&editZone=${zone.id}`}
                            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#111216]/22 hover:bg-[#111216] hover:text-white text-xs font-bold text-[#111216] inline-flex items-center gap-1.5 transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </Link>

                          <form action={toggleZoneActiveAction}>
                            <input type="hidden" name="venueProfileId" value={activeVenue.id} />
                            <input type="hidden" name="zoneId" value={zone.id} />
                            <input
                              type="hidden"
                              name="nextActive"
                              value={zone.isActive ? "false" : "true"}
                            />
                            <button
                              type="submit"
                              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#111216]/22 hover:border-[#111216] text-xs font-bold text-[#4E5260] hover:text-[#111216] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Power className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{zone.isActive ? "Jeda" : "Aktifkan"}</span>
                            </button>
                          </form>

                          <form action={removeZoneFormAction}>
                            <input type="hidden" name="venueProfileId" value={activeVenue.id} />
                            <input type="hidden" name="zoneId" value={zone.id} />
                            <button
                              type="submit"
                              aria-label={`Hapus zona ${zone.name}`}
                              className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-[#D92D20]/30 hover:bg-[#D92D20] hover:text-white text-[#B42318] inline-flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </form>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* SECTION B: INCOMING BOOKING QUEUE */}
            <div>
              <div className="pb-3 border-b-2 border-[#111216] flex flex-wrap items-end justify-between gap-3 mb-4">
                <div>
                  <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#B80D3B]">
                    Operasional Harian Kasir
                  </span>
                  <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216]">
                    Antrean Booking Masuk
                  </h2>
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-5 border-b border-[#111216]/16 mb-6 overflow-x-auto scrollbar-none">
                {filterTabs.map((tab) => {
                  const isActive = activeFilter === tab.id;
                  return (
                    <Link
                      key={tab.id}
                      href={`/me/venue?venue=${activeVenue.id}&filter=${tab.id}`}
                      className={`min-h-[42px] pb-2.5 text-xs font-mono font-bold uppercase whitespace-nowrap border-b-2 -mb-[1px] inline-flex items-center transition-colors ${
                        isActive
                          ? "border-[#D91147] text-[#111216]"
                          : "border-transparent text-[#4E5260] hover:text-[#111216]"
                      }`}
                    >
                      {tab.label}
                    </Link>
                  );
                })}
              </div>

              {filteredBookings.length === 0 ? (
                <div className="py-12 border-b border-[#111216]/14 text-sm text-[#4E5260] flex items-center gap-2.5">
                  <Calendar className="w-4 h-4 text-[#8A6208]" aria-hidden="true" />
                  <span>Belum ada pesanan pada kategori filter ini.</span>
                </div>
              ) : (
                <div className="divide-y divide-[#111216]/14 border-b border-[#111216]/14">
                  {filteredBookings.map((b) => (
                    <div
                      key={b.id}
                      className="py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="min-w-0 flex flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-sm font-black text-[#111216] bg-[#FAF9F5] border border-[#111216]/20 px-2.5 py-0.5 rounded-md">
                            {b.bookingCode}
                          </span>
                          <span
                            className={`font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${
                              STATUS_BADGE_STYLES[b.status]
                            }`}
                          >
                            {BOOKING_STATUS_LABELS[b.status]}
                          </span>
                          <span className="font-mono text-xs text-[#4E5260]">
                            {PAYMENT_METHOD_LABELS[b.paymentMethod]}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                          <span className="font-heading text-xl font-black uppercase text-[#111216]">
                            {b.customerName}
                          </span>
                          {b.teamName && (
                            <span className="font-mono text-xs font-bold text-[#B80D3B]">
                              Tim: {b.teamName}
                            </span>
                          )}
                          <span className="font-mono text-xs text-[#4E5260]">
                            WA: {b.customerContact}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#4E5260]">
                          <strong className="text-[#111216]">{b.zoneName}</strong>
                          <span>/</span>
                          <span>{b.bookingDate}</span>
                          <span>/</span>
                          <span>{formatHourRange(b.startHour, b.endHour)}</span>
                          <span>/</span>
                          <strong className="text-[#111216]">{b.unitsBooked} Unit PC</strong>
                          <span>/</span>
                          <strong className="text-[#8A6208]">{formatIdr(b.totalPriceIdr)}</strong>
                        </div>

                        {b.notes && (
                          <p className="text-xs text-[#4E5260] italic">Catatan: {b.notes}</p>
                        )}
                      </div>

                      {/* 1-Click Operator Status Actions */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {b.status === "pending" && (
                          <form action={bookingStatusFormAction}>
                            <input type="hidden" name="venueProfileId" value={activeVenue.id} />
                            <input type="hidden" name="bookingId" value={b.id} />
                            <input type="hidden" name="nextStatus" value="confirmed" />
                            <input type="hidden" name="filter" value={activeFilter} />
                            <button
                              type="submit"
                              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#116B42] hover:bg-[#0D5635] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Konfirmasi</span>
                            </button>
                          </form>
                        )}

                        {(b.status === "pending" || b.status === "confirmed") && (
                          <form action={bookingStatusFormAction}>
                            <input type="hidden" name="venueProfileId" value={activeVenue.id} />
                            <input type="hidden" name="bookingId" value={b.id} />
                            <input type="hidden" name="nextStatus" value="checked_in" />
                            <input type="hidden" name="filter" value={activeFilter} />
                            <button
                              type="submit"
                              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Check-In</span>
                            </button>
                          </form>
                        )}

                        {b.status === "checked_in" && (
                          <form action={bookingStatusFormAction}>
                            <input type="hidden" name="venueProfileId" value={activeVenue.id} />
                            <input type="hidden" name="bookingId" value={b.id} />
                            <input type="hidden" name="nextStatus" value="completed" />
                            <input type="hidden" name="filter" value={activeFilter} />
                            <button
                              type="submit"
                              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#111216] hover:bg-[#2A2D38] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Selesai</span>
                            </button>
                          </form>
                        )}

                        {(b.status === "pending" || b.status === "confirmed") && (
                          <>
                            <form action={bookingStatusFormAction}>
                              <input type="hidden" name="venueProfileId" value={activeVenue.id} />
                              <input type="hidden" name="bookingId" value={b.id} />
                              <input type="hidden" name="nextStatus" value="cancelled" />
                              <input type="hidden" name="filter" value={activeFilter} />
                              <button
                                type="submit"
                                className="min-h-[40px] px-3 py-2 rounded-lg border border-[#D92D20]/35 hover:bg-[#D92D20] hover:text-white text-[#B42318] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Batalkan</span>
                              </button>
                            </form>

                            {b.status === "confirmed" && (
                              <form action={bookingStatusFormAction}>
                                <input type="hidden" name="venueProfileId" value={activeVenue.id} />
                                <input type="hidden" name="bookingId" value={b.id} />
                                <input type="hidden" name="nextStatus" value="no_show" />
                                <input type="hidden" name="filter" value={activeFilter} />
                                <button
                                  type="submit"
                                  className="min-h-[40px] px-3 py-2 rounded-lg border border-[#111216]/20 hover:bg-[#111216] hover:text-white text-[#4E5260] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <UserX className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>No-Show</span>
                                </button>
                              </form>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
