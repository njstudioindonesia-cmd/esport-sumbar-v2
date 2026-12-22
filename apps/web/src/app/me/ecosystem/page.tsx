import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EcosystemHubClient } from "@/components/ecosystem/EcosystemHubClient";

export const metadata: Metadata = {
  title: "Pusat Ekosistem Terpadu | ESPORT SUMBAR",
  description:
    "Kelola permintaan gabung roster, undangan tim, afiliasi komunitas, kemitraan venue, dan hak pengurus organisasi di ESPORT SUMBAR.",
};

export default async function MyEcosystemPage() {
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();

  if (!authData?.user) {
    redirect("/login?redirectTo=/me/ecosystem");
  }

  return (
    <div className="min-h-screen bg-[#05051A] text-[#F5F7FF] flex flex-col">
      <Navbar />
      <main className="flex-1 pb-24 lg:pb-12">
        <Suspense
          fallback={
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center text-sm text-[#8E97B4]">
              Memuat Pusat Ekosistem...
            </div>
          }
        >
          <EcosystemHubClient />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
