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
import { MarawaTopRule } from "@/components/motion/EditorialMotion";
import { createClient } from "@/lib/supabase/client";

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

  const secondaryMenuGroups = [
    ...(!currentUser
      ? [
          {
            title: "Pengelola",
            items: [
              { href: "/me/organizer", label: "Workspace EO", icon: Trophy },
              { href: "/me/ecosystem", label: "Hub Ekosistem", icon: Network },
            ],
          },
        ]
      : []),
    {
      title: "Eksplorasi & Informasi",
      items: [
        { href: "/news", label: "Berita Esport", icon: Newspaper },
        { href: "/regions", label: "19 Wilayah Sumbar", icon: MapPin },
        { href: "/verify", label: "Cek ESPORT ID", icon: ShieldCheck },
        { href: "/rating-rules", label: "Aturan Rating ESBR", icon: BookOpen },
        { href: "/how-it-works", label: "Alur Pendaftaran", icon: Compass },
      ],
    },
  ];

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full select-none pt-[env(safe-area-inset-top)] transition-colors duration-200 bg-[#0B0C10]/90 lg:bg-[#0B0C10]/85 backdrop-blur-xl border-b ${
          isScrolled ? "border-white/[0.11]" : "border-white/[0.07]"
        }`}
      >
        {/* Signature 3px Ranah Minang Marawa Heritage Top Line */}
        <MarawaTopRule />

        <div className="max-w-7xl mx-auto h-14 lg:h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Left: Brand Lockup */}
          <div className="flex items-center shrink-0">
            <BrandLogo variant="responsive" size="md" priority={true} />
          </div>

          {/* Center: Understated Editorial Navigation Links (Desktop) */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden lg:flex items-center h-full gap-8"
          >
            {navLinks.map((link) => {
              const isActive =
                link.href === "/"
                  ? pathname === "/"
                  : link.href === "/explore"
                  ? pathname.startsWith("/explore") ||
                    pathname.startsWith("/regions") ||
                    pathname.startsWith("/players") ||
                    pathname.startsWith("/teams") ||
                    pathname.startsWith("/coaches") ||
                    pathname.startsWith("/communities") ||
                    pathname.startsWith("/venues") ||
                    pathname.startsWith("/campuses") ||
                    pathname.startsWith("/schools")
                  : pathname.startsWith(link.href) ||
                    (link.href === "/leaderboard" && pathname.startsWith("/rating-rules"));

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`group relative h-full inline-flex items-center text-[13.5px] font-semibold tracking-[0.015em] transition-colors ${
                    isActive
                      ? "text-[#F7F6F2]"
                      : "text-[#A8ABB6] hover:text-[#F7F6F2]"
                  }`}
                >
                  <span>{link.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0 left-0 right-0 h-[2px] rounded-full transition-opacity duration-200 ${
                      isActive
                        ? "bg-[#D91147] opacity-100"
                        : "bg-white/30 opacity-0 group-hover:opacity-100"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Right: Understated Architectural Controls (Desktop) */}
          <div className="hidden lg:flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsCommandOpen(true)}
              className="w-10 h-10 rounded-lg text-[#A8ABB6] hover:text-[#F7F6F2] hover:bg-white/[0.06] active:scale-95 flex items-center justify-center transition-all cursor-pointer"
              aria-label="Cari profil, tim, turnamen, atau berita (Ctrl+K)"
              title="Pencarian Cepat (Ctrl+K)"
            >
              <Search className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>

            {currentUser ? (
              <div className="flex items-center gap-2 pl-2 border-l border-white/[0.1]">
                <NotificationPanel />
                <UserProfileDropdown />
              </div>
            ) : (
              <div className="flex items-center gap-2 pl-1">
                <Link
                  href="/login"
                  className="min-h-[38px] px-3.5 rounded-lg text-[13px] font-semibold text-[#A8ABB6] hover:text-[#F7F6F2] hover:bg-white/[0.06] inline-flex items-center gap-1.5 transition-colors active:scale-[0.98]"
                >
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Masuk</span>
                </Link>
                <Link
                  href="/register"
                  className="min-h-[38px] px-4 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-[13px] font-bold tracking-[0.01em] inline-flex items-center transition-colors active:scale-[0.98]"
                >
                  <span>Buat ESPORT ID</span>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Right Controls (44px native app touch targets) */}
          <div className="flex lg:hidden items-center gap-1">
            <button
              type="button"
              onClick={() => setIsCommandOpen(true)}
              aria-label="Cari profil atau turnamen"
              className="w-11 h-11 rounded-xl text-[#A8ABB6] hover:text-[#F7F6F2] hover:bg-white/[0.06] active:scale-95 flex items-center justify-center transition-all cursor-pointer"
            >
              <Search className="w-[19px] h-[19px]" aria-hidden="true" />
            </button>

            {currentUser && <NotificationPanel />}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu lainnya"}
              aria-expanded={mobileMenuOpen}
              className="w-11 h-11 rounded-xl text-[#F7F6F2] hover:bg-white/[0.06] active:scale-95 flex items-center justify-center transition-all cursor-pointer"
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

      {/* Mobile Native-App Slide-Over Sheet Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Menu Navigasi Tambahan"
        >
          {/* Dimmed backdrop */}
          <div
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          {/* Right-anchored mobile app sheet */}
          <div className="relative z-10 w-full max-w-[360px] h-full bg-[#0B0C10]/98 backdrop-blur-2xl border-l border-white/[0.08] flex flex-col pt-[env(safe-area-inset-top)] pb-[calc(env(safe-area-inset-bottom)+1.25rem)] overflow-y-auto">
            <div className="h-14 px-4 border-b border-white/[0.08] flex items-center justify-between shrink-0">
              <BrandLogo variant="responsive" size="md" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="w-11 h-11 rounded-xl text-[#F7F6F2] hover:bg-white/[0.08] active:scale-95 flex items-center justify-center transition-all cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 px-4 py-4 flex flex-col gap-5">
              {currentUser && (
                <UserProfileDropdown
                  isMobileDrawer={true}
                  onClose={() => setMobileMenuOpen(false)}
                />
              )}

              {secondaryMenuGroups.map((group) => (
                <div key={group.title} className="flex flex-col gap-2">
                  <span className="px-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B8F9C]">
                    {group.title}
                  </span>
                  <div className="rounded-2xl bg-[#13151C] border border-white/[0.07] divide-y divide-white/[0.06] overflow-hidden">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isRowActive = pathname.startsWith(item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`min-h-[48px] px-3.5 py-2.5 flex items-center justify-between text-[14px] font-semibold transition-colors active:bg-white/[0.08] ${
                            isRowActive
                              ? "text-[#F7F6F2] bg-white/[0.05]"
                              : "text-[#F7F6F2] hover:bg-white/[0.04]"
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <span className="w-8 h-8 rounded-lg bg-white/[0.05] flex items-center justify-center shrink-0">
                              <Icon
                                className={`w-4 h-4 ${
                                  isRowActive ? "text-[#FF4D79]" : "text-[#D8A93A]"
                                }`}
                                aria-hidden="true"
                              />
                            </span>
                            <span className="truncate">{item.label}</span>
                          </span>
                          <ChevronRight
                            className="w-4 h-4 text-[#8B8F9C] shrink-0"
                            aria-hidden="true"
                          />
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {!currentUser && (
              <div className="mt-auto px-4 pt-4 border-t border-white/[0.08] flex flex-col gap-2.5 shrink-0">
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-v5-primary w-full text-sm"
                >
                  Buat ESPORT ID
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-v5-outline-dark w-full text-sm"
                >
                  Masuk
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      <CommandPalette isOpen={isCommandOpen} onClose={() => setIsCommandOpen(false)} />
      <MobileBottomNav isAuthenticated={Boolean(currentUser)} />
    </>
  );
}
