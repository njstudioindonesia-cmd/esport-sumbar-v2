"use client";

import React, { useState, useEffect } from "react";
import {
  Share2,
  QrCode,
  Flag,
  Check,
  AlertTriangle,
  X,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Clock,
  PauseCircle,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import { submitProfileReportAction } from "@/app/actions/reports";
import { ShareCardModal } from "@/components/card/ShareCardModal";
import { mapProfileToCardVariantItem } from "@/lib/cards/mapping";

const CANONICAL_SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://esport-sumbar-v2.vercel.app"
).replace(/\/$/, "");

interface SharedProfileActionsProps {
  profile: UnifiedProfileDetail;
  isOwner?: boolean;
}

export function SharedProfileActions({ profile, isOwner = false }: SharedProfileActionsProps) {
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportCategory, setReportCategory] = useState("data_palsu");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportFeedback, setReportFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!qrModalOpen && !reportModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setQrModalOpen(false);
        setReportModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [qrModalOpen, reportModalOpen]);

  const profileUrl =
    typeof window !== "undefined"
      ? window.location.href
      : `${CANONICAL_SITE_URL}/${profile.entityType}/${profile.slug}`;
  const cardItem = mapProfileToCardVariantItem(profile);

  const handleShare = () => {
    setShareModalOpen(true);
  };

  const handleCopyLink = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(profileUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportSubmitting(true);
    setReportFeedback(null);

    const res = await submitProfileReportAction({
      targetProfileId: profile.id,
      category: reportCategory,
      details: reportDetails,
    });

    setReportSubmitting(false);
    if (res.success) {
      setReportFeedback({
        type: "success",
        text: res.message || "Laporan berhasil dikirim ke tim moderasi.",
      });
      setReportDetails("");
      setTimeout(() => {
        setReportModalOpen(false);
        setReportFeedback(null);
      }, 1600);
    } else {
      setReportFeedback({
        type: "error",
        text: res.error || "Gagal mengirim laporan.",
      });
    }
  };

  return (
    <div className="flex items-center gap-2 shrink-0">
      <button
        type="button"
        onClick={handleShare}
        className="min-h-[44px] sm:min-h-[42px] px-3 sm:px-3.5 py-2 rounded-lg bg-[#13151C] border border-white/14 hover:border-white/30 text-xs font-semibold text-[#F7F6F2] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        title="Bagikan Kartu"
      >
        <Share2 className="w-3.5 h-3.5 text-[#D8A93A] shrink-0" aria-hidden="true" />
        <span>Bagikan</span>
      </button>

      <button
        type="button"
        onClick={() => setQrModalOpen(true)}
        className="min-h-[44px] sm:min-h-[42px] px-3 sm:px-3.5 py-2 rounded-lg bg-[#13151C] border border-white/14 hover:border-white/30 text-xs font-semibold text-[#F7F6F2] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        title="Tampilkan Kode QR Verifikasi"
        aria-label="QR Verifikasi"
      >
        <QrCode className="w-3.5 h-3.5 text-[#D8A93A] shrink-0" aria-hidden="true" />
        <span className="sm:hidden">QR</span>
        <span className="hidden sm:inline">QR Verifikasi</span>
      </button>

      {!isOwner && (
        <button
          type="button"
          onClick={() => {
            setReportFeedback(null);
            setReportModalOpen(true);
          }}
          className="min-h-[44px] sm:min-h-[42px] px-3 sm:px-3.5 py-2 rounded-lg bg-[#13151C] border border-white/14 hover:border-[#FF6B63]/50 text-xs font-semibold text-[#A8ABB6] hover:text-[#FF6B63] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          title="Laporkan Profil"
        >
          <Flag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Lapor</span>
        </button>
      )}

      {/* Share & Export Collector Card Modal (Owners & Visitors) */}
      {shareModalOpen && (
        <ShareCardModal
          isOpen={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          cardData={{
            type: cardItem.type,
            rarity: cardItem.rarity,
            verification: cardItem.verification,
            data: cardItem.data,
          }}
        />
      )}

      {/* QR Code Modal */}
      {qrModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0B0C10]/85 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Kode QR Verifikasi"
        >
          <div className="relative w-full max-w-sm bg-[#13151C] border-t sm:border border-white/14 rounded-t-2xl sm:rounded-xl p-5 sm:p-6 flex flex-col items-center text-center shadow-panel">
            <div className="w-10 h-1 rounded-full bg-white/15 mb-3 sm:hidden" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setQrModalOpen(false)}
              aria-label="Tutup modal QR"
              className="absolute top-3.5 right-3.5 w-10 h-10 rounded-lg flex items-center justify-center text-[#A8ABB6] hover:text-[#F7F6F2] hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>

            <span className="text-[11px] font-mono text-[#D8A93A] uppercase tracking-wider mb-1">
              ESPORT ID
            </span>
            <h3 className="font-heading text-2xl font-black uppercase text-[#F7F6F2] mb-0.5">
              {profile.displayName}
            </h3>
            <span className="text-xs font-mono text-[#A8ABB6] mb-3.5">{profile.esportId}</span>

            <div className="p-3.5 rounded-xl bg-white shadow-xl mb-3.5">
              <QRCodeSVG value={profileUrl} size={176} level="H" includeMargin={false} />
            </div>

            <p className="text-xs text-[#A8ABB6] mb-3.5">
              Pindai untuk verifikasi profil resmi.
            </p>

            <button
              type="button"
              onClick={handleCopyLink}
              className="btn-v5-outline-dark w-full !min-h-[44px] text-xs"
            >
              {copiedLink ? (
                <Check className="w-4 h-4 text-[#2BB673]" aria-hidden="true" />
              ) : (
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{copiedLink ? "Tautan Disalin" : "Salin Tautan Profil"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Real Database Report Modal */}
      {reportModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0B0C10]/85 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Laporkan Profil"
        >
          <div className="relative w-full max-w-md bg-[#13151C] border-t sm:border border-white/14 rounded-t-2xl sm:rounded-xl p-5 sm:p-6 flex flex-col text-left shadow-panel">
            <div className="w-10 h-1 rounded-full bg-white/15 mx-auto mb-3 sm:hidden" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setReportModalOpen(false)}
              aria-label="Tutup modal laporan"
              className="absolute top-3.5 right-3.5 w-10 h-10 rounded-lg flex items-center justify-center text-[#A8ABB6] hover:text-[#F7F6F2] hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-2 mb-1 text-[#FF6B63]">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              <h3 className="font-heading text-xl font-black uppercase text-[#F7F6F2]">
                Laporkan Profil
              </h3>
            </div>
            <p className="text-xs text-[#A8ABB6] mb-3.5">
              Diteruskan langsung ke tim moderasi.
            </p>

            {reportFeedback && (
              <div
                className={`mb-3.5 p-3 rounded-lg border text-xs flex items-start gap-2 ${
                  reportFeedback.type === "success"
                    ? "bg-[#2BB673]/10 border-[#2BB673]/30 text-[#2BB673]"
                    : "bg-[#D92D20]/10 border-[#D92D20]/40 text-[#FF6B63]"
                }`}
              >
                {reportFeedback.type === "success" ? (
                  <Check className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span>{reportFeedback.text}</span>
              </div>
            )}

            <form onSubmit={handleReportSubmit} className="flex flex-col gap-3">
              <div>
                <label
                  htmlFor="profile-report-category"
                  className="text-xs font-semibold text-[#F7F6F2] block mb-1.5"
                >
                  Kategori Laporan
                </label>
                <select
                  id="profile-report-category"
                  value={reportCategory}
                  onChange={(e) => setReportCategory(e.target.value)}
                  className="w-full min-h-[44px] bg-[#0B0C10] border border-white/14 rounded-lg px-3 text-xs text-[#F7F6F2] focus:border-[#D91147] focus-visible:outline-none focus:ring-2 focus:ring-[#D91147]/35"
                >
                  <option value="data_palsu">Informasi atau Prestasi Palsu</option>
                  <option value="foto_tidak_pantas">Foto Profil Tidak Pantas</option>
                  <option value="pelanggaran_anak">Pelanggaran Privasi Atlet Anak (&lt;18 Tahun)</option>
                  <option value="klaim_palsu_tim">Klaim Tim / Lembaga Tanpa Izin</option>
                  <option value="lainnya">Lainnya</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="profile-report-details"
                  className="text-xs font-semibold text-[#F7F6F2] block mb-1.5"
                >
                  Keterangan
                </label>
                <textarea
                  id="profile-report-details"
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Tulis alasan pelaporan (min. 10 karakter)..."
                  required
                  minLength={10}
                  className="w-full bg-[#0B0C10] border border-white/14 rounded-lg p-3 text-xs text-[#F7F6F2] placeholder:text-[#8B8F9C] focus:border-[#D91147] focus-visible:outline-none focus:ring-2 focus:ring-[#D91147]/35 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1.5">
                <button
                  type="button"
                  onClick={() => setReportModalOpen(false)}
                  disabled={reportSubmitting}
                  className="min-h-[44px] px-4 py-2 rounded-lg text-xs font-semibold text-[#A8ABB6] hover:text-[#F7F6F2] bg-[#0B0C10] border border-white/14 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={reportSubmitting}
                  className="btn-v5-primary !min-h-[44px] !px-5 text-xs disabled:opacity-50"
                >
                  {reportSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                  <span>Kirim Laporan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function VerificationStatusBadge({
  status,
  badgeNo,
}: {
  status: string;
  badgeNo?: string | null;
}) {
  if (status === "verified" || status === "prov_verified") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#191409] border border-[#D8A93A]/60 text-[#D8A93A] text-xs font-mono font-bold">
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Terverifikasi</span>
        {badgeNo && <span className="text-[#F6D776]/85 hidden sm:inline">/ {badgeNo}</span>}
      </span>
    );
  }

  if (
    status === "submitted" ||
    status === "under_review" ||
    status === "in_review" ||
    status === "revision_requested" ||
    status === "needs_revision"
  ) {
    const isRevision = status === "revision_requested" || status === "needs_revision";
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#191409] border border-[#E59A2D]/50 text-[#E59A2D] text-xs font-mono font-semibold">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{isRevision ? "Perlu Revisi" : "Menunggu Peninjauan"}</span>
      </span>
    );
  }

  if (status === "suspended") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#1C1F29] border border-[#FF6B63]/40 text-[#FF6B63] text-xs font-mono font-semibold">
        <PauseCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Ditangguhkan</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#1C1F29] border border-white/14 text-[#A8ABB6] text-xs font-mono">
      <span>Belum Terverifikasi</span>
    </span>
  );
}
