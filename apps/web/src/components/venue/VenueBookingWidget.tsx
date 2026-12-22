"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Monitor,
  Clock,
  Users,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  ArrowRight,
  Cpu,
  CreditCard,
  Settings,
} from "lucide-react";
import type {
  VenueZoneItem,
  ZoneAvailabilitySnapshot,
  VenueZoneType,
  VenuePaymentMethod,
} from "@/lib/services/venue-booking";
import {
  getPublicVenueZonesAction,
  checkZoneAvailabilityAction,
  createVenueBookingAction,
} from "@/app/actions/venue-booking";
import { createClient } from "@/lib/supabase/client";

const ZONE_TYPE_LABELS: Record<VenueZoneType, string> = {
  regular_pc: "Area Reguler PC",
  vip_pc: "VIP / Arena PC",
  bootcamp_room: "Ruang Bootcamp Tim",
  console_booth: "Console / PS5 Booth",
  tournament_stage: "Panggung Turnamen",
};

const PAYMENT_OPTIONS: { value: VenuePaymentMethod; label: string; desc: string }[] = [
  {
    value: "pay_at_venue",
    label: "Bayar di Kasir Warnet",
    desc: "Tunjukkan kode booking saat tiba dan bayar langsung di operator.",
  },
  {
    value: "qris_venue",
    label: "QRIS Venue",
    desc: "Scan QRIS resmi venue sesuai arahan konfirmasi operator.",
  },
  {
    value: "transfer_manual",
    label: "Transfer Manual",
    desc: "Transfer ke rekening pengelola venue setelah konfirmasi.",
  },
];

function formatIdr(amount: number): string {
  return `Rp ${Math.max(0, Math.round(amount)).toLocaleString("id-ID")}`;
}

function getJakartaDateOffset(daysOffset: number): string {
  const now = new Date();
  const jakartaMs = now.getTime() + 7 * 60 * 60 * 1000 + daysOffset * 24 * 60 * 60 * 1000;
  return new Date(jakartaMs).toISOString().slice(0, 10);
}

interface VenueBookingWidgetProps {
  venueProfileId: string;
  venueName: string;
  venueSlug: string;
  isOwner?: boolean;
  initialZones?: VenueZoneItem[];
}

export function VenueBookingWidget({
  venueProfileId,
  venueName,
  venueSlug,
  isOwner = false,
  initialZones,
}: VenueBookingWidgetProps) {
  const [zones, setZones] = useState<VenueZoneItem[]>(initialZones || []);
  const [loadingZones, setLoadingZones] = useState<boolean>(initialZones === undefined);
  const [selectedZoneId, setSelectedZoneId] = useState<string>(initialZones?.[0]?.id || "");

  const minDate = useMemo(() => getJakartaDateOffset(0), []);
  const maxDate = useMemo(() => getJakartaDateOffset(14), []);
  const [bookingDate, setBookingDate] = useState<string>(minDate);

  const [availability, setAvailability] = useState<ZoneAvailabilitySnapshot | null>(null);
  const [loadingAvailability, setLoadingAvailability] = useState<boolean>(false);

  const [startHour, setStartHour] = useState<number>(14);
  const [durationHours, setDurationHours] = useState<number>(2);
  const [unitsBooked, setUnitsBooked] = useState<number>(1);
  const [customerName, setCustomerName] = useState<string>("");
  const [customerContact, setCustomerContact] = useState<string>("");
  const [teamName, setTeamName] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<VenuePaymentMethod>("pay_at_venue");
  const [notes, setNotes] = useState<string>("");

  const [isSignedIn, setIsSignedIn] = useState<boolean | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<{
    bookingCode: string;
    totalPriceIdr: number;
    zoneName: string;
    bookingDate: string;
    startHour: number;
    endHour: number;
    unitsBooked: number;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  // Check signed-in user status
  useEffect(() => {
    const supabase = createClient();
    supabase.auth
      .getUser()
      .then(({ data }) => {
        setIsSignedIn(Boolean(data?.user));
        if (data?.user?.user_metadata?.full_name) {
          setCustomerName((prev) => prev || String(data.user.user_metadata.full_name));
        }
      })
      .catch(() => setIsSignedIn(false));
  }, []);

  // Load zones lazily only if server did not pre-populate initialZones
  useEffect(() => {
    if (initialZones !== undefined) return;
    let mounted = true;
    setLoadingZones(true);
    getPublicVenueZonesAction(venueProfileId)
      .then((res) => {
        if (!mounted) return;
        setZones(res);
        if (res.length > 0) {
          setSelectedZoneId(res[0].id);
        }
      })
      .finally(() => {
        if (mounted) setLoadingZones(false);
      });
    return () => {
      mounted = false;
    };
  }, [venueProfileId, initialZones]);

  const selectedZone = useMemo(
    () => zones.find((z) => z.id === selectedZoneId) || zones[0] || null,
    [zones, selectedZoneId]
  );

  // Sync valid startHour & duration when zone changes
  useEffect(() => {
    if (!selectedZone) return;
    setStartHour((prev) =>
      prev < selectedZone.openHour || prev >= selectedZone.closeHour
        ? selectedZone.openHour
        : prev
    );
    setDurationHours((prev) =>
      Math.min(
        Math.max(prev, selectedZone.minDurationHours),
        Math.min(selectedZone.maxDurationHours, selectedZone.closeHour - selectedZone.openHour)
      )
    );
    setUnitsBooked((prev) => Math.min(prev, selectedZone.unitCount));
  }, [selectedZone]);

  // Fetch live hourly remaining units whenever zone or bookingDate changes
  useEffect(() => {
    if (!selectedZone) {
      setAvailability(null);
      return;
    }
    let mounted = true;
    setLoadingAvailability(true);
    checkZoneAvailabilityAction(selectedZone.id, bookingDate)
      .then((res) => {
        if (!mounted) return;
        if (res.success && res.data) {
          setAvailability(res.data);
        } else {
          setAvailability(null);
        }
      })
      .finally(() => {
        if (mounted) setLoadingAvailability(false);
      });

    return () => {
      mounted = false;
    };
  }, [selectedZone, bookingDate]);

  // Compute max duration from selected startHour
  const maxAllowedDuration = useMemo(() => {
    if (!selectedZone) return 1;
    const hoursUntilClose = Math.max(1, selectedZone.closeHour - startHour);
    return Math.min(selectedZone.maxDurationHours, 8, hoursUntilClose);
  }, [selectedZone, startHour]);

  useEffect(() => {
    if (!selectedZone) return;
    if (durationHours > maxAllowedDuration) {
      setDurationHours(Math.max(selectedZone.minDurationHours, maxAllowedDuration));
    }
  }, [durationHours, maxAllowedDuration, selectedZone]);

  // Minimum remaining seats across [startHour, startHour + durationHours)
  const intervalRemainingUnits = useMemo(() => {
    if (!selectedZone) return 0;
    if (!availability) return selectedZone.unitCount;
    let minLeft = selectedZone.unitCount;
    const endHr = startHour + durationHours;
    for (let hr = startHour; hr < endHr; hr++) {
      const rem = availability.hourlyRemaining[hr] ?? 0;
      if (rem < minLeft) minLeft = rem;
    }
    return Math.max(0, minLeft);
  }, [selectedZone, availability, startHour, durationHours]);

  const totalCostIdr = useMemo(() => {
    if (!selectedZone) return 0;
    return selectedZone.pricePerHourIdr * durationHours * unitsBooked;
  }, [selectedZone, durationHours, unitsBooked]);

  const operatingHoursList = useMemo(() => {
    if (!selectedZone) return [];
    const list: number[] = [];
    for (let hr = selectedZone.openHour; hr < selectedZone.closeHour; hr++) {
      list.push(hr);
    }
    return list;
  }, [selectedZone]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!selectedZone) return;

    if (intervalRemainingUnits < unitsBooked) {
      setErrorMsg(
        `Kapasitas tidak mencukupi pada jam terpilih. Sisa kursi tersedia: ${intervalRemainingUnits} unit.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createVenueBookingAction({
        zoneId: selectedZone.id,
        bookingDate,
        startHour,
        durationHours,
        unitsBooked,
        customerName,
        customerContact,
        teamName: teamName.trim() || undefined,
        paymentMethod,
        notes: notes.trim() || undefined,
      });

      if (!res.success || !res.bookingCode) {
        setErrorMsg(res.error || "Gagal memproses booking venue.");
        return;
      }

      setConfirmedBooking({
        bookingCode: res.bookingCode,
        totalPriceIdr: res.totalPriceIdr ?? totalCostIdr,
        zoneName: selectedZone.name,
        bookingDate,
        startHour,
        endHour: startHour + durationHours,
        unitsBooked,
      });

      // Refresh hourly availability after booking succeeds
      checkZoneAvailabilityAction(selectedZone.id, bookingDate).then((snap) => {
        if (snap.success && snap.data) setAvailability(snap.data);
      });
    } catch {
      setErrorMsg("Terjadi gangguan jaringan saat mengirim pemesanan.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyCode = () => {
    if (!confirmedBooking?.bookingCode) return;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(confirmedBooking.bookingCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  return (
    <div id="booking-pc" className="pb-10 border-b border-[#111216]/14">
      <div className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b-2 border-[#111216] mb-6">
        <div>
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#B80D3B] block">
            Reservasi PC, VIP &amp; Ruang Bootcamp
          </span>
          <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216] mt-0.5">
            Booking Zona PC &amp; Arena
          </h2>
        </div>

        {isOwner && (
          <Link
            href={`/me/venue?venue=${venueProfileId}`}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-[#111216] hover:bg-[#D91147] text-[#FAF9F5] text-xs font-bold inline-flex items-center gap-2 transition-colors"
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Atur Zona PC &amp; Tarif di /me/venue</span>
          </Link>
        )}
      </div>

      {/* Loading State */}
      {loadingZones ? (
        <div className="py-10 flex items-center gap-3 text-sm text-[#4E5260]">
          <Loader2 className="w-4 h-4 animate-spin text-[#B80D3B]" aria-hidden="true" />
          <span>Memuat daftar zona PC dan tarif venue...</span>
        </div>
      ) : zones.length === 0 ? (
        /* Empty State */
        <div className="py-8 px-6 bg-[#FAF9F5] border-l-4 border-[#8A6208] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-heading text-xl font-black uppercase text-[#111216]">
              Zona PC &amp; Tarif Belum Diatur
            </p>
            <p className="text-sm text-[#4E5260] mt-1 max-w-xl leading-relaxed">
              Pengelola {venueName} belum menambahkan daftar zona PC (Reguler, VIP, atau Bootcamp)
              untuk reservasi daring.
            </p>
          </div>
          {isOwner && (
            <Link
              href={`/me/venue?venue=${venueProfileId}`}
              className="shrink-0 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
            >
              <Monitor className="w-4 h-4" aria-hidden="true" />
              <span>Atur Zona PC &amp; Tarif di /me/venue</span>
            </Link>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {/* 1. ZONA PC & TARIF SELECTOR (Anti-Box Editorial Hairline List) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {zones.map((zone) => {
              const isSelected = selectedZone?.id === zone.id;
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => {
                    setSelectedZoneId(zone.id);
                    setConfirmedBooking(null);
                    setErrorMsg(null);
                  }}
                  aria-pressed={isSelected}
                  className={`p-5 rounded-lg border text-left transition-all flex flex-col justify-between gap-4 cursor-pointer ${
                    isSelected
                      ? "bg-[#111216] border-[#D91147] border-2 text-[#FAF9F5]"
                      : "bg-[#FAF9F5] border-[#111216]/18 text-[#111216] hover:border-[#111216]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`font-mono text-[10px] font-bold uppercase tracking-wider ${
                          isSelected ? "text-[#D8A93A]" : "text-[#B80D3B]"
                        }`}
                      >
                        {ZONE_TYPE_LABELS[zone.zoneType] || zone.zoneType}
                      </span>
                      <span
                        className={`font-mono text-xs font-bold tabular-nums ${
                          isSelected ? "text-[#FAF9F5]" : "text-[#4E5260]"
                        }`}
                      >
                        {zone.unitCount} Unit
                      </span>
                    </div>

                    <h3 className="font-heading text-xl font-black uppercase tracking-tight">
                      {zone.name}
                    </h3>

                    {zone.specsSummary && (
                      <p
                        className={`text-xs mt-1.5 leading-relaxed flex items-start gap-1.5 ${
                          isSelected ? "text-[#A8ABB6]" : "text-[#4E5260]"
                        }`}
                      >
                        <Cpu className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{zone.specsSummary}</span>
                      </p>
                    )}
                  </div>

                  <div
                    className={`pt-3 border-t flex items-end justify-between gap-2 ${
                      isSelected ? "border-white/14" : "border-[#111216]/12"
                    }`}
                  >
                    <div>
                      <span
                        className={`block font-mono text-[10px] uppercase ${
                          isSelected ? "text-[#A8ABB6]" : "text-[#4E5260]"
                        }`}
                      >
                        Tarif per Unit / Jam
                      </span>
                      <span
                        className={`font-heading text-2xl font-black tabular-nums ${
                          isSelected ? "text-[#D8A93A]" : "text-[#111216]"
                        }`}
                      >
                        {formatIdr(zone.pricePerHourIdr)}
                      </span>
                    </div>
                    <span
                      className={`font-mono text-[11px] ${
                        isSelected ? "text-[#A8ABB6]" : "text-[#4E5260]"
                      }`}
                    >
                      {String(zone.openHour).padStart(2, "0")}:00 -{" "}
                      {String(zone.closeHour).padStart(2, "0")}:00
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 2. INSTANT BOOKING CONFIRMATION RECEIPT */}
          {confirmedBooking ? (
            <div className="bg-[#0B0C10] text-[#F7F6F2] rounded-xl p-6 sm:p-8 flex flex-col gap-5 border-t-4 border-[#D8A93A]">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#2BB673] inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Booking Tercatat dan Slot Terkunci</span>
                  </span>
                  <h3 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#F7F6F2] mt-1">
                    Kode Booking: {confirmedBooking.bookingCode}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#A8ABB6] mt-1">
                    Tunjukkan kode booking ini ke operator kasir {venueName} saat check-in.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-white/24 hover:bg-white hover:text-[#0B0C10] text-xs font-mono font-bold text-[#F7F6F2] inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-4 h-4 text-[#2BB673]" aria-hidden="true" />
                      <span>Kode Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      <span>Salin Kode</span>
                    </>
                  )}
                </button>
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-white/14">
                <div>
                  <dt className="font-mono text-[10px] uppercase text-[#A8ABB6]">Zona PC</dt>
                  <dd className="text-sm font-bold text-[#F7F6F2] mt-0.5">
                    {confirmedBooking.zoneName}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase text-[#A8ABB6]">Tanggal &amp; Jam</dt>
                  <dd className="text-sm font-mono font-bold text-[#F7F6F2] mt-0.5">
                    {confirmedBooking.bookingDate} ({String(confirmedBooking.startHour).padStart(2, "0")}:00 -{" "}
                    {String(confirmedBooking.endHour).padStart(2, "0")}:00)
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase text-[#A8ABB6]">Jumlah Unit</dt>
                  <dd className="text-sm font-mono font-bold text-[#F7F6F2] mt-0.5">
                    {confirmedBooking.unitsBooked} Unit PC
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase text-[#A8ABB6]">Total Estimasi</dt>
                  <dd className="text-base font-heading font-black text-[#D8A93A] mt-0.5 tabular-nums">
                    {formatIdr(confirmedBooking.totalPriceIdr)}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/me/bookings"
                  className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <span>Lihat Riwayat Booking Saya</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => setConfirmedBooking(null)}
                  className="min-h-[44px] px-4 py-2.5 rounded-lg border border-white/22 hover:bg-white/10 text-xs font-bold text-[#F7F6F2] cursor-pointer"
                >
                  Buat Booking Lainnya
                </button>
              </div>
            </div>
          ) : (
            /* 3. INTERACTIVE BOOKING FORM */
            selectedZone && (
              <form
                onSubmit={handleSubmit}
                className="bg-[#FAF9F5] border-t-2 border-[#111216] p-5 sm:p-7 flex flex-col gap-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#111216]/12">
                  <div>
                    <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#B80D3B]">
                      Formulir Reservasi Cepat
                    </span>
                    <h3 className="font-heading text-2xl font-black uppercase text-[#111216]">
                      {selectedZone.name} ({formatIdr(selectedZone.pricePerHourIdr)}/jam)
                    </h3>
                  </div>

                  {isSignedIn === false && (
                    <Link
                      href={`/login?redirect=${encodeURIComponent(`/venue/${venueSlug}`)}`}
                      className="min-h-[40px] px-4 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2"
                    >
                      <span>Masuk untuk Booking</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="p-3.5 border-l-4 border-[#D92D20] bg-[#F3F0E8] text-xs font-semibold text-[#B42318] flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Date, Duration, Units Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="booking-date"
                      className="text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2 flex items-center gap-1.5"
                    >
                      <Calendar className="w-3.5 h-3.5 text-[#B80D3B]" aria-hidden="true" />
                      <span>Tanggal Bermain</span>
                    </label>
                    <input
                      id="booking-date"
                      type="date"
                      min={minDate}
                      max={maxDate}
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                      required
                      className="w-full min-h-[46px] px-3.5 rounded-lg bg-white border border-[#111216]/20 focus:border-[#D91147] text-sm font-mono text-[#111216] outline-none cursor-pointer"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="booking-duration"
                      className="text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2 flex items-center gap-1.5"
                    >
                      <Clock className="w-3.5 h-3.5 text-[#B80D3B]" aria-hidden="true" />
                      <span>Durasi (Jam)</span>
                    </label>
                    <select
                      id="booking-duration"
                      value={durationHours}
                      onChange={(e) => setDurationHours(Number(e.target.value))}
                      className="w-full min-h-[46px] px-3.5 rounded-lg bg-white border border-[#111216]/20 focus:border-[#D91147] text-sm font-mono text-[#111216] outline-none cursor-pointer"
                    >
                      {Array.from(
                        {
                          length: Math.max(
                            1,
                            maxAllowedDuration - selectedZone.minDurationHours + 1
                          ),
                        },
                        (_, i) => selectedZone.minDurationHours + i
                      ).map((hr) => (
                        <option key={hr} value={hr}>
                          {hr} Jam ({String(startHour).padStart(2, "0")}:00 -{" "}
                          {String(startHour + hr).padStart(2, "0")}:00 WIB)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="booking-units"
                      className="text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2 flex items-center gap-1.5"
                    >
                      <Users className="w-3.5 h-3.5 text-[#B80D3B]" aria-hidden="true" />
                      <span>Jumlah Unit PC / Kursi</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="booking-units"
                        type="number"
                        min={1}
                        max={Math.max(1, Math.min(50, selectedZone.unitCount))}
                        value={unitsBooked}
                        onChange={(e) =>
                          setUnitsBooked(
                            Math.max(
                              1,
                              Math.min(selectedZone.unitCount, parseInt(e.target.value || "1", 10))
                            )
                          )
                        }
                        required
                        className="w-full min-h-[46px] px-3.5 rounded-lg bg-white border border-[#111216]/20 focus:border-[#D91147] text-sm font-mono font-bold text-[#111216] outline-none"
                      />
                      {selectedZone.unitCount >= 5 && (
                        <button
                          type="button"
                          onClick={() => setUnitsBooked(5)}
                          className="shrink-0 min-h-[46px] px-3 rounded-lg border border-[#111216]/24 hover:bg-[#111216] hover:text-white text-xs font-mono font-bold text-[#111216] transition-colors cursor-pointer"
                          title="Pilih 5 PC sekaligus untuk latihan scrim tim"
                        >
                          5 PC
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Live Hourly Availability Grid */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#111216]">
                      Pilih Jam Mulai (Ketersediaan Kursi Live)
                    </span>
                    {loadingAvailability ? (
                      <span className="text-xs font-mono text-[#4E5260] inline-flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        <span>Memeriksa slot...</span>
                      </span>
                    ) : (
                      <span className="text-xs font-mono font-bold text-[#116B42]">
                        Sisa pada durasi terpilih: {intervalRemainingUnits} /{" "}
                        {selectedZone.unitCount} unit
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-2">
                    {operatingHoursList.map((hr) => {
                      const remaining = availability
                        ? availability.hourlyRemaining[hr] ?? 0
                        : selectedZone.unitCount;
                      const isFull = remaining <= 0;
                      const isSelected = startHour === hr;

                      return (
                        <button
                          key={hr}
                          type="button"
                          disabled={isFull}
                          onClick={() => setStartHour(hr)}
                          className={`min-h-[48px] px-2 py-1.5 rounded-lg border text-center transition-colors flex flex-col items-center justify-center ${
                            isFull
                              ? "bg-[#EAE6DC] border-[#111216]/10 text-[#666A78] opacity-55 cursor-not-allowed"
                              : isSelected
                              ? "bg-[#D91147] border-[#D91147] text-white cursor-pointer"
                              : "bg-white border-[#111216]/18 text-[#111216] hover:border-[#111216] cursor-pointer"
                          }`}
                        >
                          <span className="font-mono text-xs font-bold leading-none">
                            {String(hr).padStart(2, "0")}:00
                          </span>
                          <span
                            className={`font-mono text-[10px] mt-1 ${
                              isSelected ? "text-white/90" : "text-[#4E5260]"
                            }`}
                          >
                            {isFull ? "Penuh" : `${remaining} PC`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Customer Info & Payment Method */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#111216]/12">
                  <div>
                    <label
                      htmlFor="booking-name"
                      className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-1.5"
                    >
                      Nama Pemesan <span className="text-[#B80D3B]">*</span>
                    </label>
                    <input
                      id="booking-name"
                      type="text"
                      required
                      maxLength={120}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Nama lengkap atau IGN"
                      className="w-full min-h-[44px] px-3.5 rounded-lg bg-white border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="booking-contact"
                      className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-1.5"
                    >
                      WhatsApp Aktif <span className="text-[#B80D3B]">*</span>
                    </label>
                    <input
                      id="booking-contact"
                      type="tel"
                      required
                      maxLength={40}
                      value={customerContact}
                      onChange={(e) => setCustomerContact(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="w-full min-h-[44px] px-3.5 rounded-lg bg-white border border-[#111216]/20 focus:border-[#D91147] text-sm font-mono text-[#111216] outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="booking-team"
                      className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-1.5"
                    >
                      Nama Tim (Opsional)
                    </label>
                    <input
                      id="booking-team"
                      type="text"
                      maxLength={120}
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="Contoh: Singkarak Legion"
                      className="w-full min-h-[44px] px-3.5 rounded-lg bg-white border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none"
                    />
                  </div>
                </div>

                {/* Payment Method Selector */}
                <div>
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-2 flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-[#8A6208]" aria-hidden="true" />
                    <span>Metode Pembayaran</span>
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {PAYMENT_OPTIONS.map((opt) => {
                      const active = paymentMethod === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setPaymentMethod(opt.value)}
                          className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                            active
                              ? "bg-[#111216] border-[#D91147] text-[#FAF9F5]"
                              : "bg-white border-[#111216]/18 text-[#111216] hover:border-[#111216]"
                          }`}
                        >
                          <div className="text-xs font-bold">{opt.label}</div>
                          <div
                            className={`text-[11px] mt-1 leading-relaxed ${
                              active ? "text-[#A8ABB6]" : "text-[#4E5260]"
                            }`}
                          >
                            {opt.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="booking-notes"
                    className="block text-xs font-mono font-bold uppercase tracking-wider text-[#111216] mb-1.5"
                  >
                    Catatan Tambahan untuk Operator (Opsional)
                  </label>
                  <input
                    id="booking-notes"
                    type="text"
                    maxLength={300}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Mis. minta 5 PC bersebelahan atau install Valorant siap main"
                    className="w-full min-h-[44px] px-3.5 rounded-lg bg-white border border-[#111216]/20 focus:border-[#D91147] text-sm text-[#111216] outline-none"
                  />
                </div>

                {/* Live Total Cost Bar & Submit */}
                <div className="pt-5 border-t border-[#111216]/16 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#4E5260] block">
                      Total Biaya ({unitsBooked} Unit x {durationHours} Jam x{" "}
                      {formatIdr(selectedZone.pricePerHourIdr)})
                    </span>
                    <span className="font-heading text-3xl sm:text-4xl font-black text-[#111216] tabular-nums">
                      {formatIdr(totalCostIdr)}
                    </span>
                  </div>

                  {isSignedIn === false ? (
                    <Link
                      href={`/login?redirect=${encodeURIComponent(`/venue/${venueSlug}`)}`}
                      className="min-h-[48px] px-7 py-3 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <span>Masuk Akun untuk Pesan</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  ) : (
                    <button
                      type="submit"
                      disabled={isSubmitting || intervalRemainingUnits < unitsBooked}
                      className="min-h-[48px] px-7 py-3 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          <span>Mengunci Slot PC...</span>
                        </>
                      ) : (
                        <>
                          <Monitor className="w-4 h-4" aria-hidden="true" />
                          <span>Konfirmasi Booking PC</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </form>
            )
          )}
        </div>
      )}
    </div>
  );
}
