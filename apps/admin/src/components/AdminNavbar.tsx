"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ShieldCheck,
  Users,
  Gamepad2,
  Flag,
  History,
  Settings,
  Activity,
  Network,
  FileText,
  MapPin,
  Trophy,
  Sliders,
  Megaphone,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { Button } from "@esport-sumbar/ui";
import { adminSignOutAction } from "@/app/actions/auth";

const NAV_LINKS = [
  { href: "/", label: "Ringkasan", icon: LayoutDashboard, exact: true },
  { href: "/verification", label: "Verifikasi", icon: ShieldCheck },
  { href: "/tournaments", label: "Turnamen & Rating", icon: Trophy },
  { href: "/users", label: "Pengguna", icon: Users },
  { href: "/news", label: "Berita", icon: FileText },
  { href: "/ads", label: "Iklan & Insights", icon: Megaphone },
  { href: "/content", label: "CMS & Banner", icon: Sliders },
  { href: "/games", label: "Katalog Game", icon: Gamepad2 },
  { href: "/regions", label: "Daerah", icon: MapPin },
  { href: "/relation-rules", label: "Aturan Relasi", icon: Network },
  { href: "/achievements", label: "Prestasi", icon: Trophy },
  { href: "/reports", label: "Laporan UGC", icon: Flag },
  { href: "/audit", label: "Audit Log", icon: History },
  { href: "/system", label: "Status Sistem", icon: Activity },
  { href: "/settings", label: "Pengaturan", icon: Settings },
];

export function AdminNavbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (pathname === "/login") {
    return null;
  }

  const handleSignOut = () => {
    startTransition(async () => {
      await adminSignOutAction();
    });
  };

  const renderSidebarBody = (onNavigate?: () => void) => (
    <>
      <div className="flex items-center justify-between gap-3 px-3 py-4 border-b border-white/[0.08] mb-4">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-lg bg-[#D60F44] text-white flex items-center justify-center font-black text-sm shrink-0">
            ES
          </span>
          <div className="flex flex-col">
            <span className="font-extrabold text-sm tracking-tight text-white">
              ESPORT SUMBAR
            </span>
            <span className="text-xs font-mono text-[#D4AF37] font-semibold">
              PORTAL ADMIN
            </span>
          </div>
        </div>
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Tutup menu navigasi"
            className="lg:hidden p-2 rounded-lg text-[#B8B9C7] hover:text-white hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav aria-label="Navigasi Portal Admin" className="flex-1 flex flex-col gap-1 overflow-y-auto">
        {NAV_LINKS.map((link) => {
          const isActive = link.exact
            ? pathname === link.href
            : pathname.startsWith(link.href);
          const Icon = link.icon;

          return (
            <Link
              key={link.href}
              href={link.href}
              onClick={onNavigate}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                isActive
                  ? "bg-[#14143A] text-white font-bold border border-white/10"
                  : "text-[#B8B9C7] hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${isActive ? "text-[#FF4D7D]" : "text-[#8E92AD]"}`}
                aria-hidden="true"
              />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="pt-4 border-t border-white/[0.08] flex flex-col gap-3">
        <div className="flex flex-col px-3">
          <span className="text-xs font-semibold text-white">Administrator</span>
          <span className="text-xs text-[#8E92AD] font-mono">Sesi Host-Only</span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isPending}
          onClick={handleSignOut}
          className="w-full justify-start text-[#F87171] hover:bg-[#F87171]/10 cursor-pointer"
          leftIcon={<LogOut className="w-3.5 h-3.5" aria-hidden="true" />}
        >
          {isPending ? "Keluar..." : "Keluar"}
        </Button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile Top Bar Toggle */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Buka menu navigasi admin"
        className="lg:hidden fixed top-4 left-4 z-40 w-11 h-11 rounded-lg bg-[#0C0C26] border border-white/[0.12] text-white flex items-center justify-center cursor-pointer"
      >
        <Menu className="w-5 h-5" aria-hidden="true" />
      </button>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[85vw] min-h-screen bg-[#0C0C26] border-r border-white/[0.08] flex flex-col p-4">
            {renderSidebarBody(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 min-h-screen bg-[#0C0C26] border-r border-white/[0.08] flex-col p-4 shrink-0">
        {renderSidebarBody()}
      </aside>
    </>
  );
}
