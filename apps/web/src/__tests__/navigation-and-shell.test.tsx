import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { AdminNavbar } from "@/components/admin/AdminNavbar";
import { GlassBreadcrumb } from "@/components/glass/GlassBreadcrumb";
import { FLAGS } from "@/lib/config/flags";

// Mock Supabase client
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getUser: () => Promise.resolve({ data: { user: null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
  }),
}));

// Mock Next.js navigation hooks
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

describe("Kerangka Aplikasi dan Navigasi V3 (Bagian 6)", () => {
  describe("1. Navbar (Dynamic Floating Hotbar)", () => {
    it("harus merender navigasi utama V4 lengkap", () => {
      const html = renderToString(<Navbar />);
      expect(html).toContain('aria-label="Navigasi Utama"');
      expect(html).toContain("Beranda");
      expect(html).toContain("Jelajah");
      expect(html).toContain("Turnamen");
      expect(html).toContain("Peringkat");
      expect(html).toContain("Berita");
    });

    it("harus menyertakan pintasan pencarian CommandPalette (Ctrl+K)", () => {
      const html = renderToString(<Navbar />);
      expect(html).toContain("Ctrl+K");
      expect(html).toContain('aria-label="Cari profil, tim, turnamen, atau berita (Ctrl+K)"');
    });

    it("harus merender tombol Masuk dan Buat ESPORT ID saat pengguna berstatus tamu", () => {
      const html = renderToString(<Navbar />);
      expect(html).toContain("Masuk");
      expect(html).toContain("Buat ESPORT ID");
    });
  });

  describe("2. Footer (Minimalist Icon & Navigasi Ekosistem)", () => {
    it("harus merender 3 kolom navigasi bersih (Ekosistem, Informasi, Legal & Privasi)", () => {
      const html = renderToString(<Footer />);
      expect(html).toContain("Ekosistem");
      expect(html).toContain("Informasi");
      expect(html).toContain("Legal &amp; Privasi");
      expect(html).toContain("Jelajah 8 Entitas");
      expect(html).toContain("Atlet / Pemain");
      expect(html).toContain("Tim Esport");
      expect(html).toContain("Papan Peringkat OVR");
      expect(html).toContain("19 Wilayah Sumbar");
    });

    it("harus merender tombol ikon Instagram, WhatsApp, dan Email resmi tanpa tautan YouTube atau email lama", () => {
      const html = renderToString(<Footer />);
      expect(html).not.toContain("Efek Visual Liquid Glass");
      expect(html).not.toContain("halo@esportsumbar.id");
      expect(html).not.toContain("privasi@esportsumbar.id");
      expect(html).not.toContain("youtube.com");
      expect(html).not.toContain("YouTube");
      expect(html).toContain("https://instagram.com/esport.sumbar");
      expect(html).toContain("@esport.sumbar");
      expect(html).toContain("https://wa.me/6289514236189");
      expect(html).toContain("0895-1423-6189");
      expect(html).toContain("mailto:esportssumbar@gmail.com");
      expect(html).toContain("esportssumbar@gmail.com");
      expect(html).toContain("Cek Keaslian ESPORT ID");
    });

    it("harus menyertakan tautan regulasi dan legal", () => {
      const html = renderToString(<Footer />);
      expect(html).toContain("Standar Verifikasi");
      expect(html).toContain("Kebijakan Konten");
      expect(html).toContain("Kebijakan Privasi");
      expect(html).toContain("Syarat &amp; Ketentuan");
      expect(html).toContain("2026 ESPORT SUMBAR");
    });
  });

  describe("3. GlassBreadcrumb", () => {
    it("harus merender jejak breadcrumb dengan aria-current pada item terakhir", () => {
      const html = renderToString(
        <GlassBreadcrumb
          items={[
            { label: "Direktori", href: "/explore" },
            { label: "Pemain", href: "/players" },
            { label: "Fajar Ramadhan" },
          ]}
        />
      );
      expect(html).toContain('aria-label="Breadcrumb"');
      expect(html).toContain("Direktori");
      expect(html).toContain("Pemain");
      expect(html).toContain("Fajar Ramadhan");
      expect(html).toContain('aria-current="page"');
    });
  });

  describe("4. AdminNavbar (Liquid Glass)", () => {
    it("harus merender menu navigasi admin lengkap dengan peran Admin", () => {
      const html = renderToString(<AdminNavbar />);
      expect(html).toContain("PANEL ADMIN");
      expect(html).toContain("Ringkasan");
      expect(html).toContain("Verifikasi");
      expect(html).toContain("Aturan Relasi");
      expect(html).toContain("Konten");
      expect(html).toContain("Sistem");
      expect(html).toContain("Ke Situs Publik");
    });
  });
});
