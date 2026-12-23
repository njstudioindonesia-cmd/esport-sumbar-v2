import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cara Kerja & Alur Pendaftaran",
  description:
    "Panduan langkah demi langkah mendaftar akun, menerbitkan kartu digital ESPORT ID, verifikasi satu pintu non-KTP, menghubungkan ekosistem 8 entitas, dan naik rating ESBR.",
  alternates: {
    canonical: "/how-it-works",
  },
  openGraph: {
    title: "Cara Kerja & Alur Pendaftaran ESPORT SUMBAR",
    description:
      "Empat tahap membangun identitas esport digital, verifikasi resmi, jaringan ekosistem, dan rating OVR di Sumatera Barat.",
    url: "/how-it-works",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Cara Kerja & Alur Pendaftaran ESPORT SUMBAR",
    description:
      "Panduan lengkap penerbitan ESPORT ID, verifikasi satu pintu, dan kompetisi ber-rating ESBR.",
  },
};

export default function HowItWorksLayout({ children }: { children: React.ReactNode }) {
  return children;
}
