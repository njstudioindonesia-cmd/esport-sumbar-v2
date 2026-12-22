"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, Network, Newspaper, User } from "lucide-react";

interface MobileBottomNavProps {
  isAuthenticated?: boolean;
}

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
      href: isAuthenticated ? "/me/ecosystem" : "/register",
      label: isAuthenticated ? "Ekosistem" : "Daftar",
      icon: Network,
      match: (p: string) => p.startsWith("/me/ecosystem") || p.startsWith("/register"),
    },
    {
      href: "/news",
      label: "Berita",
      icon: Newspaper,
      match: (p: string) => p.startsWith("/news"),
    },
    {
      href: isAuthenticated ? "/me/cards" : "/login",
      label: isAuthenticated ? "Profil" : "Masuk",
      icon: User,
      match: (p: string) =>
        p.startsWith("/me/cards") ||
        p.startsWith("/me/settings") ||
        p.startsWith("/login"),
    },
  ];

  return (
    <nav
      aria-label="Navigasi Bawah Mobile"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0C0C26]/95 border-t border-[#242456] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-16 max-w-xl mx-auto px-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.match(pathname);
          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors ${
                active ? "text-[#FF4D79]" : "text-[#8E97B4] hover:text-white"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="leading-none">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
