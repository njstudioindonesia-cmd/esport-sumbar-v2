"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  X,
  Compass,
  Newspaper,
  Trophy,
  BarChart3,
  LogIn,
  LogOut,
  Search,
  Network,
  ShieldCheck,
  ChevronRight,
  MapPin,
  BookOpen,
  Monitor,
  CalendarCheck,
  CreditCard,
  Edit3,
} from "lucide-react";
import { BrandLogo } from "@/components/brand";
import { CommandPalette } from "@/components/shared/CommandPalette";
import { UserProfileDropdown } from "@/components/layout/UserProfileDropdown";
import { NotificationPanel } from "@/components/layout/NotificationPanel";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { MarawaTopRule } from "@/components/motion/EditorialMotion";
import { createClient } from "@/lib/supabase/client";
import { signOutAction } from "@/app/actions/auth";

/**
 * ESPORT SUMBAR V5 Editorial Top Navigation
 * Faithfully modeled on ref_v5_editorial_home_and_flow_1797943327449.jpg:
 * - Crowned by a razor-thin 3px Marawa tri-tone heritage stripe
 * - Borderless architectural links with crisp Crimson bottom indicator (zero box-in-box tracks)
 * - Backdrop blur dose-capped strictly to scrolled sticky state
 */
export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string } | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  const handleMobileSignOut = async () => {
    setMobileMenuOpen(false);
    try {
      await signOutAction();
      router.push("/login");
      router.refresh();
    } catch {
      router.push("/login");
    }
  };

  const navLinks = [
    { href: "/", label: "Beranda" },
    { href: "/explore", label: "Jelajah", icon: Compass },
    { href: "/tournaments", label: "Turnamen", icon: Trophy },
    { href: "/leaderboard", label: "Peringkat", icon: BarChart3 },
    { href: "/news", label: "Berita", icon: Newspaper },
  ];

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 14);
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
      if (e.key === "Escape" && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    const supabase = createClient();
    // Instant 0ms local session read for UI chrome (zero remote Auth HTTP RTT on every public page mount!)
    supabase.auth.getSession().then(({ data }) => {
      if (data?.session?.user) {
        setCurrentUser({
          id: data.session.user.id,
          email: data.session.user.email || "",
        });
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
      <header
        className={`sticky top-0 z-40 w-full select-none transition-colors duration-200 border-b ${
          isScrolled
            ? "bg-[#0B0C10]/90 backdrop-blur-md border-white/12"
            : "bg-[#0B0C10] border-white/[0.08]"
        }`}
      >
        {/* Signature 3px Ranah Minang Marawa Heritage Top Line */}
        <MarawaTopRule />

        <div className="max-w-7xl mx-auto h-16 lg:h-[68px] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Left: Brand Lockup */}
          <div className="flex items-center shrink-0">
            <BrandLogo variant="responsive" size="md" priority={true} />
          </div>

          {/* Center: Clean Borderless Editorial Navigation Links (Desktop) */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden lg:flex items-center h-full gap-7"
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
                  className={`relative h-full inline-flex items-center text-[13px] font-bold tracking-wide transition-colors ${
                    isActive
                      ? "text-[#F7F6F2]"
                      : "text-[#A8ABB6] hover:text-[#F7F6F2]"
                  }`}
                >
                  <span>{link.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#D91147]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Crisp Architectural Controls (Desktop) */}
          <div className="hidden lg:flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsCommandOpen(true)}
              className="w-10 h-10 rounded-lg text-[#A8ABB6] hover:text-[#F7F6F2] hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Cari profil, tim, turnamen, atau berita (Ctrl+K)"
              title="Pencarian Cepat (Ctrl+K)"
            >
              <Search className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>

            {currentUser ? (
              <div className="flex items-center gap-2 pl-1 border-l border-white/12">
                <NotificationPanel />
                <UserProfileDropdown />
              </div>
            ) : (
              <>
                <Link
                  href="/register"
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-extrabold tracking-wide inline-flex items-center transition-colors active:scale-[0.985]"
                >
                  <span>Buat ESPORT ID</span>
                </Link>
                <Link
                  href="/login"
                  className="min-h-[40px] px-3.5 py-2 rounded-lg border border-white/20 hover:border-white hover:bg-white hover:text-[#0B0C10] text-xs font-bold text-[#F7F6F2] inline-flex items-center gap-1.5 transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Masuk</span>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Right Controls */}
          <div className="flex lg:hidden items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsCommandOpen(true)}
              aria-label="Cari profil atau turnamen"
              className="w-11 h-11 rounded-lg text-[#A8ABB6] hover:text-white flex items-center justify-center cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>

            {currentUser && <NotificationPanel />}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu lainnya"}
              aria-expanded={mobileMenuOpen}
              className="w-11 h-11 rounded-lg text-white hover:bg-white/[0.06] flex items-center justify-center cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Secondary Editorial Drawer (Borderless Hairline List) */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#0B0C10]/96 backdrop-blur-md flex flex-col pt-4 px-5 pb-28 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Menu Navigasi Tambahan"
        >
          <div className="flex items-center justify-between pb-4 border-b border-white/12">
            <BrandLogo variant="responsive" size="md" />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Tutup menu"
              className="w-11 h-11 rounded-lg text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-col divide-y divide-white/10 py-3">
            {[
              ...(currentUser
                ? [
                    { href: "/me/card", label: "Profil & Kartu Saya", icon: CreditCard },
                    { href: "/me/edit", label: "Edit Profil & Sampul", icon: Edit3 },
                    { href: "/me/bookings", label: "Riwayat Booking Saya", icon: CalendarCheck },
                    { href: "/me/venue", label: "Kelola Booking Venue", icon: Monitor },
                  ]
                : []),
              { href: "/me/organizer", label: "Workspace Event Organizer", icon: Trophy },
              { href: "/me/ecosystem", label: "Hub Ekosistem & Co-Manager", icon: Network },
              { href: "/rating-rules", label: "Ketentuan & Formula Rating ESBR", icon: BookOpen },
              { href: "/verify", label: "Cek Keaslian ESPORT ID (QR)", icon: ShieldCheck },
              { href: "/regions", label: "19 Wilayah Sumatera Barat", icon: MapPin },
              { href: "/how-it-works", label: "Alur Pendaftaran 4 Tahap", icon: Compass },
              { href: "/news", label: "Warta & Liputan Esport", icon: Newspaper },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[52px] py-3 text-sm font-semibold text-[#F7F6F2] hover:text-[#D8A93A] flex items-center justify-between transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 text-[#D8A93A]" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#A8ABB6]" aria-hidden="true" />
                </Link>
              );
            })}
          </div>

          <div className="mt-auto pt-5 border-t border-white/12 flex flex-col gap-3">
            {currentUser ? (
              <button
                type="button"
                onClick={handleMobileSignOut}
                className="min-h-[46px] w-full px-4 py-2.5 rounded-lg border border-[#FF6B63]/35 bg-[#D92D20]/10 hover:bg-[#D92D20]/20 text-sm font-bold text-[#FF6B63] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Keluar Akun</span>
              </button>
            ) : (
              <>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-v5-primary w-full text-sm"
                >
                  Buat ESPORT ID Gratis
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-v5-outline-dark w-full text-sm"
                >
                  Masuk Akun
                </Link>
              </>
            )}
          </div>
        </div>
      )}

      <CommandPalette isOpen={isCommandOpen} onClose={() => setIsCommandOpen(false)} />
      <MobileBottomNav isAuthenticated={Boolean(currentUser)} />
    </>
  );
}
