"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, Trophy, BarChart3, User } from "lucide-react";

interface MobileBottomNavProps {
  isAuthenticated?: boolean;
}

/**
 * Dynamic Floating Frosted Mobile Bottom Dock (< 1024px)
 * Faithfully modeled on ref_v4_fresh_arena_ui_and_docks_1797939534198.jpg
 */
export function MobileBottomNav({ isAuthenticated = false }: MobileBottomNavProps) {
  const pathname = usePathname();

  const items = [
    { href: "/", label: "Beranda", icon: Home, match: (p: string) => p === "/" },
    {
      href: "/explore",
      label: "Jelajah",
      icon: Compass,
      match: (p: string) =>
        p.startsWith("/explore") ||
        p.startsWith("/players") ||
        p.startsWith("/teams") ||
        p.startsWith("/coaches") ||
        p.startsWith("/communities") ||
        p.startsWith("/venues") ||
        p.startsWith("/campuses") ||
        p.startsWith("/schools"),
    },
    {
      href: "/tournaments",
      label: "Turnamen",
      icon: Trophy,
      match: (p: string) => p.startsWith("/tournaments") || p.startsWith("/me/organizer"),
    },
    {
      href: "/leaderboard",
      label: "Rating",
      icon: BarChart3,
      match: (p: string) => p.startsWith("/leaderboard") || p.startsWith("/rating-rules"),
    },
    {
      href: isAuthenticated ? "/me/ecosystem" : "/login",
      label: isAuthenticated ? "Profil" : "Masuk",
      icon: User,
      match: (p: string) =>
        p.startsWith("/me") && !p.startsWith("/me/organizer")
          ? true
          : p.startsWith("/login") || p.startsWith("/register"),
    },
  ];

  return (
    <nav
      aria-label="Navigasi Bawah Mobile"
      className="lg:hidden fixed bottom-3 inset-x-3 z-40 pb-[env(safe-area-inset-bottom)] pointer-events-none"
    >
      <div className="pointer-events-auto max-w-lg mx-auto rounded-2xl bg-[#0D1126]/92 backdrop-blur-xl border border-white/[0.14] shadow-[0_16px_44px_rgba(0,0,0,0.72)] p-1.5">
        <div className="grid grid-cols-5 gap-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname);
            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-all ${
                  active
                    ? "bg-gradient-to-b from-[#D91147]/28 to-[#D91147]/10 border border-[#D91147]/50 text-white shadow-[0_4px_16px_rgba(217,17,71,0.28)]"
                    : "text-[#94A3B8] hover:text-white border border-transparent"
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-[1px] left-1/2 -translate-x-1/2 w-6 h-[2.5px] rounded-full bg-gradient-to-r from-[#FF4D79] via-[#F7D774] to-[#FF4D79]"
                  />
                )}
                <Icon className={`w-4 h-4 ${active ? "text-[#FF4D79]" : "text-current"}`} />
                <span className="leading-none tracking-tight">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
