"use client";

import React, { useState, useRef } from "react";
import Image from "next/image";
import { toPng } from "html-to-image";
import {
  Download,
  Share2,
  Copy,
  Check,
  X,
  Smartphone,
  Square,
  Shield,
  Layers,
} from "lucide-react";
import { EsportCard } from "./EsportCard";
import { BrandWatermark } from "@/components/brand";
import {
  UnifiedCardData,
  CardRarity,
  CardVerification,
  CardEntityType,
} from "@/types/card";

export type ExportFormat = "story" | "feed" | "card";

const SITE_BASE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://esport-sumbar-v2.vercel.app"
).replace(/\/$/, "");

interface ShareCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  cardData: {
    type: CardEntityType;
    rarity: CardRarity;
    verification: CardVerification;
    data: UnifiedCardData;
  };
}

export function ShareCardModal({
  isOpen,
  onClose,
  cardData,
}: ShareCardModalProps) {
  const [format, setFormat] = useState<ExportFormat>("story");
  const [isExporting, setIsExporting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const exportContainerRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const { type, rarity, verification, data } = cardData;
  const slug =
    data.slug ||
    (data.ign || data.teamName || data.displayName || "profil")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  const publicUrl = `${SITE_BASE_URL}/${type}/${slug}`;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedLink(true);
      showToast("Tautan profil publik berhasil disalin.");
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      showToast("Gagal menyalin tautan. Silakan salin manual.");
    }
  };

  const handleDownload = async () => {
    if (!exportContainerRef.current) return;
    setIsExporting(true);

    try {
      await new Promise((r) => setTimeout(r, 100));

      const dataUrl = await toPng(exportContainerRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        quality: 0.95,
        backgroundColor: "#05051A",
      });

      const filename = `esport-sumbar-${data.esportId.toLowerCase()}-${format}.png`;
      const link = document.createElement("a");
      link.download = filename;
      link.href = dataUrl;
      link.click();

      showToast(`Kartu berhasil diunduh (${filename}).`);
    } catch (err) {
      console.error("Gagal mengekspor kartu:", err);
      showToast("Gagal merender gambar. Coba format lain atau muat ulang halaman.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#05051A]/90"
      role="dialog"
      aria-modal="true"
    >
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#14143A] border border-[#D4AF37] text-white text-xs font-semibold shadow-2xl">
          <Check className="w-4 h-4 text-[#2BB673]" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="relative w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-[#0C0C26] border border-[#242456] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#242456]">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-[#D4AF37]" />
            <h2 className="text-base font-heading font-bold uppercase tracking-wider text-white">
              Bagikan &amp; Ekspor Kartu ESPORT ID
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog ekspor kartu"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#8E97B4] hover:text-white hover:bg-[#14143A] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col items-center gap-5">
          {/* Format Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 bg-[#05051A] p-1 rounded-xl border border-[#242456]">
            {(
              [
                { id: "story", label: "Story (9:16)", icon: Smartphone },
                { id: "feed", label: "Feed (1:1)", icon: Square },
                { id: "card", label: "Kartu Saja", icon: Layers },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setFormat(id)}
                className={`min-h-[40px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  format === id
                    ? "bg-[#D91147] text-white"
                    : "text-[#8E97B4] hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Privacy notice */}
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#14143A] border border-[#242456] text-xs text-[#C8CEEA] max-w-md text-center">
            <Shield className="w-4 h-4 text-[#2BB673] shrink-0" />
            <span>
              Data kontak pribadi tidak pernah disertakan pada gambar kartu ekspor publik.
            </span>
          </div>

          {/* Export Canvas Preview */}
          <div className="w-full flex items-center justify-center p-2 overflow-x-auto">
            <div
              ref={exportContainerRef}
              className={`relative overflow-hidden flex flex-col items-center justify-between ${
                format === "story"
                  ? "w-[340px] sm:w-[360px] h-[600px] sm:h-[640px] p-5 rounded-2xl bg-[#05051A] border border-[#242456]"
                  : format === "feed"
                  ? "w-[440px] h-[440px] p-5 rounded-2xl bg-[#05051A] border border-[#242456]"
                  : "p-3 rounded-2xl bg-[#05051A]"
              }`}
            >
              {format !== "card" && (
                <>
                  <BrandWatermark opacity={0.05} size={380} position="center" />

                  <div className="relative z-10 w-full flex items-center justify-between pb-2 border-b border-[#242456]">
                    <div className="flex items-center gap-2">
                      <div className="relative w-5 h-3.5 shrink-0">
                        <Image
                          src="/brand/logo-mark-pink.png"
                          alt=""
                          fill
                          sizes="20px"
                          className="object-contain"
                        />
                      </div>
                      <span className="text-xs font-heading font-bold uppercase tracking-wider text-white">
                        ESPORT SUMBAR
                      </span>
                    </div>
                    <span className="text-xs font-mono font-semibold text-[#FF4D79] uppercase">
                      Kartu Digital Resmi
                    </span>
                  </div>
                </>
              )}

              {/* Card comfortably scaled inside 1:1 Feed so header/footer never clip */}
              <div
                className={`relative z-10 my-auto flex items-center justify-center ${
                  format === "feed" ? "scale-[0.86] origin-center" : ""
                }`}
              >
                <EsportCard
                  type={type}
                  rarity={rarity}
                  verification={verification}
                  data={data}
                  size={format === "feed" ? "sm" : "md"}
                  interactive={false}
                />
              </div>

              {format !== "card" && (
                <div className="relative z-10 w-full pt-2 border-t border-[#242456] flex items-center justify-between text-xs text-[#8E97B4] font-mono">
                  <span className="text-white font-semibold">{data.esportId}</span>
                  <span className="text-[#FF4D79]">esportsumbar.id</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 border-t border-[#242456] bg-[#08081E] flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCopyLink}
            className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="w-4 h-4 text-[#2BB673]" />
                <span>Tautan Disalin</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#8E97B4]" />
                <span>Salin Tautan Profil</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={isExporting}
            className="w-full sm:w-auto min-h-[44px] px-5 py-2 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{isExporting ? "Merender PNG..." : "Unduh Gambar PNG"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
