import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { StagingDemoBanner } from "@/components/layout/StagingDemoBanner";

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

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://esport-sumbar-v2.vercel.app"
).replace(/\/$/, "");

export const viewport: Viewport = {
  themeColor: "#060814",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "ESPORT SUMBAR | Pusat Data & Identitas Digital Esport Sumatera Barat",
    template: "%s | ESPORT SUMBAR",
  },
  description:
    "Platform pusat data, kartu identitas digital resmi (ESPORT ID), sistem rating ESBR, turnamen, dan ekosistem 8 bidang olahraga elektronik Sumatera Barat oleh ESPORT SUMBAR.",
  keywords: [
    "Esport Sumbar",
    "ESPORT SUMBAR",
    "Identitas Atlet Esport",
    "Kartu Digital Atlet",
    "Esports Sumatera Barat",
    "Pusat Data Esport",
    "Ekosistem Esport Sumbar",
    "Mobile Legends Sumbar",
    "PUBG Mobile Padang",
    "Free Fire Sumbar",
    "Honor of Kings Sumbar",
  ],
  authors: [{ name: "ESPORT SUMBAR", url: SITE_URL }],
  creator: "ESPORT SUMBAR",
  publisher: "ESPORT SUMBAR",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/brand/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [
      { url: "/brand/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: SITE_URL,
    siteName: "ESPORT SUMBAR",
    title: "ESPORT SUMBAR | Pusat Data & Identitas Digital Esport Sumatera Barat",
    description:
      "Platform pusat data, kartu identitas digital resmi (ESPORT ID), sistem rating ESBR, turnamen, dan ekosistem 8 bidang olahraga elektronik Sumatera Barat.",
    images: [
      {
        url: "/brand/og-image.png",
        width: 1200,
        height: 630,
        alt: "ESPORT SUMBAR - Pusat Data & Identitas Digital Esport Sumatera Barat",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ESPORT SUMBAR | Pusat Data Esport Sumatera Barat",
    description:
      "Daftar, terbitkan kartu identitas ESPORT ID, dan hubungkan profil Anda dalam ekosistem esport Sumatera Barat.",
    images: ["/brand/og-image.png"],
    creator: "@esportsumbar",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "ESPORT SUMBAR",
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "ESPORT SUMBAR",
  url: SITE_URL,
  logo: `${SITE_URL}/brand/logo-lockup-navy.png`,
  email: "halo@esportsumbar.id",
  description:
    "Platform pusat data, kartu identitas digital resmi (ESPORT ID), dan ekosistem olahraga elektronik Sumatera Barat.",
  sameAs: [
    "https://instagram.com/esportsumbar",
    "https://youtube.com/@esportsumbar",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${barlowCondensed.variable} ${plusJakartaSans.variable} dark`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </head>
      <body className="min-h-screen bg-[#060814] text-white font-sans antialiased selection:bg-[#D91147]/35 selection:text-white relative">
        <StagingDemoBanner />
        {children}
      </body>
    </html>
  );
}
