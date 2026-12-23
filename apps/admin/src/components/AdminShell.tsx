"use client";

import React, { createContext, useContext, useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
  Search,
  ExternalLink,
  ArrowUpRight,
  Command,
  Sparkles,
} from "lucide-react";
import { adminSignOutAction } from "@/app/actions/auth";
import { getAdminNavBadgesAction, type AdminNavBadges } from "@/app/actions/dashboard";
import { getAdminCache, setAdminCache } from "@/lib/cache/client-cache";

export const AdminShellContext = createContext<boolean>(false);

export function useInsideAdminShell() {
  return useContext(AdminShellContext);
}

export interface AdminNavItem {
  href: string;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  exact?: boolean;
}

export interface AdminNavGroup {
  id: string;
  title: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    id: "ops",
    title: "Operasional",
    items: [
      {
        href: "/",
        label: "Ringkasan",
        shortDesc: "Metrik harian & antrean terbaru",
        icon: LayoutDashboard,
        exact: true,
      },
      {
        href: "/verification",
        label: "Verifikasi",
        shortDesc: "Persetujuan EO/Organisasi & lencana",
        icon: ShieldCheck,
      },
      {
        href: "/tournaments",
        label: "Turnamen & Event",
        shortDesc: "Buat & publish event resmi + rating ESBR",
        icon: Trophy,
      },
      {
        href: "/reports",
        label: "Laporan UGC",
        shortDesc: "Moderasi laporan komunitas",
        icon: Flag,
      },
    ],
  },
  {
    id: "ecosystem",
    title: "Ekosistem",
    items: [
      {
        href: "/users",
        label: "Pengguna",
        shortDesc: "Direktori akun & profil 8 entitas",
        icon: Users,
      },
      {
        href: "/cards",
        label: "Kartu Khusus",
        shortDesc: "Pemberian 5 kartu hologram eksklusif",
        icon: Sparkles,
      },
      {
        href: "/achievements",
        label: "Prestasi",
        shortDesc: "Validasi medali & kenaikan tier",
        icon: Trophy,
      },
      {
        href: "/games",
        label: "Katalog Game",
        shortDesc: "Cabang olahraga esport resmi",
        icon: Gamepad2,
      },
      {
        href: "/regions",
        label: "Daerah",
        shortDesc: "Statistik 19 kota/kabupaten Sumbar",
        icon: MapPin,
      },
      {
        href: "/relation-rules",
        label: "Aturan Relasi",
        shortDesc: "Kuota roster & relasi antar entitas",
        icon: Network,
      },
    ],
  },
  {
    id: "commercial",
    title: "Komersial & Konten",
    items: [
      {
        href: "/ads",
        label: "Iklan & Insights",
        shortDesc: "Iklan 3 tier, CTR, & logo sponsor",
        icon: Megaphone,
      },
      {
        href: "/news",
        label: "Berita",
        shortDesc: "Redaksi artikel & sampul warta",
        icon: FileText,
      },
      {
        href: "/content",
        label: "CMS & Banner",
        shortDesc: "Blok konten & halaman statis",
        icon: Sliders,
      },
    ],
  },
  {
    id: "governance",
    title: "Tata Kelola",
    items: [
      {
        href: "/audit",
        label: "Audit Log",
        shortDesc: "Rekaman permanen aksi admin",
        icon: History,
      },
      {
        href: "/system",
        label: "Status Sistem",
        shortDesc: "Ping database, storage, & build",
        icon: Activity,
      },
      {
        href: "/settings",
        label: "Pengaturan",
        shortDesc: "Identitas situs & mode pemeliharaan",
        icon: Settings,
      },
    ],
  },
];

const FLAT_NAV_ITEMS: AdminNavItem[] = ADMIN_NAV_GROUPS.flatMap((g) => g.items);

export function AdminSidebarContent({
  onNavigate,
  onStartNav,
  badges,
}: {
  onNavigate?: () => void;
  onStartNav?: (href: string) => void;
  badges?: AdminNavBadges;
}) {
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const handleSignOut = () => {
    startTransition(async () => {
      await adminSignOutAction();
    });
  };

  return (
    <div className="flex flex-col h-full">
      {/* Brand Masthead with Marawa Vertical Accent Spine */}
      <div className="flex items-center justify-between gap-3 px-4 py-4 border-b border-white/[0.08]">
        <Link
          href="/"
          prefetch={false}
          onClick={() => {
            onStartNav?.("/");
            onNavigate?.();
          }}
          className="flex items-center gap-3 group"
        >
          <div className="relative w-9 h-9 rounded-lg bg-[#181B24] border border-white/[0.12] flex items-center justify-center overflow-hidden shrink-0">
            <span
              aria-hidden="true"
              className="absolute left-0 top-0 bottom-0 w-[3px] flex flex-col"
            >
              <span className="flex-1 bg-[#252936]" />
              <span className="flex-1 bg-[#D91147]" />
              <span className="flex-1 bg-[#D8A93A]" />
            </span>
            <span className="font-display font-extrabold text-base tracking-wider text-[#F7F6F2] pl-0.5">
              ES
            </span>
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-display font-extrabold text-lg tracking-wide uppercase text-[#F7F6F2] group-hover:text-white transition-colors">
              ESPORT SUMBAR
            </span>
            <span className="text-[10px] font-mono font-bold tracking-[0.16em] text-[#D8A93A] mt-1">
              PORTAL ADMIN
            </span>
          </div>
        </Link>

        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Tutup menu navigasi"
            className="lg:hidden p-2 rounded-lg text-[#A8ABB6] hover:text-[#F7F6F2] hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Grouped Navigation Rail (prefetch={false} prevents 15-request middleware storm) */}
      <nav
        aria-label="Navigasi Portal Admin"
        className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-5"
      >
        {ADMIN_NAV_GROUPS.map((group) => (
          <div key={group.id} className="flex flex-col gap-1">
            <span className="px-2.5 pb-1 text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[#6E7385]">
              {group.title}
            </span>
            {group.items.map((link) => {
              const isActive = link.exact
                ? pathname === link.href
                : pathname === link.href || pathname.startsWith(`${link.href}/`);
              const Icon = link.icon;

              const badgeCount =
                link.href === "/verification"
                  ? (badges?.pendingOrgApprovals || 0) + (badges?.pendingBadgeVerifications || 0)
                  : link.href === "/tournaments"
                  ? badges?.pendingTournamentApprovals || 0
                  : link.href === "/reports"
                  ? badges?.openReports || 0
                  : 0;

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={false}
                  onClick={() => {
                    if (!isActive) onStartNav?.(link.href);
                    onNavigate?.();
                  }}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-colors duration-150 ${
                    isActive
                      ? "bg-[#1A1D27] text-[#F7F6F2] font-semibold"
                      : "text-[#A8ABB6] hover:text-[#F7F6F2] hover:bg-white/[0.04] font-medium"
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#D91147]"
                    />
                  )}
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-[#D91147]" : "text-[#7A7F91]"
                    }`}
                    aria-hidden={true}
                  />
                  <span className="truncate flex-1">{link.label}</span>
                  {badgeCount > 0 && (
                    <span
                      className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#D91147] text-white text-[10px] font-mono font-extrabold inline-flex items-center justify-center tabular-nums shrink-0"
                      title={`${badgeCount} pengajuan menunggu tindakan`}
                    >
                      {badgeCount > 99 ? "99+" : badgeCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Institutional Session Footer */}
      <div className="px-3 py-3.5 border-t border-white/[0.08] flex flex-col gap-2 bg-[#0D0F14]">
        <div className="flex items-center justify-between px-2">
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-[#F7F6F2]">Administrator</span>
            <span className="text-[11px] text-[#7A7F91] font-mono">Sesi Host-Only</span>
          </div>
          <span
            className="w-2 h-2 rounded-full bg-[#2BB673]"
            title="Sesi Administrator Aktif"
          />
        </div>
        <button
          type="button"
          disabled={isPending}
          onClick={handleSignOut}
          className="w-full h-9 px-2.5 rounded-lg text-xs font-semibold text-[#FF6B63] hover:bg-[#D92D20]/15 flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isPending ? "Keluar..." : "Keluar"}</span>
        </button>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [navigatingTo, setNavigatingTo] = useState<string | null>(null);
  const [navBadges, setNavBadges] = useState<AdminNavBadges>(
    () =>
      getAdminCache<AdminNavBadges>("admin:nav:badges") || {
        pendingOrgApprovals: 0,
        pendingBadgeVerifications: 0,
        pendingTournamentApprovals: 0,
        openReports: 0,
      }
  );

  const isLoginRoute = pathname === "/login" || pathname.startsWith("/login/");

  // Non-blocking background sync of sidebar live notification badges (cached 30s)
  useEffect(() => {
    if (isLoginRoute) return;
    const cached = getAdminCache<AdminNavBadges>("admin:nav:badges");
    if (cached) {
      setNavBadges(cached);
      return;
    }
    let cancelled = false;
    getAdminNavBadgesAction()
      .then((res) => {
        if (!cancelled && res.success) {
          setNavBadges(res.data);
          setAdminCache("admin:nav:badges", res.data);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isLoginRoute, pathname]);

  // Clear navigation progress bar once pathname updates
  useEffect(() => {
    setNavigatingTo(null);
    setMobileOpen(false);
  }, [pathname]);

  // Ctrl+K / Cmd+K quick navigation palette
  useEffect(() => {
    if (isLoginRoute) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setPaletteOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isLoginRoute]);

  const currentNav = useMemo(() => {
    return (
      FLAT_NAV_ITEMS.find((item) =>
        item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`)
      ) || FLAT_NAV_ITEMS[0]
    );
  }, [pathname]);

  const filteredPalette = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    if (!q) return FLAT_NAV_ITEMS;
    return FLAT_NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.shortDesc.toLowerCase().includes(q) ||
        item.href.toLowerCase().includes(q)
    );
  }, [paletteQuery]);

  if (isLoginRoute) {
    return <>{children}</>;
  }

  return (
    <AdminShellContext.Provider value={true}>
      <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col">
        {/* 3px Marawa Architectural Top Hairline Spine */}
        <div className="h-[3px] w-full marawa-top-stripe fixed top-0 left-0 right-0 z-50" />

        {/* Instant Top Progress Indicator during Route Switch */}
        {navigatingTo && (
          <div
            aria-hidden="true"
            className="fixed top-[3px] left-0 right-0 h-[2px] z-50 bg-white/10 overflow-hidden"
          >
            <div className="h-full w-full bg-[#D91147] admin-nav-bar" />
          </div>
        )}

        <div className="flex flex-1 pt-[3px]">
          {/* Persistent Desktop Sidebar (Never unmounts on navigation!) */}
          <aside className="hidden lg:flex w-[252px] shrink-0 bg-[#0F1117] border-r border-white/[0.08] sticky top-[3px] h-[calc(100vh-3px)] flex-col">
            <AdminSidebarContent
              onStartNav={(href) => setNavigatingTo(href)}
              badges={navBadges}
            />
          </aside>

          {/* Main Workspace Column */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Slim Sticky Command Bar */}
            <header className="sticky top-[3px] z-30 h-14 px-4 sm:px-6 lg:px-8 bg-[#0B0C10]/92 backdrop-blur-md border-b border-white/[0.08] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  aria-label="Buka menu navigasi admin"
                  className="lg:hidden w-9 h-9 rounded-lg bg-[#14161D] border border-white/[0.11] text-[#F7F6F2] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Menu className="w-4 h-4" aria-hidden="true" />
                </button>

                <div className="flex items-center gap-2 min-w-0">
                  <span className="hidden sm:inline text-[11px] font-mono uppercase tracking-[0.14em] text-[#7A7F91]">
                    Command Center
                  </span>
                  <span className="hidden sm:inline text-[#4A4E5D]">/</span>
                  <span className="font-display font-bold text-lg sm:text-xl uppercase tracking-wide text-[#F7F6F2] truncate">
                    {currentNav?.label || "Ringkasan"}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setPaletteQuery("");
                    setPaletteOpen(true);
                  }}
                  className="h-9 px-3 rounded-lg bg-[#14161D] hover:bg-[#1C1F29] border border-white/[0.10] text-xs text-[#A8ABB6] hover:text-[#F7F6F2] inline-flex items-center gap-2 transition-colors cursor-pointer"
                  aria-label="Lompat cepat ke modul admin"
                >
                  <Search className="w-3.5 h-3.5 text-[#7A7F91]" aria-hidden="true" />
                  <span className="hidden sm:inline">Lompat Modul...</span>
                  <kbd className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#0B0C10] border border-white/[0.1] text-[10px] font-mono text-[#7A7F91]">
                    <Command className="w-2.5 h-2.5" aria-hidden="true" />K
                  </kbd>
                </button>

                <a
                  href={process.env.NEXT_PUBLIC_SITE_URL || "https://esport-sumbar-v2.vercel.app"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-3 rounded-lg bg-[#14161D] hover:bg-[#1C1F29] border border-white/[0.10] text-xs font-semibold text-[#F7F6F2] inline-flex items-center gap-1.5 transition-colors"
                >
                  <span className="hidden sm:inline">Web Publik</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#D8A93A]" aria-hidden="true" />
                </a>
              </div>
            </header>

            {/* Routed Page Content */}
            <div className="flex-1 min-w-0">{children}</div>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <div
              className="fixed inset-0 bg-[#0B0C10]/80 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative z-10 w-[272px] max-w-[85vw] h-full bg-[#0F1117] border-r border-white/[0.10] flex flex-col">
              <AdminSidebarContent
                onNavigate={() => setMobileOpen(false)}
                onStartNav={(href) => setNavigatingTo(href)}
                badges={navBadges}
              />
            </aside>
          </div>
        )}

        {/* Quick Jump Command Palette (Ctrl+K) */}
        {paletteOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
            <div
              className="fixed inset-0 bg-[#0B0C10]/80 backdrop-blur-sm"
              onClick={() => setPaletteOpen(false)}
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Lompat cepat ke modul admin"
              className="relative z-10 w-full max-w-lg bg-[#14161D] border border-white/[0.14] rounded-xl shadow-2xl overflow-hidden"
            >
              <div className="flex items-center gap-2.5 px-4 py-3 border-b border-white/[0.09]">
                <Search className="w-4 h-4 text-[#D91147] shrink-0" aria-hidden="true" />
                <input
                  type="text"
                  autoFocus
                  value={paletteQuery}
                  onChange={(e) => setPaletteQuery(e.target.value)}
                  placeholder="Ketik nama modul (Verifikasi, Iklan, Berita, Pengguna...)"
                  className="flex-1 bg-transparent text-sm text-[#F7F6F2] placeholder:text-[#7A7F91] outline-none"
                />
                <button
                  type="button"
                  onClick={() => setPaletteOpen(false)}
                  className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-[#A8ABB6] hover:text-white cursor-pointer"
                >
                  ESC
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.06]">
                {filteredPalette.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#7A7F91]">
                    Modul tidak ditemukan.
                  </div>
                ) : (
                  filteredPalette.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.href}
                        type="button"
                        onClick={() => {
                          setPaletteOpen(false);
                          if (pathname !== item.href) {
                            setNavigatingTo(item.href);
                            router.push(item.href);
                          }
                        }}
                        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon className="w-4 h-4 text-[#D8A93A] shrink-0" aria-hidden={true} />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#F7F6F2] truncate">
                              {item.label}
                            </p>
                            <p className="text-xs text-[#8B8F9C] truncate">{item.shortDesc}</p>
                          </div>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-[#6E7385] shrink-0" aria-hidden="true" />
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminShellContext.Provider>
  );
}
