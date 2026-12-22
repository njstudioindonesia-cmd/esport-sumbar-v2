"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { AdminSidebarContent, useInsideAdminShell } from "@/components/AdminShell";

/**
 * AdminNavbar renders automatically as part of the persistent AdminShell in layout.tsx.
 * When rendered inside a page wrapped by AdminShell, it returns null so the sidebar never
 * unmounts/remounts during navigation. When rendered standalone (e.g. in unit tests),
 * it renders the full Ranah Minang Editorial Command sidebar.
 */
export function AdminNavbar() {
  const insideShell = useInsideAdminShell();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (insideShell || pathname === "/login") {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Buka menu navigasi admin"
        className="lg:hidden fixed top-4 left-4 z-40 w-10 h-10 rounded-lg bg-[#14161D] border border-white/[0.12] text-[#F7F6F2] flex items-center justify-center cursor-pointer"
      >
        <Menu className="w-5 h-5" aria-hidden="true" />
      </button>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#0B0C10]/80 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[264px] max-w-[85vw] min-h-screen bg-[#0F1117] border-r border-white/[0.08] flex flex-col">
            <AdminSidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <aside className="hidden lg:flex w-[252px] min-h-screen bg-[#0F1117] border-r border-white/[0.08] flex-col shrink-0">
        <AdminSidebarContent />
      </aside>
    </>
  );
}
