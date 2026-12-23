import React from "react";
import type { Metadata } from "next";
import { getPublicProfilesByEntity } from "@/lib/services/public-profiles";
import { EntityDirectoryView } from "@/components/directory/EntityDirectoryView";

export const instant = false;

export const metadata: Metadata = {
  title: "Direktori Gaming Venue & iCafe Sumatera Barat",
  description:
    "Daftar warnet, iCafe, PC rental, dan arena esport terdaftar di Sumatera Barat dengan sistem reservasi.",
  alternates: { canonical: "/venues" },
  openGraph: {
    title: "Direktori Gaming Venue & iCafe Sumatera Barat",
    description:
      "Lokasi gaming station, iCafe, dan arena turnamen esport di Sumatera Barat.",
    url: "/venues",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Direktori Gaming Venue & iCafe Sumatera Barat",
    description: "Daftar warnet, iCafe, dan arena esport di Sumatera Barat.",
  },
};

export default async function VenuesDirectoryPage() {
  const profiles = await getPublicProfilesByEntity("venue");

  return (
    <EntityDirectoryView
      entityType="venue"
      title="Direktori Venue & iCafe Gaming Sumbar"
      subtitle="Lokasi gaming station, iCafe, dan arena turnamen di 19 Kota dan Kabupaten Sumatera Barat."
      initialProfiles={profiles}
    />
  );
}
