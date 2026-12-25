"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, Trophy, BarChart3, User } from "lucide-react";

interface MobileBottomNavProps {
  isAuthenticated?: boolean;
}

/**
 * ESPORT SUMBAR Native-App Mobile Bottom Tab Bar (< 1024px)
 * Frosted dark glass chrome, 5 balanced thumb-friendly tabs, soft active pill highlight,
 * centered crimson indicator pill (#D91147), and tactile press scale feedback.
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
        p.startsWith("/regions") ||
        p.startsWith("/games") ||
        p.startsWith("/news") ||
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
      match: (p: string) => p.startsWith("/tournaments"),
    },
    {
      href: "/leaderboard",
      label: "Rating",
      icon: BarChart3,
      match: (p: string) => p.startsWith("/leaderboard") || p.startsWith("/rating-rules"),
    },
    {
      href: isAuthenticated ? "/me/card" : "/login",
      label: isAuthenticated ? "Profil" : "Masuk",
      icon: User,
      match: (p: string) =>
        p.startsWith("/me") ||
        p.startsWith("/onboarding") ||
        p.startsWith("/login") ||
        p.startsWith("/register"),
    },
  ];

  return (
    <nav
      aria-label="Navigasi Bawah Mobile"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0B0C10]/94 backdrop-blur-2xl border-t border-white/[0.08] shadow-[0_-8px_30px_rgba(0,0,0,0.45)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="max-w-lg mx-auto grid grid-cols-5 gap-1 px-1.5 py-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.match(pathname);
          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative min-h-[58px] rounded-xl flex flex-col items-center justify-center gap-1 transition-all duration-150 active:scale-95 ${
                active
                  ? "bg-white/[0.07] text-[#F7F6F2]"
                  : "text-[#8B8F9C] hover:text-[#F7F6F2]"
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-1 left-1/2 -translate-x-1/2 w-5 h-[3px] rounded-full bg-[#D91147]"
                />
              )}
              <Icon
                className={`w-5 h-5 transition-colors ${
                  active ? "text-[#FF4D79]" : "text-current"
                }`}
                strokeWidth={active ? 2.25 : 1.85}
                aria-hidden="true"
              />
              <span
                className={`text-[10.5px] leading-none tracking-tight ${
                  active ? "font-bold text-[#F7F6F2]" : "font-medium"
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
