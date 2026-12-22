import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import {
  CalendarCheck,
  Monitor,
  ArrowUpRight,
  XCircle,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Clock,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LifecycleProgressStrip } from "@/components/journey/LifecycleProgressStrip";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import {
  getCustomerBookings,
  ZONE_TYPE_LABELS,
  BOOKING_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  formatIdr,
  formatHourRange,
  type VenueBookingStatus,
} from "@/lib/services/venue-booking";
import { updateVenueBookingStatusAction } from "@/app/actions/venue-booking";

export const metadata: Metadata = {
  title: "Riwayat Booking Venue & PC Saya | ESPORT SUMBAR",
  description:
    "Pantau kode booking warnet, iCafe, dan arena bootcamp esport Anda di Sumatera Barat.",
};

async function cancelMyBookingFormAction(formData: FormData) {
  "use server";
  const bookingId = String(formData.get("bookingId") || "");
  const tab = String(formData.get("tab") || "active");

  const res = await updateVenueBookingStatusAction(bookingId, "cancelled");
  if (!res.success) {
    redirect(
      `/me/bookings?tab=${encodeURIComponent(tab)}&status=error&msg=${encodeURIComponent(
        res.error || "Gagal membatalkan booking."
      )}`
    );
  }
  redirect(`/me/bookings?tab=${encodeURIComponent(tab)}&status=cancelled`);
}

const STATUS_BADGE_STYLES: Record<VenueBookingStatus, string> = {
  pending: "bg-[#8A6208]/12 text-[#8A6208] border-[#8A6208]/35",
  confirmed: "bg-[#116B42]/12 text-[#116B42] border-[#116B42]/35",
  checked_in: "bg-[#D91147]/12 text-[#B80D3B] border-[#D91147]/35",
  completed: "bg-[#111216]/10 text-[#111216] border-[#111216]/25",
  cancelled: "bg-[#D92D20]/10 text-[#B42318] border-[#D92D20]/30",
  no_show: "bg-[#4E5260]/12 text-[#4E5260] border-[#4E5260]/30",
};

export default async function MyBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; status?: string; msg?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();

  if (!authData?.user) {
    redirect("/login?redirect=/me/bookings");
  }

  const [bookings, managed] = await Promise.all([
    getCustomerBookings(authData.user.id),
    getManagedProfilesForAccount(authData.user.id),
  ]);

  const hasVenueOwned = managed.some((m) => m.entityType === "venue");
  const isVerified = managed.some((m) => m.verificationStatus === "verified");

  const activeBookings = bookings.filter(
    (b) => b.status === "pending" || b.status === "confirmed" || b.status === "checked_in"
  );
  const pastBookings = bookings.filter(
    (b) => b.status === "completed" || b.status === "cancelled" || b.status === "no_show"
  );

  const tab = sp.tab === "history" || sp.tab === "all" ? sp.tab : "active";
  const visibleBookings =
    tab === "active" ? activeBookings : tab === "history" ? pastBookings : bookings;

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col">
      <Navbar />
      <LifecycleProgressStrip
        hasProfile={managed.length > 0}
        isVerified={isVerified}
        tone="dark"
      />

      <main className="flex-1 flex flex-col">
        {/* =============================================================== */}
        {/* BAND 1: ARENA OBSIDIAN BOOKING TRACKER HEADER                   */}
        {/* =============================================================== */}
        <section className="w-full bg-[#0B0C10] border-b border-white/12">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                  Reservasi Warnet &amp; Gaming Arena
                </span>
                <h1 className="font-heading text-3xl sm:text-5xl font-black uppercase text-[#F7F6F2] mt-1">
                  Riwayat Booking Saya
                </h1>
                <p className="text-sm text-[#A8ABB6] mt-1">
                  Tunjukkan kode booking Anda di kasir venue untuk check-in cepat tanpa antre.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {hasVenueOwned && (
                  <Link
                    href="/me/venue"
                    className="min-h-[42px] px-4 py-2 rounded-lg border border-[#D8A93A]/50 text-[#D8A93A] hover:bg-[#D8A93A]/15 text-xs font-bold inline-flex items-center gap-2 transition-colors"
                  >
                    <Monitor className="w-4 h-4" aria-hidden="true" />
                    <span>Kelola Venue Saya</span>
                  </Link>
                )}
                <Link
                  href="/venues"
                  className="min-h-[42px] px-4 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <span>Cari Warnet &amp; Venue</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <dl className="grid grid-cols-3 border-y border-white/12 divide-x divide-white/12 py-4">
              <div className="pr-4">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[#A8ABB6]">
                  Booking Aktif
                </dt>
                <dd className="font-heading text-3xl font-black text-[#D8A93A] tabular-nums mt-0.5">
                  {activeBookings.length}
                </dd>
              </div>
              <div className="px-4">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[#A8ABB6]">
                  Selesai / Riwayat
                </dt>
                <dd className="font-heading text-3xl font-black text-[#F7F6F2] tabular-nums mt-0.5">
                  {pastBookings.length}
                </dd>
              </div>
              <div className="pl-4">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[#A8ABB6]">
                  Total Reservasi
                </dt>
                <dd className="font-heading text-3xl font-black text-[#F7F6F2] tabular-nums mt-0.5">
                  {bookings.length}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* =============================================================== */}
        {/* BAND 2: WARM EDITORIAL STONE BOOKING LIST                       */}
        {/* =============================================================== */}
        <section className="w-full bg-[#F3F0E8] text-[#111216] flex-1 pb-24 lg:pb-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-6">
            {sp.status === "cancelled" && (
              <div
                role="status"
                className="p-4 border-l-4 border-[#116B42] bg-[#FAF9F5] text-xs font-semibold text-[#116B42] flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Booking berhasil dibatalkan dan kapasitas PC telah dilepaskan kembali.</span>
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

            {/* Tabs */}
            <div className="flex items-center gap-6 border-b border-[#111216]/16">
              {[
                { id: "active", label: `Booking Aktif (${activeBookings.length})` },
                { id: "history", label: `Riwayat (${pastBookings.length})` },
                { id: "all", label: `Semua (${bookings.length})` },
              ].map((t) => {
                const isActive = tab === t.id;
                return (
                  <Link
                    key={t.id}
                    href={`/me/bookings?tab=${t.id}`}
                    className={`min-h-[42px] pb-2.5 text-xs font-mono font-bold uppercase border-b-2 -mb-[1px] inline-flex items-center transition-colors ${
                      isActive
                        ? "border-[#D91147] text-[#111216]"
                        : "border-transparent text-[#4E5260] hover:text-[#111216]"
                    }`}
                  >
                    {t.label}
                  </Link>
                );
              })}
            </div>

            {visibleBookings.length === 0 ? (
              <div className="py-12 px-6 bg-[#FAF9F5] border-l-4 border-[#8A6208] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-[#8A6208] font-mono text-xs font-bold uppercase">
                    <CalendarCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Belum Ada Booking</span>
                  </div>
                  <p className="font-heading text-2xl font-black uppercase text-[#111216] mt-1">
                    {tab === "active"
                      ? "Tidak Ada Reservasi Aktif Saat Ini"
                      : "Belum Ada Riwayat Reservasi"}
                  </p>
                  <p className="text-sm text-[#4E5260] mt-1 max-w-xl">
                    Pilih warnet, iCafe, atau bootcamp room di Sumatera Barat untuk memesan PC
                    secara langsung dengan kepastian kursi.
                  </p>
                </div>
                <Link
                  href="/venues"
                  className="shrink-0 min-h-[46px] px-5 py-2.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-colors"
                >
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                  <span>Jelajahi Venue &amp; Warnet</span>
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[#111216]/14 border-b border-[#111216]/14">
                {visibleBookings.map((b) => {
                  const canCancel = b.status === "pending" || b.status === "confirmed";
                  return (
                    <div
                      key={b.id}
                      className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                    >
                      <div className="min-w-0 flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-base font-black text-[#FAF9F5] bg-[#111216] px-3 py-1 rounded-md tracking-wider">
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

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          {b.venueSlug ? (
                            <Link
                              href={`/venue/${b.venueSlug}`}
                              className="font-heading text-2xl font-black uppercase text-[#111216] hover:text-[#B80D3B] transition-colors inline-flex items-center gap-1"
                            >
                              <span>{b.venueName}</span>
                              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                            </Link>
                          ) : (
                            <span className="font-heading text-2xl font-black uppercase text-[#111216]">
                              {b.venueName}
                            </span>
                          )}
                          <span className="font-mono text-xs font-bold uppercase text-[#B80D3B]">
                            {b.zoneName} ({ZONE_TYPE_LABELS[b.zoneType] || b.zoneType})
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#4E5260]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#8A6208]" aria-hidden="true" />
                            <strong className="text-[#111216]">{b.bookingDate}</strong>
                          </span>
                          <span>/</span>
                          <strong className="text-[#111216]">
                            {formatHourRange(b.startHour, b.endHour)}
                          </strong>
                          <span>/</span>
                          <span>{b.unitsBooked} Unit PC</span>
                          {b.teamName && (
                            <>
                              <span>/</span>
                              <span>Tim: {b.teamName}</span>
                            </>
                          )}
                        </div>

                        {b.operatorNotes && (
                          <p className="text-xs text-[#111216] bg-[#FAF9F5] border-l-2 border-[#8A6208] pl-3 py-1">
                            Catatan Operator: {b.operatorNotes}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 shrink-0">
                        <div className="text-left lg:text-right">
                          <span className="font-mono text-[10px] uppercase text-[#4E5260] block">
                            Total Biaya
                          </span>
                          <span className="font-heading text-2xl font-black text-[#111216] tabular-nums">
                            {formatIdr(b.totalPriceIdr)}
                          </span>
                        </div>

                        {canCancel && (
                          <form action={cancelMyBookingFormAction}>
                            <input type="hidden" name="bookingId" value={b.id} />
                            <input type="hidden" name="tab" value={tab} />
                            <button
                              type="submit"
                              className="min-h-[40px] px-4 py-2 rounded-lg border border-[#D92D20]/40 hover:bg-[#D92D20] hover:text-white text-[#B42318] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Batalkan Booking</span>
                            </button>
                          </form>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
