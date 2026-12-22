"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  Compass,
  Newspaper,
  MapPin,
  Info,
  LogIn,
  UserPlus,
  Search,
  Network,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";
import { BrandLogo, BrandBar } from "@/components/brand";
import { CommandPalette } from "@/components/shared/CommandPalette";
import { UserProfileDropdown } from "@/components/layout/UserProfileDropdown";
import { NotificationPanel } from "@/components/layout/NotificationPanel";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { createClient } from "@/lib/supabase/client";

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string } | null>(null);
  const pathname = usePathname();

  const navLinks = [
    { href: "/", label: "Beranda" },
    { href: "/explore", label: "Jelajah", icon: Compass },
    ...(currentUser ? [{ href: "/me/ecosystem", label: "Ekosistem", icon: Network }] : []),
    { href: "/news", label: "Berita", icon: Newspaper },
    { href: "/regions", label: "Daerah", icon: MapPin },
    { href: "/about", label: "Tentang", icon: Info },
  ];

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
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
      <header className="sticky top-0 z-40 w-full select-none">
        <BrandBar glow={false} />

        <div
          className={`w-full h-14 lg:h-16 transition-colors duration-200 border-b flex items-center ${
            isScrolled
              ? "bg-[#0C0C26]/95 border-[#242456] shadow-lg shadow-black/40"
              : "bg-[#05051A]/95 border-[#242456]/70"
          }`}
        >
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            {/* Brand Logo */}
            <div className="flex items-center shrink-0">
              <BrandLogo variant="responsive" size="md" priority={true} />
            </div>

            {/* Desktop Navigation */}
            <nav aria-label="Navigasi Utama" className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => {
                const isActive =
                  link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center ${
                      isActive
                        ? "bg-[#14143A] text-white border border-[#242456]"
                        : "text-[#C8CEEA] hover:text-white hover:bg-[#14143A]/60"
                    }`}
                  >
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Desktop Right Actions */}
            <div className="hidden lg:flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsCommandOpen(true)}
                className="min-h-[40px] flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-xs text-[#C8CEEA] hover:text-white transition-colors cursor-pointer"
                aria-label="Cari profil atlet, tim, atau berita (Ctrl+K)"
              >
                <Search className="w-3.5 h-3.5 text-[#FF4D79]" />
                <span>Cari...</span>
                <kbd className="px-1.5 py-0.5 rounded bg-[#0C0C26] border border-[#242456] text-[11px] font-mono text-[#8E97B4]">
                  Ctrl K
                </kbd>
              </button>

              {currentUser ? (
                <div className="flex items-center gap-2">
                  <NotificationPanel />
                  <UserProfileDropdown />
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    href="/login"
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors"
                  >
                    <LogIn className="w-3.5 h-3.5 text-[#8E97B4]" />
                    <span>Masuk</span>
                  </Link>

                  <Link
                    href="/register"
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-xs font-bold text-white inline-flex items-center gap-1.5 transition-colors"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Daftar</span>
                  </Link>
                </div>
              )}
            </div>

            {/* Mobile Header Controls */}
            <div className="flex lg:hidden items-center gap-2">
              {currentUser && <NotificationPanel />}

              <button
                type="button"
                onClick={() => setIsCommandOpen(true)}
                className="w-10 h-10 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-[#C8CEEA] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Buka pencarian"
              >
                <Search className="w-4 h-4 text-[#FF4D79]" />
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="w-10 h-10 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-[#C8CEEA] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Menu lainnya"
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? (
                  <X className="w-5 h-5 text-[#FF4D79]" />
                ) : (
                  <Menu className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Secondary Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-x-0 top-[58px] bottom-16 z-50 bg-[#05051A] px-4 py-5 flex flex-col gap-5 overflow-y-auto border-t border-[#242456]">
            {currentUser ? (
              <UserProfileDropdown
                isMobileDrawer={true}
                onClose={() => setMobileMenuOpen(false)}
              />
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#14143A] border border-[#242456] text-xs font-semibold text-white flex items-center justify-center gap-2"
                >
                  <LogIn className="w-4 h-4 text-[#8E97B4]" />
                  <span>Masuk</span>
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D91147] text-xs font-bold text-white flex items-center justify-center gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Daftar</span>
                </Link>
              </div>
            )}

            <nav aria-label="Menu Tambahan Mobile" className="flex flex-col gap-1.5">
              {[
                { href: "/regions", label: "19 Daerah Sumatera Barat", icon: MapPin },
                { href: "/games", label: "Katalog Cabang Game", icon: Compass },
                { href: "/verification-standard", label: "Standar Verifikasi Resmi", icon: ShieldCheck },
                { href: "/verify", label: "Cek Keaslian ESPORT ID", icon: Search },
                { href: "/about", label: "Tentang ESPORT SUMBAR", icon: Info },
                { href: "/faq", label: "Pertanyaan Umum (FAQ)", icon: Info },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[46px] px-4 py-3 rounded-xl bg-[#0C0C26] border border-[#242456] hover:bg-[#14143A] text-xs font-semibold text-[#C8CEEA] hover:text-white flex items-center justify-between transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 text-[#FF4D79]" />
                      {item.label}
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#8E97B4]" />
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      {/* Fixed Mobile Bottom Navigation Bar (< 1024px) */}
      <MobileBottomNav isAuthenticated={Boolean(currentUser)} />

      {/* Global Ctrl+K Command Palette */}
      <CommandPalette isOpen={isCommandOpen} onClose={() => setIsCommandOpen(false)} />
    </>
  );
}
