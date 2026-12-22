import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Plus_Jakarta_Sans } from "next/font/google";
import { AdminShell } from "@/components/AdminShell";
import "./globals.css";

const barlowCondensed = Barlow_Condensed({
  weight: ["600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-barlow-condensed",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#0B0C10",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Admin Portal | ESPORT SUMBAR",
  description: "Portal Pengurus dan Manajemen Ekosistem Olahraga Elektronik Sumatera Barat.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={`${barlowCondensed.variable} ${plusJakartaSans.variable} dark`}>
      <body className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] font-sans antialiased">
        <AdminShell>{children}</AdminShell>
      </body>
    </html>
  );
}
