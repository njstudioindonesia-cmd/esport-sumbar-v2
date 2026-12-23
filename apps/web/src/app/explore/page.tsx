import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { AdBannerSlot } from "@/components/ads/AdBannerSlot";
import { getActiveAdsByPlacement } from "@/lib/services/ads";
import { safeAsync } from "@/lib/resilience/safe-async";
import { DesktopExplore } from "@/components/explore/DesktopExplore";

export const metadata: Metadata = {
  title: "Jelajah Direktori 8 Entitas Esport",
  description:
    "Temukan atlet, tim esport, pelatih, Event Organizer, komunitas, venue iCafe, UKM kampus, dan ekskul sekolah terdaftar di 19 kota dan kabupaten Sumatera Barat.",
  alternates: {
    canonical: "/explore",
  },
  openGraph: {
    title: "Jelajah Direktori 8 Entitas Esport Sumatera Barat",
    description:
      "Cari dan filter profil terverifikasi lintas 8 entitas ekosistem esport, cabang game, dan 19 wilayah Sumatera Barat.",
    url: "/explore",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Jelajah Direktori 8 Entitas Esport Sumatera Barat",
    description:
      "Direktori lengkap atlet, tim, pelatih, EO, komunitas, venue, kampus, dan sekolah esport Sumatera Barat.",
  },
};

export default async function ExplorePage() {
  const standardAds = await safeAsync(
    () => getActiveAdsByPlacement(["explore_standard_mid", "explore"]),
    [],
    "Explore.ads",
    4500
  );

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans overflow-x-clip selection:bg-[#D91147]/30 selection:text-white">
      <Navbar />
      <main className="flex-1 w-full pb-16 lg:pb-0">
        <div className="w-full bg-[#0B0C10] border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4">
            <AdBannerSlot
              ads={standardAds}
              tier="standard"
              placementSlot="explore_standard_mid"
              fallbackPlacements={["explore"]}
              tone="dark"
            />
          </div>
        </div>
        <Suspense
          fallback={
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center text-sm font-mono text-[#A8ABB6]">
              Memuat direktori ekosistem Sumatera Barat...
            </div>
          }
        >
          <DesktopExplore />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
