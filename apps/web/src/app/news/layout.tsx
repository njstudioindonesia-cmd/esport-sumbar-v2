import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Berita, Agenda & Media Esport",
  description:
    "Berita terkini, agenda turnamen daerah, sorotan prestasi atlet, postingan resmi Instagram, dan tayangan video YouTube ekosistem esport Sumatera Barat.",
  alternates: {
    canonical: "/news",
  },
  openGraph: {
    title: "Berita, Agenda & Media Esport Sumatera Barat",
    description:
      "Ikuti warta turnamen, prestasi atlet Ranah Minang, dan sorotan media resmi ESPORT SUMBAR.",
    url: "/news",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Berita, Agenda & Media Esport Sumatera Barat",
    description:
      "Warta terbaru, jadwal turnamen daerah, dan sorotan komunitas esport Sumatera Barat.",
  },
};

export default function NewsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
