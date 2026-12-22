"use client";

import React from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { DesktopRegionsView } from "@/components/regions/DesktopRegionsView";

export default function RegionsIndexPage() {
  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 pb-16 lg:pb-0">
        <DesktopRegionsView />
      </main>

      <Footer />
    </div>
  );
}
