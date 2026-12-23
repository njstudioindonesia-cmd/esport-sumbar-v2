import React from "react";
import type { Metadata } from "next";
import { BRAND_CONTACT } from "@/lib/config/brand-contact";

export const metadata: Metadata = {
  title: "Hubungi Kami",
  description: `Hubungi tim resmi ESPORT SUMBAR melalui email ${BRAND_CONTACT.email}, WhatsApp ${BRAND_CONTACT.whatsappDisplay}, atau Instagram ${BRAND_CONTACT.instagramHandle} untuk bantuan akun, verifikasi, kemitraan EO, dan hak data UU PDP.`,
  alternates: {
    canonical: "/contact",
  },
  openGraph: {
    title: "Hubungi Tim ESPORT SUMBAR",
    description: `Layanan resmi ESPORT SUMBAR melalui email ${BRAND_CONTACT.email}, WhatsApp ${BRAND_CONTACT.whatsappDisplay}, dan Instagram ${BRAND_CONTACT.instagramHandle}.`,
    url: "/contact",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Hubungi Tim ESPORT SUMBAR",
    description: `Hubungi layanan resmi ESPORT SUMBAR melalui email, WhatsApp, atau Instagram ${BRAND_CONTACT.instagramHandle}.`,
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
