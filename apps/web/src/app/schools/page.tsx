import React from "react";
import type { Metadata } from "next";
import { getPublicProfilesByEntity } from "@/lib/services/public-profiles";
import { EntityDirectoryView } from "@/components/directory/EntityDirectoryView";

export const instant = false;

export const metadata: Metadata = {
  title: "Direktori Ekskul Esport Sekolah Sumatera Barat",
  description:
    "Daftar ekskul pembinaan esport tingkat pelajar (SMP/SMA/SMK/MA) di Sumatera Barat.",
  alternates: { canonical: "/schools" },
  openGraph: {
    title: "Direktori Ekskul Esport Sekolah Sumatera Barat",
    description:
      "Ekskul pembinaan minat bakat esport pelajar jenjang SMP, SMA, SMK, dan MA se-Sumatera Barat.",
    url: "/schools",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Direktori Ekskul Esport Sekolah Sumatera Barat",
    description: "Daftar ekskul pembinaan esport pelajar di Sumatera Barat.",
  },
};

export default async function SchoolsDirectoryPage() {
  const profiles = await getPublicProfilesByEntity("school");

  return (
    <EntityDirectoryView
      entityType="school"
      title="Direktori Ekskul Esport Pelajar Sumbar"
      subtitle="Ekskul dan pembinaan minat bakat esport pelajar jenjang SMP, SMA, SMK, dan MA se-Sumatera Barat."
      initialProfiles={profiles}
    />
  );
}
