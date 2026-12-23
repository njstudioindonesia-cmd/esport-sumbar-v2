import React from "react";

export type EditorialBackdropVariant = "arena" | "topo" | "media";

interface EditorialBackdropProps {
  variant?: EditorialBackdropVariant;
  /** Default 0.20 (20%) agar lembut sebagai pemanis tanpa mengganggu kontras teks */
  opacityClass?: string;
  className?: string;
}

const BACKDROP_SRC: Record<EditorialBackdropVariant, string> = {
  arena: "/images/backdrops/arena-backdrop.webp",
  topo: "/images/backdrops/topo-backdrop.webp",
  media: "/images/backdrops/media-backdrop.webp",
};

/**
 * Latar gambar atmosfer gelap beropasitas lembut + scrim gradasi obsidian
 * agar kontras headline dan teks kecil tetap sangat tinggi (WCAG AA/AAA).
 */
export function EditorialBackdrop({
  variant = "arena",
  opacityClass = "opacity-[0.20]",
  className = "",
}: EditorialBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 overflow-hidden z-0 ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={BACKDROP_SRC[variant]}
        alt=""
        width={1600}
        height={900}
        decoding="async"
        className={`w-full h-full object-cover object-center ${opacityClass} scale-[1.02]`}
      />
      {/* Scrim obsidian bertingkat menjaga headline dan teks kecil selalu lebih kontras */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0B0C10]/64 via-[#0B0C10]/46 to-[#0B0C10]" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0B0C10]/80 via-transparent to-[#0B0C10]/75" />
    </div>
  );
}
