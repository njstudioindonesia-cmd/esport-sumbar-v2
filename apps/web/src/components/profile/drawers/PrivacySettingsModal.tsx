"use client";

import React, { useState } from "react";
import { X, Lock, Save, CheckCircle2, AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@esport-sumbar/ui";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import { updatePrivacySettingsAction } from "@/app/actions/profile";

export interface PrivacySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UnifiedProfileDetail;
  onSuccess?: () => void;
}

export function PrivacySettingsModal({
  isOpen,
  onClose,
  profile,
  onSuccess,
}: PrivacySettingsModalProps) {
  const [hideContact, setHideContact] = useState(
    profile.attributes?.hide_contact ?? !(profile.visibility?.email || profile.visibility?.phone)
  );
  const [hideExactLocation, setHideExactLocation] = useState(
    profile.attributes?.hide_exact_location ?? true
  );
  const [allowSearchIndexing, setAllowSearchIndexing] = useState(
    profile.attributes?.allow_search_indexing ?? true
  );
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  if (!isOpen) return null;

  const handleSave = async () => {
    setIsSaving(true);
    setFeedback(null);
    try {
      const res = await updatePrivacySettingsAction(profile.id, {
        ...profile.visibility,
        email: !hideContact,
        phone: !hideContact,
        hide_contact: hideContact,
        hide_exact_location: hideExactLocation,
        allow_search_indexing: allowSearchIndexing,
      });

      if (res.success) {
        setFeedback({
          type: "success",
          text: res.message || "Pengaturan privasi berhasil disimpan ke database.",
        });
        if (onSuccess) onSuccess();
        setTimeout(() => {
          setFeedback(null);
          onClose();
        }, 900);
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Gagal menyimpan pengaturan privasi.",
        });
      }
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err?.message || "Terjadi kendala saat menyimpan privasi.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-[#05051A]/85" onClick={onClose} />

      <div className="relative w-full max-w-lg bg-[#0C0C26] border border-[#242456] rounded-2xl p-6 sm:p-7 z-10 shadow-2xl flex flex-col gap-5">
        <div className="flex items-center justify-between border-b border-[#242456] pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#14143A] text-[#FF4D79] border border-[#242456]">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-heading text-lg font-bold uppercase text-white">
                Privasi &amp; Izin Data
              </h3>
              <p className="text-xs text-[#8E97B4]">
                Kepatuhan UU Perlindungan Data Pribadi (UU PDP No. 27/2022)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal privasi"
            className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-[#14143A] text-[#8E97B4] hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
              feedback.type === "success"
                ? "bg-[#2BB673]/10 border-[#2BB673]/30 text-[#2BB673]"
                : "bg-[#F04438]/10 border-[#F04438]/30 text-[#F87171]"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="flex flex-col gap-3">
          <div className="p-4 rounded-xl bg-[#14143A] border border-[#242456] flex items-center justify-between gap-4">
            <div className="flex flex-col">
              <span className="text-sm font-bold text-white">Lindungi Kontak Pribadi</span>
              <span className="text-xs text-[#8E97B4] mt-0.5">
                Sembunyikan alamat email dan nomor kontak dari pengunjung publik.
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={hideContact}
              onClick={() => setHideContact(!hideContact)}
              className={`w-12 h-7 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                hideContact ? "bg-[#2BB673]" : "bg-white/20"
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full bg-white absolute top-1 transition-all ${
                  hideContact ? "left-6" : "left-1"
                }`}
              />
            </button>
          </div>

          <div className="p-4 rounded-xl bg-[#14143A] border border-[#242456] flex items-center justify-between gap-4">
            <div className="flex flex-col">
              <span className="text-sm font-bold text-white">Privasi Lokasi Domisili</span>
              <span className="text-xs text-[#8E97B4] mt-0.5">
                Hanya tampilkan Kota / Kabupaten, sembunyikan alamat jalan atau kecamatan.
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={hideExactLocation}
              onClick={() => setHideExactLocation(!hideExactLocation)}
              className={`w-12 h-7 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                hideExactLocation ? "bg-[#2BB673]" : "bg-white/20"
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full bg-white absolute top-1 transition-all ${
                  hideExactLocation ? "left-6" : "left-1"
                }`}
              />
            </button>
          </div>

          <div className="p-4 rounded-xl bg-[#14143A] border border-[#242456] flex items-center justify-between gap-4">
            <div className="flex flex-col">
              <span className="text-sm font-bold text-white">Tampil di Direktori Pencarian</span>
              <span className="text-xs text-[#8E97B4] mt-0.5">
                Izinkan profil muncul pada halaman Jelajah publik ESPORT SUMBAR.
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={allowSearchIndexing}
              onClick={() => setAllowSearchIndexing(!allowSearchIndexing)}
              className={`w-12 h-7 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                allowSearchIndexing ? "bg-[#D91147]" : "bg-white/20"
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full bg-white absolute top-1 transition-all ${
                  allowSearchIndexing ? "left-6" : "left-1"
                }`}
              />
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-[#242456] flex items-center justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSaving}>
            Batal
          </Button>
          <Button type="button" variant="primary" onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-1.5" />
                <span>Simpan Pengaturan</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
