import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Peta 19 Kota & Kabupaten Sumatera Barat",
  description:
    "Eksplorasi sebaran atlet, tim, pelatih, komunitas, venue iCafe, Event Organizer, kampus, dan sekolah esport di 19 kota dan kabupaten Provinsi Sumatera Barat.",
  alternates: {
    canonical: "/regions",
  },
  openGraph: {
    title: "Peta Ekosistem Esport 19 Kota & Kabupaten Sumatera Barat",
    description:
      "Sebaran data resmi ekosistem esport di seluruh 19 kota dan kabupaten Sumatera Barat.",
    url: "/regions",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Peta Ekosistem Esport 19 Wilayah Sumatera Barat",
    description:
      "Peta interaktif dan direktori ekosistem esport 19 kota dan kabupaten Sumatera Barat.",
  },
};

export default function RegionsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
