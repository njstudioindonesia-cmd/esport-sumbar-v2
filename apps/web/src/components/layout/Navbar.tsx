"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  Compass,
  Newspaper,
  Trophy,
  BarChart3,
  LogIn,
  PlusCircle,
  Search,
  Network,
  ShieldCheck,
  ChevronRight,
  MapPin,
  BookOpen,
} from "lucide-react";
import { BrandLogo } from "@/components/brand";
import { CommandPalette } from "@/components/shared/CommandPalette";
import { UserProfileDropdown } from "@/components/layout/UserProfileDropdown";
import { NotificationPanel } from "@/components/layout/NotificationPanel";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { createClient } from "@/lib/supabase/client";

/**
 * Dynamic Floating Frosted Capsule Top Hotbar
 * Faithfully modeled on ref_v4_fresh_arena_ui_and_docks_1797939534198.jpg
 */
export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string } | null>(null);
  const pathname = usePathname();

  const navLinks = [
    { href: "/", label: "Beranda" },
    { href: "/explore", label: "Jelajah", icon: Compass },
    { href: "/tournaments", label: "Turnamen", icon: Trophy },
    { href: "/leaderboard", label: "Peringkat", icon: BarChart3 },
    { href: "/news", label: "Berita", icon: Newspaper },
  ];

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) {
        setCurrentUser({ id: data.user.id, email: data.user.email || "" });
      } else {
        setCurrentUser(null);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setCurrentUser({ id: session.user.id, email: session.user.email || "" });
      } else {
        setCurrentUser(null);
      }
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 w-full select-none pt-2.5 px-3 sm:px-5 lg:px-6 pointer-events-none">
        <div
          className={`pointer-events-auto max-w-7xl mx-auto h-14 lg:h-[62px] px-3.5 sm:px-5 rounded-2xl transition-all duration-300 flex items-center justify-between gap-3 backdrop-blur-xl ${
            isScrolled
              ? "bg-[#0A0E22]/90 border border-white/[0.14] shadow-[0_14px_40px_rgba(0,0,0,0.58)]"
              : "bg-[#0B0F24]/78 border border-white/[0.10] shadow-[0_8px_28px_rgba(0,0,0,0.35)]"
          }`}
        >
          {/* Left: Brand Lockup */}
          <div className="flex items-center shrink-0">
            <BrandLogo variant="responsive" size="md" priority={true} />
          </div>

          {/* Center: Floating Pill Navigation Track (Desktop) */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden lg:flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.08]"
          >
            {navLinks.map((link) => {
              const isActive =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href) ||
                    (link.href === "/leaderboard" && pathname.startsWith("/rating-rules"));

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    isActive
                      ? "bg-gradient-to-b from-[#D91147]/30 to-[#D91147]/12 text-white border border-[#D91147]/55 shadow-[0_4px_14px_rgba(217,17,71,0.28)]"
                      : "text-[#CBD5E1] hover:text-white hover:bg-white/[0.06] border border-transparent"
                  }`}
                >
                  <span>{link.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-[1px] left-3 right-3 h-[2px] rounded-full bg-gradient-to-r from-[#FF4D79] via-[#F7D774] to-[#FF4D79]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Command Actions (Desktop) */}
          <div className="hidden lg:flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsCommandOpen(true)}
              className="w-10 h-10 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.1] text-[#CBD5E1] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Cari profil, tim, turnamen, atau berita (Ctrl+K)"
              title="Pencarian Cepat (Ctrl+K)"
            >
              <Search className="w-4 h-4" />
            </button>

            <Link
              href={currentUser ? "/me/organizer" : "/register"}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-all shadow-[0_6px_20px_rgba(217,17,71,0.35)]"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{currentUser ? "Buat Event" : "Buat Kartu"}</span>
            </Link>

            {currentUser ? (
              <div className="flex items-center gap-2">
                <NotificationPanel />
                <UserProfileDropdown />
              </div>
            ) : (
              <Link
                href="/login"
                className="min-h-[40px] px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-xs font-bold text-white inline-flex items-center gap-1.5 transition-colors"
              >
                <LogIn className="w-3.5 h-3.5 text-[#F7D774]" />
                <span>Masuk</span>
              </Link>
            )}
          </div>

          {/* Mobile Right Controls */}
          <div className="flex lg:hidden items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsCommandOpen(true)}
              aria-label="Cari profil atau turnamen"
              className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/[0.1] flex items-center justify-center text-[#CBD5E1] hover:text-white cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            {currentUser && <NotificationPanel />}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu lainnya"}
              aria-expanded={mobileMenuOpen}
              className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/[0.1] flex items-center justify-center text-white cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Secondary Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#060814]/92 backdrop-blur-xl flex flex-col pt-4 px-4 pb-28 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Menu Navigasi Tambahan"
        >
          <div className="flex items-center justify-between pb-4 border-b border-white/10">
            <BrandLogo variant="responsive" size="md" />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Tutup menu"
              className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/12 flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-col gap-2 py-5">
            {[
              { href: "/me/organizer", label: "Workspace Event Organizer (Buat Turnamen)", icon: Trophy },
              { href: "/me/ecosystem", label: "Hub Ekosistem & Co-Manager", icon: Network },
              { href: "/rating-rules", label: "Ketentuan & Formula Sistem Rating ESBR", icon: BookOpen },
              { href: "/verify", label: "Cek Keaslian Kartu (Verifikasi QR)", icon: ShieldCheck },
              { href: "/regions", label: "19 Wilayah Sumatera Barat", icon: MapPin },
              { href: "/news", label: "Berita & Warta Esport", icon: Newspaper },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[48px] px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm font-semibold text-white flex items-center justify-between"
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 text-[#F7D774]" />
                    <span>{item.label}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#94A3B8]" />
                </Link>
              );
            })}
          </div>

          <div className="mt-auto flex flex-col gap-2.5 pt-4 border-t border-white/10">
            {currentUser ? (
              <Link
                href="/me/organizer/tournaments/new"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[48px] rounded-xl bg-[#D91147] text-white text-sm font-extrabold flex items-center justify-center gap-2"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Buat Turnamen Baru</span>
              </Link>
            ) : (
              <>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[48px] rounded-xl bg-[#D91147] text-white text-sm font-extrabold flex items-center justify-center gap-2"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Daftar &amp; Buat Kartu ESPORT ID</span>
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[48px] rounded-xl bg-white/[0.06] border border-white/15 text-white text-sm font-bold flex items-center justify-center gap-2"
                >
                  <LogIn className="w-4 h-4 text-[#F7D774]" />
                  <span>Masuk Akun</span>
                </Link>
              </>
            )}
          </div>
        </div>
      )}

      <MobileBottomNav isAuthenticated={Boolean(currentUser)} />
      <CommandPalette isOpen={isCommandOpen} onClose={() => setIsCommandOpen(false)} />
    </>
  );
}
