"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  X,
  ShieldCheck,
  AlertTriangle,
  Upload,
  CheckCircle2,
  Loader2,
  FileText,
  Clock,
  ArrowUpRight,
} from "lucide-react";
import { Button, Input, Textarea, StatusBadge } from "@esport-sumbar/ui";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import { submitVerificationAction } from "@/app/actions/verification";
import { uploadEvidenceAction } from "@/app/actions/upload";
import { BRAND_CONTACT } from "@/lib/config/brand-contact";

export interface VerificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UnifiedProfileDetail;
  onSuccess?: () => void;
}

const ENTITY_LABELS: Record<string, string> = {
  player: "Atlet",
  coach: "Pelatih",
  team: "Tim",
  community: "Komunitas",
  venue: "Venue",
  campus: "Kampus",
  school: "Sekolah",
  organizer: "EO",
};

export function VerificationDrawer({
  isOpen,
  onClose,
  profile,
  onSuccess,
}: VerificationDrawerProps) {
  const [notes, setNotes] = useState("");
  const [evidenceName, setEvidenceName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSuccessfully, setSubmittedSuccessfully] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSubmittedSuccessfully(false);
    setMessage(null);
    setSelectedFile(null);
    setEvidenceName("");
    setNotes("");
  }, [profile.id]);

  if (!isOpen) return null;

  const isVerified = profile.verificationStatus === "verified";
  const isPending =
    profile.verificationStatus === "under_review" ||
    profile.verificationStatus === "submitted";
  const isRevision = profile.verificationStatus === "revision_requested";
  const isSuspended = profile.verificationStatus === "suspended";
  const isLockedPending = isPending || submittedSuccessfully;

  const gameDivisionBadge =
    profile.entityType === "venue"
      ? null
      : profile.mainGameShort ||
        profile.divisionLabel ||
        profile.mainGameName ||
        null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isVerified || isLockedPending || isSuspended) {
      return;
    }

    if (!selectedFile) {
      setMessage({
        type: "error",
        text: "Silakan pilih berkas bukti (JPG, PNG, WebP, atau PDF maks. 10 MB) terlebih dahulu.",
      });
      return;
    }

    setIsSubmitting(true);
    setMessage(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("profileId", profile.id);

      const uploadRes = await uploadEvidenceAction(formData);
      if (!uploadRes.success || !uploadRes.path) {
        setMessage({
          type: "error",
          text: uploadRes.error || "Gagal mengunggah berkas bukti ke penyimpanan privat.",
        });
        setIsSubmitting(false);
        return;
      }

      const result = await submitVerificationAction(
        profile.id,
        profile.regionId || "reg-pdg",
        notes,
        [
          {
            name: evidenceName.trim() || uploadRes.name || selectedFile.name,
            path: uploadRes.path,
            url: uploadRes.path,
            size: uploadRes.size || `${Math.max(1, Math.round(selectedFile.size / 1024))} KB`,
          },
        ]
      );

      if (result.success) {
        setSubmittedSuccessfully(true);
        setSelectedFile(null);
        setMessage({
          type: "success",
          text: "Berkas bukti berhasil diunggah secara privat dan dikirim ke antrean telaah pengurus.",
        });
        if (onSuccess) onSuccess();
      } else {
        setMessage({
          type: "error",
          text: result.error || "Gagal mengajukan permohonan verifikasi.",
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan sistem.";
      setMessage({ type: "error", text: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="verification-drawer-title"
      className="fixed inset-0 z-50 flex justify-end"
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="relative w-full max-w-lg bg-[#0C0C26] border-l border-white/10 h-full overflow-y-auto flex flex-col z-10 shadow-2xl p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-5 mb-5">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-mono text-[#D4AF37] font-bold uppercase tracking-wider">
              Verifikasi Resmi ESPORT SUMBAR
            </span>
            <h2 id="verification-drawer-title" className="text-xl font-extrabold text-white">
              Lencana &amp; Verifikasi Profil
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel verifikasi"
            className="p-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[#B8B9C7] hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Target Profile Identity Banner */}
        <div className="p-4 rounded-xl bg-[#13152E] border border-[#D8A93A]/35 mb-5 flex flex-col gap-1.5">
          <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#A8ABB6]">
            Target Profil yang Sedang Diverifikasi
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-[#D91147]/20 border border-[#D91147]/50 text-[10px] font-mono font-bold uppercase text-[#FF8CA8]">
              {ENTITY_LABELS[profile.entityType] || profile.entityType}
            </span>
            <span className="text-sm font-extrabold text-white truncate max-w-[240px]">
              {profile.displayName}
            </span>
            {gameDivisionBadge && (
              <span className="px-2 py-0.5 rounded bg-white/10 border border-white/15 text-[10px] font-mono font-bold uppercase text-[#F7F6F2]">
                {gameDivisionBadge}
              </span>
            )}
          </div>
          <span className="text-xs font-mono text-[#D8A93A]">
            {profile.esportId || "ESPORT ID"}
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-[#14143A] border border-white/[0.08] mb-6 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#B8B9C7]">Status Saat Ini:</span>
            <StatusBadge
              status={
                isVerified
                  ? "verified"
                  : isLockedPending
                  ? "under_review"
                  : isRevision
                  ? "revision"
                  : "unverified"
              }
              size="md"
            />
          </div>

          {isVerified ? (
            <div className="pt-3 border-t border-white/[0.08] flex flex-col gap-2.5">
              <div className="flex items-center gap-2 text-xs text-[#D4AF37] font-mono font-bold">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Status: Terverifikasi Emas</span>
              </div>
              <div className="text-xs font-mono text-white">
                Nomor Lencana:{" "}
                <span className="text-[#D4AF37] font-bold">
                  {profile.verifiedBadgeNo || "Aktif"}
                </span>
              </div>
              <p className="text-xs text-[#B8B9C7] leading-relaxed">
                Identitas profil <strong className="text-white">{profile.displayName}</strong> telah
                diverifikasi resmi oleh pengurus ESPORT SUMBAR. Anda tidak perlu mengajukan ulang.
              </p>
            </div>
          ) : isLockedPending ? (
            <div className="pt-3 border-t border-white/[0.08] flex flex-col gap-2 text-xs text-[#B8B9C7] leading-relaxed">
              <div className="flex items-center gap-2 text-[#FBBF24] font-bold">
                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Pengajuan Sedang Ditinjau Admin</span>
              </div>
              <p className="text-white/90">
                Pengajuan verifikasi untuk profil ini sudah diterima dan terkunci untuk mencegah
                duplikasi. Anda tidak perlu mengirim ulang.
              </p>
              <p>
                Hasil keputusan Admin akan langsung muncul melalui notifikasi dan pada halaman
                verifikasi profil ini.
              </p>
            </div>
          ) : isSuspended ? (
            <div className="pt-2 border-t border-white/[0.08] flex flex-col gap-1 text-xs text-[#F87171] leading-relaxed">
              <span className="font-bold">Profil Ditangguhkan</span>
              <p className="text-[#B8B9C7]">
                Hubungi tim pengurus di{" "}
                <a href={BRAND_CONTACT.emailHref} className="text-white underline">
                  {BRAND_CONTACT.email}
                </a>{" "}
                atau WhatsApp {BRAND_CONTACT.whatsappDisplay} untuk peninjauan ulang status profil.
              </p>
            </div>
          ) : (
            <div className="pt-2 border-t border-white/[0.08] flex flex-col gap-1 text-xs text-[#B8B9C7] leading-relaxed">
              <span className="text-white font-bold">
                {isRevision ? "Perlu Perbaikan Berkas" : "Belum Terverifikasi"}
              </span>
              <p>
                Unggah tangkapan layar akun in-game (menampilkan IGN &amp; ID) atau bukti non-KTP
                lainnya (kartu pelajar/mahasiswa, surat keterangan tim/komunitas/venue). Kami tidak
                pernah meminta KTP atau NIK.
              </p>
            </div>
          )}
        </div>

        {message && (isLockedPending || isVerified) && (
          <div
            role="status"
            className={`mb-5 p-3.5 rounded-xl text-xs flex items-center gap-2 ${
              message.type === "success"
                ? "bg-[#34D399]/15 border border-[#34D399]/30 text-[#34D399]"
                : "bg-[#F87171]/15 border border-[#F87171]/30 text-[#F87171]"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {/* Locked Footer for Verified, Pending, or Suspended */}
        {(isVerified || isLockedPending || isSuspended) && (
          <div className="pt-6 border-t border-white/[0.08] mt-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Link
              href={`/me/verification?profile=${profile.id}`}
              onClick={onClose}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D60F44] hover:bg-[#BF0D3D] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Lihat Status Lengkap</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              className="flex-1 min-h-[44px]"
            >
              Tutup
            </Button>
          </div>
        )}

        {/* Strict Anti-Spam Form Gate: ONLY when unverified / revision / rejected */}
        {!isVerified && !isPending && !isSuspended && !submittedSuccessfully && (
          <form onSubmit={handleSubmit} className="flex flex-col gap-5 flex-1">
            <h3 className="text-xs font-mono uppercase tracking-wider text-[#B8B9C7]">
              {isRevision ? "Unggah Perbaikan Berkas" : "Ajukan Verifikasi Resmi"}
            </h3>

            {message && (
              <div
                role="alert"
                className={`p-3.5 rounded-xl text-xs flex items-center gap-2 ${
                  message.type === "success"
                    ? "bg-[#34D399]/15 border border-[#34D399]/30 text-[#34D399]"
                    : "bg-[#F87171]/15 border border-[#F87171]/30 text-[#F87171]"
                }`}
              >
                {message.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{message.text}</span>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <label htmlFor="evidence-title" className="text-xs font-bold text-[#B8B9C7]">
                Judul Berkas Bukti
              </label>
              <Input
                id="evidence-title"
                value={evidenceName}
                onChange={(e) => setEvidenceName(e.target.value)}
                placeholder="Contoh: Tangkapan Layar Profil MLBB atau Surat Keterangan Tim"
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="evidence-file" className="text-xs font-bold text-[#B8B9C7]">
                Unggah Berkas Bukti Privat (JPG, PNG, WebP, atau PDF maks. 10 MB)
              </label>
              <input
                ref={fileInputRef}
                id="evidence-file"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full p-4 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-dashed border-white/20 text-left flex items-center gap-3 transition-colors cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-white/[0.06] flex items-center justify-center shrink-0">
                  {selectedFile ? (
                    <FileText className="w-5 h-5 text-[#D4AF37]" aria-hidden="true" />
                  ) : (
                    <Upload className="w-5 h-5 text-[#B8B9C7]" aria-hidden="true" />
                  )}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-semibold text-white truncate">
                    {selectedFile ? selectedFile.name : "Pilih berkas bukti dari perangkat Anda"}
                  </span>
                  <span className="text-xs text-[#8E92AD]">
                    {selectedFile
                      ? `${Math.max(1, Math.round(selectedFile.size / 1024))} KB siap diunggah ke penyimpanan privat`
                      : "Jangan unggah KTP atau NIK. Berkas hanya dapat diakses oleh pengurus verifikasi."}
                  </span>
                </div>
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="evidence-notes" className="text-xs font-bold text-[#B8B9C7]">
                Catatan Tambahan untuk Verifikator
              </label>
              <Textarea
                id="evidence-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Tuliskan ID in-game atau keterangan pendukung lainnya..."
              />
            </div>

            <div className="pt-6 border-t border-white/[0.08] mt-auto flex items-center gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={onClose}
                disabled={isSubmitting}
                className="flex-1"
              >
                Tutup
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={isSubmitting}
                className="flex-1 bg-[#D60F44] hover:bg-[#BF0D3D] text-white font-bold"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-1.5" aria-hidden="true" />
                    <span>Mengunggah...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-1.5" aria-hidden="true" />
                    <span>Kirim Bukti</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
