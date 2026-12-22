import React from "react";
import { describe, it, expect, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { UnifiedAuthView } from "@/components/auth/UnifiedAuthView";
import { UserShell } from "@/components/dashboard/DesktopUserShell";
import { UnifiedSettingsView } from "@/components/dashboard/UnifiedSettingsView";
import { EsportCard } from "@/components/card/EsportCard";

// Mock Next.js navigation
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
    replace: vi.fn(),
  }),
  usePathname: () => "/dashboard",
  useSearchParams: () => new URLSearchParams(),
}));

// Mock Supabase client
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getSession: () => Promise.resolve({ data: { session: null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
      getUser: () => Promise.resolve({ data: { user: null } }),
      resetPasswordForEmail: () => Promise.resolve({ error: null }),
      updateUser: () => Promise.resolve({ error: null }),
      signOut: () => Promise.resolve({ error: null }),
    },
  }),
}));

describe("Bagian 8: Autentikasi, Onboarding, dan Area Pengguna Liquid Glass 2026", () => {
  describe("8.1 Autentikasi Tunggal Responsif (UnifiedAuthView)", () => {
    it("harus merender form login dengan tata letak Editorial Dark Matte tanpa percabangan viewport", () => {
      const html = renderToString(<UnifiedAuthView initialMode="login" />);
      expect(html).toContain("Masuk");
      expect(html).toContain("Daftar Akun");
      expect(html).toContain("Masuk ke Akun Anda");
      expect(html).toContain("Alamat Email");
      expect(html).toContain("Kata Sandi");
      expect(html).toContain("Lupa Sandi?");

      // Pastikan bebas istilah terlarang
      const bannedOrgPattern = new RegExp(
        ["\\b(", ["E", "S", "I"].join(""), "|", ["Peng", "prov"].join(""), "|", ["Peng", "cab"].join(""), "|", ["P", "B", "E", "S", "I"].join(""), ")\\b"].join(""),
        "i"
      );
      expect(html).not.toMatch(bannedOrgPattern);
    });

    it("harus merender form registrasi dengan persetujuan UU PDP default tidak tercentang", () => {
      const html = renderToString(<UnifiedAuthView initialMode="register" />);
      expect(html).toContain("Daftar Akun ESPORT ID");
      expect(html).toContain("Daftar Akun Sekarang");
      expect(html).toContain("Syarat &amp; Ketentuan");
      expect(html).toContain("Kebijakan Privasi (UU PDP No. 27/2022)");
      expect(html).toContain("1 Akun Fleksibel");
      expect(html).not.toContain('type="checkbox" checked');
    });
  });

  describe("8.3 Shell Pengguna Responsif (UserShell)", () => {
    it("harus merender navigasi terpadu V3 untuk desktop dan mobile drawer", () => {
      const html = renderToString(
        <UserShell breadcrumb="Ringkasan">
          <div data-testid="dashboard-content">Konten Dashboard</div>
        </UserShell>
      );

      expect(html).toContain("Ringkasan");
      expect(html).toContain("Kartu Saya");
      expect(html).toContain("Edit Profil");
      expect(html).toContain("Kartu Digital");
      expect(html).toContain("Verifikasi");
      expect(html).toContain("Ekosistem");
      expect(html).toContain("Notifikasi");
      expect(html).toContain("Privasi Data");
      expect(html).toContain("Pengaturan");
      expect(html).toContain("Konten Dashboard");

      // Pastikan tidak ada rute usang
      expect(html).not.toContain("/admin/province");
      expect(html).not.toContain("/admin/region");
    });
  });

  describe("8.3 Pengaturan Efek Visual Liquid Glass (UnifiedSettingsView)", () => {
    it("harus menyediakan pemilih mode kualitas (Penuh, Standar, Hemat) dan form sandi tenang", () => {
      const html = renderToString(<UnifiedSettingsView />);
      expect(html).toContain("Pengaturan Akun &amp; Preferensi");
      expect(html).toContain("Efek Visual Liquid Glass");
      expect(html).toContain("Penuh (60 FPS)");
      expect(html).toContain("Standar (Optimal)");
      expect(html).toContain("Hemat (Ringan)");
      expect(html).toContain("Ubah Kata Sandi");
      expect(html).toContain("Saluran Notifikasi");
      expect(html).toContain("Zona Bahaya Akun");
      expect(html).toContain("Hapus Akun Permanen");
    });
  });

  describe("8.4 Kartu Identitas Digital & Frame Rarity (EsportCard)", () => {
    it("harus merender kartu digital dengan tier rarity dan lencana verifikasi terpisah", () => {
      const card = {
        type: "player" as const,
        rarity: "contender" as const,
        verification: "verified" as const,
        data: {
          displayName: "Atlet Terdaftar",
          ign: "ATLET_SUMBAR",
          role: "Athlete",
          game: "Esport Sumbar",
          region: { name: "Sumatera Barat", code: "SB" },
          esportId: "ESB-SB-PL-100001",
        },
      };
      const html = renderToString(
        <EsportCard
          type={card.type}
          rarity={card.rarity}
          verification={card.verification}
          data={card.data}
          size="md"
        />
      );

      expect(html).toContain("ESPORT SUMBAR");
      expect(html).toContain(card.data.displayName);
      const bannedClaimsPattern = new RegExp(
        ["\\b(", "kepatuhan\\s+UU\\s+PDP", "|", "patuh\\s+100%", "|", ["ber", "daulat"].join(""), ")\\b"].join(""),
        "i"
      );
      expect(html).not.toMatch(bannedClaimsPattern);
    });
  });
});
