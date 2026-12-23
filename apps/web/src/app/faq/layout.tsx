import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tanya Jawab (FAQ)",
  description:
    "Jawaban lengkap atas pertanyaan umum seputar kartu digital ESPORT ID, direktori 8 entitas, verifikasi non-KTP, rating ESBR, dan perlindungan data UU PDP di ESPORT SUMBAR.",
  alternates: {
    canonical: "/faq",
  },
  openGraph: {
    title: "Tanya Jawab (FAQ) ESPORT SUMBAR",
    description:
      "Panduan ringkas mengenai akun, kartu identitas digital ESPORT ID, verifikasi satu pintu, ekosistem 8 entitas, dan keamanan data UU PDP.",
    url: "/faq",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tanya Jawab (FAQ) ESPORT SUMBAR",
    description:
      "Jawaban cepat seputar ESPORT ID, verifikasi resmi, ekosistem 8 entitas, dan perlindungan data pribadi.",
  },
};

export default function FaqLayout({ children }: { children: React.ReactNode }) {
  return children;
}
