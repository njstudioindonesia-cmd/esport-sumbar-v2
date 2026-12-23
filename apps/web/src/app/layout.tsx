import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { StagingDemoBanner } from "@/components/layout/StagingDemoBanner";
import { BRAND_CONTACT } from "@/lib/config/brand-contact";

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

const SITE_URL = BRAND_CONTACT.siteUrl.replace(/\/$/, "");

export const viewport: Viewport = {
  themeColor: "#0B0C10",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "ESPORT SUMBAR | Ekosistem, Turnamen & Rating Esport Sumatera Barat",
    template: "%s | ESPORT SUMBAR",
  },
  description:
    "Platform pusat data, kartu identitas digital resmi (ESPORT ID), penyelenggaraan turnamen Event Organizer, dan sistem rating ESBR V2 untuk 8 entitas ekosistem esport di 19 kota dan kabupaten Sumatera Barat.",
  keywords: [
    "Esport Sumbar",
    "ESPORT SUMBAR",
    "ESPORT ID",
    "Ekosistem Esport Sumatera Barat",
    "Turnamen Esport Sumatera Barat",
    "Turnamen Esport Padang",
    "Rating ESBR",
    "Kartu Digital Atlet Esport",
    "Tim Esport Sumbar",
    "Event Organizer Esport Sumbar",
    "Venue Gaming Padang",
    "Warnet iCafe Sumatera Barat",
    "Mobile Legends Sumbar",
    "PUBG Mobile Padang",
    "Free Fire Sumbar",
    "Valorant Sumbar",
    "Honor of Kings Sumbar",
    "UKM Esport Kampus Sumbar",
  ],
  authors: [{ name: "ESPORT SUMBAR", url: SITE_URL }],
  creator: "ESPORT SUMBAR",
  publisher: "ESPORT SUMBAR",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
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
    title: "ESPORT SUMBAR | Ekosistem, Turnamen & Rating Esport Sumatera Barat",
    description:
      "Platform pusat data, kartu identitas digital resmi (ESPORT ID), penyelenggaraan turnamen Event Organizer, dan sistem rating ESBR V2 untuk 8 entitas ekosistem esport Sumatera Barat.",
    images: [
      {
        url: "/brand/og-image.png",
        width: 1200,
        height: 630,
        alt: "ESPORT SUMBAR - Ekosistem, Turnamen & Rating Esport Sumatera Barat",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ESPORT SUMBAR | Ekosistem, Turnamen & Rating Esport Sumatera Barat",
    description:
      "Terbitkan kartu identitas ESPORT ID, ikuti turnamen resmi, dan pantau rating ESBR V2 di 19 kota dan kabupaten Sumatera Barat.",
    images: ["/brand/og-image.png"],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "ESPORT SUMBAR",
  },
};

const structuredDataJsonLd = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: BRAND_CONTACT.name,
      url: SITE_URL,
      logo: `${SITE_URL}/brand/logo-lockup-navy.png`,
      email: BRAND_CONTACT.email,
      telephone: "+6289514236189",
      areaServed: {
        "@type": "AdministrativeArea",
        name: "Sumatera Barat, Indonesia",
      },
      contactPoint: [
        {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: BRAND_CONTACT.email,
          telephone: "+6289514236189",
          availableLanguage: ["Indonesian"],
        },
      ],
      description:
        "Platform pusat data, kartu identitas digital resmi (ESPORT ID), turnamen Event Organizer, dan sistem rating ESBR V2 untuk ekosistem olahraga elektronik Sumatera Barat.",
      sameAs: [BRAND_CONTACT.instagramUrl],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: BRAND_CONTACT.name,
      url: SITE_URL,
      inLanguage: "id-ID",
      publisher: {
        "@id": `${SITE_URL}/#organization`,
      },
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${SITE_URL}/explore?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
  ],
}).replace(/</g, "\\u003c");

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
          dangerouslySetInnerHTML={{ __html: structuredDataJsonLd }}
        />
      </head>
      <body className="min-h-screen bg-[#060814] text-white font-sans antialiased selection:bg-[#D91147]/35 selection:text-white relative">
        <StagingDemoBanner />
        {children}
      </body>
    </html>
  );
}
