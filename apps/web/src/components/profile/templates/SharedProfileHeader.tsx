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
        className="min-h-[42px] px-3.5 py-2 rounded-lg bg-[#13151C] border border-white/14 hover:border-white/30 text-xs font-semibold text-[#F7F6F2] flex items-center gap-1.5 transition-colors cursor-pointer"
        title="Bagikan Kartu"
      >
        <Share2 className="w-3.5 h-3.5 text-[#D8A93A]" aria-hidden="true" />
        <span>Bagikan</span>
      </button>

      <button
        type="button"
        onClick={() => setQrModalOpen(true)}
        className="min-h-[42px] px-3.5 py-2 rounded-lg bg-[#13151C] border border-white/14 hover:border-white/30 text-xs font-semibold text-[#F7F6F2] flex items-center gap-1.5 transition-colors cursor-pointer"
        title="Tampilkan Kode QR"
      >
        <QrCode className="w-3.5 h-3.5 text-[#D8A93A]" aria-hidden="true" />
        <span>QR Verifikasi</span>
      </button>

      {!isOwner && (
        <button
          type="button"
          onClick={() => {
            setReportFeedback(null);
            setReportModalOpen(true);
          }}
          className="min-h-[42px] px-3.5 py-2 rounded-lg bg-[#13151C] border border-white/14 hover:border-[#FF6B63]/50 text-xs font-semibold text-[#A8ABB6] hover:text-[#FF6B63] flex items-center gap-1.5 transition-colors cursor-pointer"
          title="Laporkan Profil"
        >
          <Flag className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Lapor</span>
        </button>
      )}

      {isOwner && (
        <Link
          href={`/me/ecosystem?profile=${profile.id}`}
          className="min-h-[42px] px-4 py-2 rounded-lg bg-[#D8A93A] hover:bg-[#E5B84B] text-[#0B0C10] text-xs font-bold flex items-center gap-1.5 transition-colors"
        >
          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Kelola Ekosistem</span>
        </Link>
      )}

      {/* Desktop Share Fallback Modal */}
      {shareModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0C10]/85 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-md bg-[#13151C] border border-white/14 rounded-xl p-6 text-left shadow-panel">
            <button
              type="button"
              onClick={() => setShareModalOpen(false)}
              aria-label="Tutup dialog bagikan"
              className="absolute top-4 right-4 w-9 h-9 rounded-lg flex items-center justify-center text-[#A8ABB6] hover:text-[#F7F6F2] hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-heading text-xl font-black uppercase text-[#F7F6F2] mb-1">
              Bagikan Profil Publik
            </h3>
            <p className="text-xs text-[#A8ABB6] mb-4">
              Salin tautan profil resmi <strong className="text-[#F7F6F2]">{profile.displayName}</strong>.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={profileUrl}
                className="flex-1 min-h-[44px] px-3 rounded-lg bg-[#0B0C10] border border-white/14 text-xs font-mono text-[#F7F6F2] outline-none"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="btn-v5-primary min-h-[44px] px-4 text-xs"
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0C10]/85 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-sm bg-[#13151C] border border-white/14 rounded-xl p-6 flex flex-col items-center text-center shadow-panel">
            <button
              type="button"
              onClick={() => setQrModalOpen(false)}
              aria-label="Tutup modal QR"
              className="absolute top-4 right-4 w-9 h-9 rounded-lg flex items-center justify-center text-[#A8ABB6] hover:text-[#F7F6F2] hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <span className="text-xs font-mono text-[#D8A93A] uppercase tracking-wider mb-1">
              Kartu Digital ESPORT SUMBAR
            </span>
            <h3 className="font-heading text-2xl font-black uppercase text-[#F7F6F2] mb-0.5">
              {profile.displayName}
            </h3>
            <span className="text-xs font-mono text-[#A8ABB6] mb-4">{profile.esportId}</span>

            <div className="p-4 rounded-xl bg-white shadow-xl mb-4">
              <QRCodeSVG value={profileUrl} size={184} level="H" includeMargin={false} />
            </div>

            <p className="text-xs text-[#A8ABB6] mb-4">
              Pindai QR ini untuk membuka verifikasi kartu secara langsung di portal ESPORT SUMBAR.
            </p>

            <button
              type="button"
              onClick={handleCopyLink}
              className="btn-v5-outline-dark w-full min-h-[44px] text-xs"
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0C10]/85 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-md bg-[#13151C] border border-white/14 rounded-xl p-6 flex flex-col text-left shadow-panel">
            <button
              type="button"
              onClick={() => setReportModalOpen(false)}
              aria-label="Tutup modal laporan"
              className="absolute top-4 right-4 w-9 h-9 rounded-lg flex items-center justify-center text-[#A8ABB6] hover:text-[#F7F6F2] hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 mb-1 text-[#FF6B63]">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              <h3 className="font-heading text-xl font-black uppercase text-[#F7F6F2]">
                Laporkan Profil
              </h3>
            </div>
            <p className="text-xs text-[#A8ABB6] mb-4">
              Laporan masuk langsung ke antrean moderasi Portal Admin ESPORT SUMBAR.
            </p>

            {reportFeedback && (
              <div
                className={`mb-4 p-3.5 rounded-lg border text-xs flex items-start gap-2 ${
                  reportFeedback.type === "success"
                    ? "bg-[#2BB673]/10 border-[#2BB673]/30 text-[#2BB673]"
                    : "bg-[#D92D20]/10 border-[#D92D20]/40 text-[#FF6B63]"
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
                <label className="text-xs font-semibold text-[#F7F6F2] block mb-1.5">
                  Kategori Laporan
                </label>
                <select
                  value={reportCategory}
                  onChange={(e) => setReportCategory(e.target.value)}
                  className="w-full min-h-[44px] bg-[#0B0C10] border border-white/14 rounded-lg px-3 text-xs text-[#F7F6F2] outline-none focus:border-[#D91147]"
                >
                  <option value="data_palsu">Informasi atau Prestasi Palsu</option>
                  <option value="foto_tidak_pantas">Foto Profil Tidak Pantas</option>
                  <option value="pelanggaran_anak">Pelanggaran Privasi Atlet Anak (&lt;18 Tahun)</option>
                  <option value="klaim_palsu_tim">Klaim Tim / Lembaga Tanpa Izin</option>
                  <option value="lainnya">Lainnya</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#F7F6F2] block mb-1.5">
                  Keterangan Tambahan
                </label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Jelaskan bukti atau alasan pelaporan secara jelas (minimal 10 karakter)..."
                  required
                  minLength={10}
                  className="w-full bg-[#0B0C10] border border-white/14 rounded-lg p-3 text-xs text-[#F7F6F2] placeholder:text-[#8B8F9C] outline-none focus:border-[#D91147] resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setReportModalOpen(false)}
                  disabled={reportSubmitting}
                  className="min-h-[42px] px-4 py-2 rounded-lg text-xs font-semibold text-[#A8ABB6] hover:text-[#F7F6F2] bg-[#0B0C10] border border-white/14 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={reportSubmitting}
                  className="btn-v5-primary min-h-[42px] px-5 text-xs disabled:opacity-50"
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
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#191409] border border-[#D8A93A]/60 text-[#D8A93A] text-xs font-mono font-bold">
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Terverifikasi</span>
        {badgeNo && <span className="text-[#F6D776]/85 hidden sm:inline">/ {badgeNo}</span>}
      </span>
    );
  }

  if (status === "submitted" || status === "in_review" || status === "needs_revision") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#191409] border border-[#E59A2D]/50 text-[#E59A2D] text-xs font-mono font-semibold">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{status === "needs_revision" ? "Perlu Revisi" : "Proses Telaah"}</span>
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
