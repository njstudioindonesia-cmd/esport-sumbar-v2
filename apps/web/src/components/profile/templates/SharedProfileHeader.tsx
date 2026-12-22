"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Share2,
  QrCode,
  Flag,
  Edit3,
  Check,
  AlertTriangle,
  X,
  ExternalLink,
  Loader2,
  Copy,
  ShieldCheck,
  Clock,
  PauseCircle,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import { submitProfileReportAction } from "@/app/actions/reports";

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

  const profileUrl =
    typeof window !== "undefined"
      ? window.location.href
      : `${CANONICAL_SITE_URL}/${profile.entityType}/${profile.slug}`;

  const handleShare = () => {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      navigator
        .share({
          title: `${profile.displayName} | ESPORT SUMBAR`,
          text: `Kartu identitas digital ${profile.displayName} (${profile.esportId}) di ESPORT SUMBAR.`,
          url: profileUrl,
        })
        .catch(() => {
          setShareModalOpen(true);
        });
    } else {
      setShareModalOpen(true);
    }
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
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleShare}
        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#14143A] border border-[#242456] hover:bg-[#1D1D4A] text-xs font-semibold text-white flex items-center gap-1.5 transition-colors cursor-pointer"
        title="Bagikan Kartu"
      >
        <Share2 className="w-3.5 h-3.5 text-[#D4AF37]" />
        <span>Bagikan</span>
      </button>

      <button
        type="button"
        onClick={() => setQrModalOpen(true)}
        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#14143A] border border-[#242456] hover:bg-[#1D1D4A] text-xs font-semibold text-white flex items-center gap-1.5 transition-colors cursor-pointer"
        title="Tampilkan Kode QR"
      >
        <QrCode className="w-3.5 h-3.5 text-[#D4AF37]" />
        <span>QR Verifikasi</span>
      </button>

      {!isOwner && (
        <button
          type="button"
          onClick={() => {
            setReportFeedback(null);
            setReportModalOpen(true);
          }}
          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#14143A] border border-[#242456] hover:border-[#F04438]/40 text-xs font-semibold text-[#8E97B4] hover:text-[#F87171] flex items-center gap-1.5 transition-colors cursor-pointer"
          title="Laporkan Profil"
        >
          <Flag className="w-3.5 h-3.5" />
          <span>Lapor</span>
        </button>
      )}

      {isOwner && (
        <Link
          href={`/me/ecosystem?profile=${profile.id}`}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#C39D2E] text-[#05051A] text-xs font-bold flex items-center gap-1.5 transition-colors"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Kelola Ekosistem</span>
        </Link>
      )}

      {/* Desktop Share Fallback Modal */}
      {shareModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#05051A]/85"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-md bg-[#0C0C26] border border-[#242456] rounded-2xl p-6 text-left shadow-2xl">
            <button
              type="button"
              onClick={() => setShareModalOpen(false)}
              aria-label="Tutup dialog bagikan"
              className="absolute top-4 right-4 w-9 h-9 rounded-lg flex items-center justify-center text-[#8E97B4] hover:text-white hover:bg-[#14143A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-heading text-lg font-bold uppercase text-white mb-1">
              Bagikan Profil Publik
            </h3>
            <p className="text-xs text-[#8E97B4] mb-4">
              Salin tautan profil resmi <strong className="text-white">{profile.displayName}</strong>.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={profileUrl}
                className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#14143A] border border-[#242456] text-xs font-mono text-[#C8CEEA] outline-none"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="min-h-[42px] px-4 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedLink ? "Tersalin" : "Salin"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QR Code Modal */}
      {qrModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#05051A]/85"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-sm bg-[#0C0C26] border border-[#242456] rounded-2xl p-6 flex flex-col items-center text-center shadow-2xl">
            <button
              type="button"
              onClick={() => setQrModalOpen(false)}
              aria-label="Tutup modal QR"
              className="absolute top-4 right-4 w-9 h-9 rounded-lg flex items-center justify-center text-[#8E97B4] hover:text-white hover:bg-[#14143A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <span className="text-xs font-mono text-[#D4AF37] uppercase tracking-wider mb-1">
              Kartu Digital ESPORT SUMBAR
            </span>
            <h3 className="font-heading text-xl font-bold uppercase text-white mb-0.5">
              {profile.displayName}
            </h3>
            <span className="text-xs font-mono text-[#8E97B4] mb-4">{profile.esportId}</span>

            <div className="p-4 rounded-2xl bg-white shadow-xl mb-4">
              <QRCodeSVG value={profileUrl} size={184} level="H" includeMargin={false} />
            </div>

            <p className="text-xs text-[#8E97B4] mb-4">
              Pindai QR ini untuk membuka verifikasi kartu secara langsung di portal ESPORT SUMBAR.
            </p>

            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#14143A] border border-[#242456] hover:bg-[#1D1D4A] text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {copiedLink ? (
                <Check className="w-4 h-4 text-[#2BB673]" />
              ) : (
                <ExternalLink className="w-4 h-4" />
              )}
              <span>{copiedLink ? "Tautan Disalin" : "Salin Tautan Profil"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Real Database Report Modal */}
      {reportModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#05051A]/85"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-md bg-[#0C0C26] border border-[#242456] rounded-2xl p-6 flex flex-col text-left shadow-2xl">
            <button
              type="button"
              onClick={() => setReportModalOpen(false)}
              aria-label="Tutup modal laporan"
              className="absolute top-4 right-4 w-9 h-9 rounded-lg flex items-center justify-center text-[#8E97B4] hover:text-white hover:bg-[#14143A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 mb-1 text-[#F87171]">
              <AlertTriangle className="w-4 h-4" />
              <h3 className="font-heading text-lg font-bold uppercase text-white">
                Laporkan Profil
              </h3>
            </div>
            <p className="text-xs text-[#8E97B4] mb-4">
              Laporan masuk langsung ke antrean moderasi Portal Admin ESPORT SUMBAR.
            </p>

            {reportFeedback && (
              <div
                className={`mb-4 p-3.5 rounded-xl border text-xs flex items-start gap-2 ${
                  reportFeedback.type === "success"
                    ? "bg-[#2BB673]/10 border-[#2BB673]/30 text-[#2BB673]"
                    : "bg-[#F04438]/10 border-[#F04438]/30 text-[#F87171]"
                }`}
              >
                {reportFeedback.type === "success" ? (
                  <Check className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{reportFeedback.text}</span>
              </div>
            )}

            <form onSubmit={handleReportSubmit} className="flex flex-col gap-3.5">
              <div>
                <label className="text-xs font-semibold text-[#C8CEEA] block mb-1.5">
                  Kategori Laporan
                </label>
                <select
                  value={reportCategory}
                  onChange={(e) => setReportCategory(e.target.value)}
                  className="w-full min-h-[42px] bg-[#14143A] border border-[#242456] rounded-xl px-3 text-xs text-white outline-none focus:border-[#D91147]"
                >
                  <option value="data_palsu">Informasi atau Prestasi Palsu</option>
                  <option value="foto_tidak_pantas">Foto Profil Tidak Pantas</option>
                  <option value="pelanggaran_anak">Pelanggaran Privasi Atlet Anak (&lt;18 Tahun)</option>
                  <option value="klaim_palsu_tim">Klaim Tim / Lembaga Tanpa Izin</option>
                  <option value="lainnya">Lainnya</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#C8CEEA] block mb-1.5">
                  Keterangan Tambahan
                </label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Jelaskan bukti atau alasan pelaporan secara jelas (minimal 10 karakter)..."
                  required
                  minLength={10}
                  className="w-full bg-[#14143A] border border-[#242456] rounded-xl p-3 text-xs text-white placeholder:text-[#8E97B4] outline-none focus:border-[#D91147] resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setReportModalOpen(false)}
                  disabled={reportSubmitting}
                  className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold text-[#C8CEEA] hover:text-white bg-[#14143A] border border-[#242456] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={reportSubmitting}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {reportSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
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
  if (status === "verified") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1D1A12] border border-[#D4AF37]/70 text-[#D4AF37] text-xs font-mono font-bold">
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
        <span>Terverifikasi</span>
        {badgeNo && <span className="text-[#FDE68A]/80 hidden sm:inline">• {badgeNo}</span>}
      </span>
    );
  }

  if (status === "submitted" || status === "in_review" || status === "needs_revision") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1D1A12] border border-[#F59E0B]/50 text-[#F59E0B] text-xs font-mono font-semibold">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>{status === "needs_revision" ? "Perlu Revisi" : "Proses Telaah"}</span>
      </span>
    );
  }

  if (status === "suspended") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#14143A] border border-[#F04438]/40 text-[#F87171] text-xs font-mono font-semibold">
        <PauseCircle className="w-3.5 h-3.5 shrink-0" />
        <span>Ditangguhkan</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#14143A] border border-[#242456] text-[#8E97B4] text-xs font-mono">
      <span>Belum Terverifikasi</span>
    </span>
  );
}
