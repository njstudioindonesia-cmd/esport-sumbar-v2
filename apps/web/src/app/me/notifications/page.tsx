import React from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LifecycleProgressStrip } from "@/components/journey/LifecycleProgressStrip";
import { getManagedProfilesForAccount } from "@/lib/services/managed-profiles";
import { getUserNotifications } from "@/lib/services/notifications";
import { NotificationsCenterClient } from "@/components/notifications/NotificationsCenterClient";

export const metadata: Metadata = {
  title: "Pusat Notifikasi Akun | ESPORT SUMBAR",
  description:
    "Pantau seluruh keputusan persetujuan Admin untuk EO, Venue, rating turnamen, verifikasi, dan koneksi ekosistem Anda.",
};

export default async function MyNotificationsPage() {
  await connection();
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();

  if (!authData?.user) {
    redirect("/login?redirect=/me/notifications");
  }

  let dbClient: any = supabase;
  try {
    dbClient = createAdminClient();
  } catch {
    dbClient = supabase;
  }

  const [managed, notifications] = await Promise.all([
    getManagedProfilesForAccount(authData.user.id).catch(() => []),
    getUserNotifications(authData.user.id, 60, dbClient).catch(() => []),
  ]);

  const isVerified = managed.some((p) => p.verificationStatus === "verified");
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col">
      <Navbar />
      <LifecycleProgressStrip
        hasProfile={managed.length > 0}
        isVerified={isVerified}
        tone="dark"
      />

      <main className="flex-1 flex flex-col">
        {/* Arena Obsidian Header */}
        <section className="w-full bg-[#0B0C10] border-b border-white/12">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                Kotak Masuk Resmi ESPORT SUMBAR
              </span>
              <h1 className="font-heading text-3xl sm:text-5xl font-black uppercase text-[#F7F6F2] mt-1">
                Pusat Notifikasi Akun
              </h1>
              <p className="text-xs sm:text-sm text-[#A8ABB6] mt-1.5 max-w-xl leading-relaxed">
                Status belum dibaca dan sudah dibaca tersimpan langsung ke akun Anda. Klik pesan
                persetujuan EO, Venue, atau Turnamen untuk langsung menuju workspace terkait.
              </p>
            </div>
            <div className="flex items-center gap-4 font-mono text-xs shrink-0">
              <div>
                <span className="block text-[10px] uppercase text-[#A8ABB6]">Belum Dibaca</span>
                <span className="font-heading text-2xl font-black text-[#FF4D79] tabular-nums">
                  {unreadCount}
                </span>
              </div>
              <div className="pl-4 border-l border-white/12">
                <span className="block text-[10px] uppercase text-[#A8ABB6]">Sudah Dibaca</span>
                <span className="font-heading text-2xl font-black text-[#34D399] tabular-nums">
                  {notifications.length - unreadCount}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Warm Editorial Stone Notification Ledger */}
        <section className="w-full bg-[#F3F0E8] text-[#111216] flex-1 py-8 sm:py-10 pb-24 lg:pb-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <NotificationsCenterClient initialNotifications={notifications} />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
