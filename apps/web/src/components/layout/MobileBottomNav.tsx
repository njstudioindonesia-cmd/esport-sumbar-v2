"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, Trophy, BarChart3, User } from "lucide-react";

interface MobileBottomNavProps {
  isAuthenticated?: boolean;
}

/**
 * ESPORT SUMBAR V5 Edge-Anchored Architectural Mobile Bottom Dock (< 1024px)
 * Modeled on ref_v5_pages_buttons_and_onboarding_1797943344205.jpg:
 * Clean hairline top edge, crisp top Crimson indicator bar, >= 52px tap targets, zero pill clutter.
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
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0D0E14]/96 backdrop-blur-md border-t border-white/12 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="max-w-lg mx-auto grid grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.match(pathname);
          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative min-h-[56px] flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-colors ${
                active ? "text-[#F7F6F2]" : "text-[#8B8F9C] hover:text-[#F7F6F2]"
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-3 right-3 h-[2.5px] bg-[#D91147]"
                />
              )}
              <Icon
                className={`w-[18px] h-[18px] ${active ? "text-[#D91147]" : "text-current"}`}
                aria-hidden="true"
              />
              <span className="leading-none tracking-tight">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
