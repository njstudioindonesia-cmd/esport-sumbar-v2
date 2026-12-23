import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cek Keaslian ESPORT ID",
  description:
    "Periksa keabsahan kartu identitas digital ESPORT ID, nomor lencana verifikasi resmi, dan status edisi kartu hologram langsung dari registri ESPORT SUMBAR.",
  alternates: {
    canonical: "/verify",
  },
  openGraph: {
    title: "Cek Keaslian ESPORT ID & Lencana Verifikasi",
    description:
      "Validasi instan keaslian kartu identitas digital dan status verifikasi resmi ESPORT SUMBAR.",
    url: "/verify",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Cek Keaslian ESPORT ID",
    description:
      "Registri verifikasi publik kartu identitas digital ESPORT SUMBAR.",
  },
};

export default function VerifyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
