"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  ShieldCheck,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  AlertOctagon,
  ExternalLink,
  MapPin,
  Gamepad2,
  FileText,
  X,
  Send,
  Eye,
  Building2,
  Loader2,
  FileCheck2,
} from "lucide-react";
import { AdminNavbar } from "@/components/AdminNavbar";
import { QuietSurface } from "@esport-sumbar/ui";
import { AdminCardPreview } from "@/components/AdminCardPreview";
import {
  transitionVerificationAction,
  getVerificationBundleAction,
  getSignedEvidenceForRequestAction,
  decideOrganizationApprovalAction,
  type PendingOrganizationItem,
  type SignedEvidenceDocument,
} from "@/app/actions/verification";
import { getAdminCache, setAdminCache, invalidateAdminCache } from "@/lib/cache/client-cache";
import {
  type UnifiedCardData,
  type CardEntityType,
  type CardRarity,
  mapVerificationToCard,
} from "@esport-sumbar/contracts";

interface VerificationQueueItem {
  id: string;
  profileId: string;
  name: string;
  ign: string;
  esportId: string;
  type: string;
  game: string;
  region: string;
  regionCode: string;
  status: string;
  submittedDate: string;
  submittedAtIso: string;
  waitingHours: number;
  slaColor: "green" | "yellow" | "red";
  notes: string;
  hasPrivateEvidence?: boolean;
  documents: SignedEvidenceDocument[];
  profileData?: {
    roleName?: string;
    avatarUrl?: string | null;
    rarityTier?: string;
    bio?: string;
    attributes?: Record<string, any>;
  };
}

const REASON_TEMPLATES = {
  revision_requested: [
    "Screenshot UID game tidak jelas atau terpotong; unggah tangkapan layar penuh profil in-game.",
    "Bukti sertifikat turnamen tidak menyertakan nama atlet atau IGN yang cocok.",
    "Data domisili atau nama lengkap profil perlu diperbaiki sebelum verifikasi disetujui.",
    "Format surat rekomendasi klub belum ditandatangani oleh manajer tim.",
  ],
  rejected: [
    "Bukti akun game terindikasi milik orang lain atau menggunakan jasa joki.",
    "Berkas pengajuan tidak valid atau terdeteksi manipulasi visual / pemalsuan dokumen.",
    "Tidak memenuhi kriteria domisili atau yurisdiksi ekosistem Sumatera Barat.",
  ],
  suspended: [
    "Ditemukan laporan pelanggaran berat kode etik turnamen atau perilaku tidak sportif.",
    "Akun profil dalam penyelidikan atas sengketa kepemilikan aset / ID game.",
  ],
};

const ORG_ENTITY_LABELS: Record<string, string> = {
  organizer: "Event Organizer (EO)",
  community: "Komunitas",
  school: "Sekolah",
  campus: "Kampus",
  venue: "Venue / Warnet",
};

function mapDbRarityToCardRarity(tier?: string | null): CardRarity {
  if (tier === "legend") return "diamond";
  if (tier === "elite") return "gold";
  if (tier === "contender") return "silver";
  return "bronze";
}

function isSafeHttpsLink(url?: string | null): url is string {
  return typeof url === "string" && url.startsWith("https://");
}

export default function AdminVerificationQueuePage() {
  const [activeSection, setActiveSection] = useState<"org_approval" | "badge_queue">("org_approval");
  const [userPickedSection, setUserPickedSection] = useState(false);

  // Organization Approval State
  const [organizations, setOrganizations] = useState<PendingOrganizationItem[]>([]);
  const [orgLoading, setOrgLoading] = useState(true);
  const [orgStatusFilter, setOrgStatusFilter] = useState<"pending_approval" | "approved" | "rejected" | "all">("pending_approval");
  const [orgEntityFilter, setOrgEntityFilter] = useState<string>("all");
  const [orgSearch, setOrgSearch] = useState("");
  const [orgBusyId, setOrgBusyId] = useState<string | null>(null);
  const [rejectOrgTarget, setRejectOrgTarget] = useState<PendingOrganizationItem | null>(null);
  const [rejectOrgNotes, setRejectOrgNotes] = useState("");
  const [orgToast, setOrgToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Badge Verification Queue State
  const [queueItems, setQueueItems] = useState<VerificationQueueItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("pending");

  // Selected item for review modal
  const [selectedItem, setSelectedItem] = useState<VerificationQueueItem | null>(null);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [reviewDecision, setReviewDecision] = useState<"verified" | "revision_requested" | "rejected" | "suspended">("verified");
  const [reviewReason, setReviewReason] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const mapQueueItems = (rawItems: any[]): VerificationQueueItem[] => {
    const items = rawItems.map((q: any) => {
      const submittedTime = q.submittedDate ? new Date(q.submittedDate).getTime() : Date.now();
      const hoursAgo = Math.max(0, Math.floor((Date.now() - submittedTime) / (1000 * 60 * 60)));
      let slaColor: "green" | "yellow" | "red" = "green";
      if (hoursAgo >= 48) {
        slaColor = "red";
      } else if (hoursAgo >= 24) {
        slaColor = "yellow";
      }
      return {
        ...q,
        submittedAtIso: q.submittedDate,
        waitingHours: hoursAgo,
        slaColor,
      };
    });
    items.sort((a: any, b: any) => {
      const tA = new Date(a.submittedAtIso || 0).getTime();
      const tB = new Date(b.submittedAtIso || 0).getTime();
      return tA - tB;
    });
    return items;
  };

  const fetchAll = useCallback(async (force = false) => {
    const cacheKey = "admin:verification:bundle";
    const cached = !force
      ? getAdminCache<{ queueItems: VerificationQueueItem[]; organizations: PendingOrganizationItem[] }>(
          cacheKey
        )
      : null;

    if (cached) {
      setQueueItems(cached.queueItems);
      setOrganizations(cached.organizations);
      setIsLoading(false);
      setOrgLoading(false);
    } else {
      setIsLoading(true);
      setOrgLoading(true);
    }

    try {
      const res = await getVerificationBundleAction();
      if (res.success) {
        const mappedQueue = mapQueueItems(res.queueItems || []);
        const nextOrgs = Array.isArray(res.organizations) ? res.organizations : [];
        setQueueItems(mappedQueue);
        setOrganizations(nextOrgs);
        setAdminCache(cacheKey, { queueItems: mappedQueue, organizations: nextOrgs });
      }
    } catch (err) {
      console.warn("Failed to load verification bundle:", err);
    } finally {
      setIsLoading(false);
      setOrgLoading(false);
    }
  }, []);

  const fetchOrganizations = useCallback(async () => {
    invalidateAdminCache("admin:verification:");
    invalidateAdminCache("admin:dashboard:");
    invalidateAdminCache("admin:nav:");
    await fetchAll(true);
  }, [fetchAll]);

  const fetchQueue = useCallback(async () => {
    invalidateAdminCache("admin:verification:");
    invalidateAdminCache("admin:dashboard:");
    invalidateAdminCache("admin:nav:");
    await fetchAll(true);
  }, [fetchAll]);

  const handleOpenReviewItem = useCallback(async (item: VerificationQueueItem) => {
    setSelectedItem(item);
    setReviewDecision("verified");
    setReviewReason("");
    setAdminNotes("");
    setActionMessage(null);

    if (item.hasPrivateEvidence) {
      setIsLoadingDocs(true);
      try {
        const res = await getSignedEvidenceForRequestAction(item.id);
        if (res.success && res.documents.length > 0) {
          setSelectedItem((prev) =>
            prev && prev.id === item.id ? { ...prev, documents: res.documents } : prev
          );
        }
      } finally {
        setIsLoadingDocs(false);
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const tab = new URLSearchParams(window.location.search).get("tab");
      if (tab === "org") {
        setActiveSection("org_approval");
        setUserPickedSection(true);
      } else if (tab === "badge") {
        setActiveSection("badge_queue");
        setUserPickedSection(true);
      }
    }
    fetchAll(false);
  }, [fetchAll]);

  const pendingOrgCount = useMemo(
    () => organizations.filter((o) => o.approvalStatus === "pending_approval").length,
    [organizations]
  );

  const pendingBadgeCount = useMemo(
    () =>
      queueItems.filter((item) =>
        ["submitted", "under_review", "in_review_regional", "in_review_provincial", "regional_checked"].includes(
          item.status
        )
      ).length,
    [queueItems]
  );

  // Auto-select whichever queue actually has pending items if admin hasn't explicitly clicked a tab
  useEffect(() => {
    if (userPickedSection || isLoading || orgLoading) return;
    if (pendingOrgCount > 0) {
      setActiveSection("org_approval");
    } else if (pendingBadgeCount > 0) {
      setActiveSection("badge_queue");
    }
  }, [userPickedSection, isLoading, orgLoading, pendingOrgCount, pendingBadgeCount]);

  const filteredOrgs = useMemo(() => {
    return organizations.filter((org) => {
      const q = orgSearch.toLowerCase();
      const matchSearch =
        org.displayName.toLowerCase().includes(q) ||
        org.esportId.toLowerCase().includes(q) ||
        org.region.toLowerCase().includes(q) ||
        org.email.toLowerCase().includes(q);
      const matchStatus = orgStatusFilter === "all" || org.approvalStatus === orgStatusFilter;
      const matchType = orgEntityFilter === "all" || org.entityType === orgEntityFilter;
      return matchSearch && matchStatus && matchType;
    });
  }, [organizations, orgSearch, orgStatusFilter, orgEntityFilter]);

  const filteredItems = useMemo(() => {
    return queueItems.filter((item) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        item.name.toLowerCase().includes(q) ||
        item.ign.toLowerCase().includes(q) ||
        item.esportId.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q);

      const matchesType = selectedType === "all" || item.type === selectedType;

      let matchesStatus = true;
      if (statusFilter === "pending") {
        matchesStatus = [
          "submitted",
          "under_review",
          "in_review_regional",
          "in_review_provincial",
          "regional_checked",
        ].includes(item.status);
      } else if (statusFilter === "verified") {
        matchesStatus = item.status === "verified";
      } else if (statusFilter === "revision") {
        matchesStatus = item.status === "revision_requested";
      }

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [queueItems, searchQuery, selectedType, statusFilter]);

  const handleApproveOrg = async (org: PendingOrganizationItem) => {
    setOrgBusyId(org.id);
    setOrgToast(null);
    const res = await decideOrganizationApprovalAction(
      org.id,
      "approved",
      `Disetujui untuk publikasi ${ORG_ENTITY_LABELS[org.entityType] || org.entityType}.`
    );
    setOrgBusyId(null);
    if (res.success) {
      setOrgToast({ type: "success", text: res.message || "Organisasi berhasil disetujui." });
      await fetchOrganizations();
    } else {
      setOrgToast({ type: "error", text: res.error || "Gagal menyetujui organisasi." });
    }
  };

  const handleConfirmRejectOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectOrgTarget || !rejectOrgNotes.trim()) return;
    setOrgBusyId(rejectOrgTarget.id);
    setOrgToast(null);
    const res = await decideOrganizationApprovalAction(
      rejectOrgTarget.id,
      "rejected",
      rejectOrgNotes.trim()
    );
    setOrgBusyId(null);
    if (res.success) {
      setOrgToast({ type: "success", text: res.message || "Pengajuan organisasi ditolak." });
      setRejectOrgTarget(null);
      setRejectOrgNotes("");
      await fetchOrganizations();
    } else {
      setOrgToast({ type: "error", text: res.error || "Gagal menolak organisasi." });
    }
  };

  const handleProcessDecision = async () => {
    if (!selectedItem) return;

    if (
      ["revision_requested", "rejected", "suspended"].includes(reviewDecision) &&
      !reviewReason.trim()
    ) {
      setActionMessage({ type: "error", text: "Alasan keputusan verifikasi wajib diisi!" });
      return;
    }

    setIsSubmitting(true);
    setActionMessage(null);

    try {
      const res = await transitionVerificationAction({
        requestId: selectedItem.id,
        profileId: selectedItem.profileId,
        newStatus: reviewDecision,
        reason:
          reviewReason.trim() ||
          "Verifikasi berkas dan keabsahan data disetujui oleh ESPORT SUMBAR.",
        notes: adminNotes.trim() || undefined,
      });

      if (!res.success) {
        setActionMessage({
          type: "error",
          text: res.error || "Gagal memproses keputusan verifikasi.",
        });
      } else {
        setActionMessage({
          type: "success",
          text: `Keputusan berhasil disimpan! Status profil kini: "${res.newStatus}"${
            res.badgeNo ? ` (Nomor: ${res.badgeNo})` : ""
          }`,
        });
        setQueueItems((prev) =>
          prev.map((item) =>
            item.id === selectedItem.id || item.profileId === selectedItem.profileId
              ? { ...item, status: reviewDecision }
              : item
          )
        );
        setTimeout(() => {
          setSelectedItem(null);
          setActionMessage(null);
          fetchQueue();
        }, 1200);
      }
    } catch (err: any) {
      setActionMessage({ type: "error", text: err.message || "Terjadi kesalahan internal" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const cardDataPreview: UnifiedCardData | null = useMemo(() => {
    if (!selectedItem) return null;
    const p = selectedItem.profileData || {};
    return {
      id: selectedItem.id,
      name: selectedItem.name,
      ign: selectedItem.ign !== "-" ? selectedItem.ign : selectedItem.name,
      esportId: selectedItem.esportId,
      entityType: (selectedItem.type as CardEntityType) || "player",
      region: selectedItem.region,
      regionCode: selectedItem.regionCode || "SB",
      game: selectedItem.game,
      role: p.roleName || "-",
      photoUrl: isSafeHttpsLink(p.avatarUrl) ? p.avatarUrl : undefined,
      verificationStatus: mapVerificationToCard(selectedItem.status),
    };
  }, [selectedItem]);

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col lg:flex-row">
      <AdminNavbar />

      <main className="flex-1 p-6 md:p-10 flex flex-col gap-6 overflow-y-auto">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#D8A93A]/20 border border-[#D8A93A]/50 text-[#D8A93A] text-[10px] font-mono uppercase font-bold tracking-wider">
                VERIFIKASI SATU TAHAP
              </span>
              <span className="text-white/40 text-xs font-mono">• ESPORT SUMBAR TUNGGAL</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-heading font-black uppercase text-white tracking-tight">
              Antrean Verifikasi Profil
            </h1>
            <p className="text-xs sm:text-sm text-white/60">
              Persetujuan wajib organisasi (EO, Komunitas, Sekolah, Kampus, Venue) serta verifikasi lencana resmi ESPORT SUMBAR.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                invalidateAdminCache("admin:verification:");
                fetchAll(true);
              }}
              className="admin-btn-secondary"
            >
              Segarkan Data
            </button>
          </div>
        </div>

        {/* PROMINENT TOP SECTION TABS: ORG APPROVAL GATE vs BADGE VERIFICATION (Editorial Underline Tabs) */}
        <div className="flex flex-wrap items-center gap-6 border-b border-white/[0.09]">
          <button
            type="button"
            onClick={() => {
              setUserPickedSection(true);
              setActiveSection("org_approval");
            }}
            className={`relative pb-3 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${
              activeSection === "org_approval"
                ? "text-[#F7F6F2]"
                : "text-[#8B8F9C] hover:text-[#F7F6F2]"
            }`}
          >
            <Building2 className={`w-4 h-4 ${activeSection === "org_approval" ? "text-[#D91147]" : ""}`} />
            <span>Persetujuan Organisasi / EO / Venue</span>
            <span
              className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold ${
                pendingOrgCount > 0
                  ? "bg-[#D8A93A]/20 text-[#D8A93A] border border-[#D8A93A]/35"
                  : "bg-white/[0.06] text-[#A8ABB6]"
              }`}
            >
              {pendingOrgCount} Menunggu
            </span>
            {activeSection === "org_approval" && (
              <span className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-[#D91147]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setUserPickedSection(true);
              setActiveSection("badge_queue");
            }}
            className={`relative pb-3 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${
              activeSection === "badge_queue"
                ? "text-[#F7F6F2]"
                : "text-[#8B8F9C] hover:text-[#F7F6F2]"
            }`}
          >
            <ShieldCheck className={`w-4 h-4 ${activeSection === "badge_queue" ? "text-[#D8A93A]" : ""}`} />
            <span>Verifikasi Identitas &amp; Lencana</span>
            <span
              className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold ${
                activeSection === "badge_queue"
                  ? "bg-[#D8A93A]/20 text-[#D8A93A] border border-[#D8A93A]/35"
                  : "bg-white/[0.06] text-[#A8ABB6]"
              }`}
            >
              {pendingBadgeCount} Antrean
            </span>
            {activeSection === "badge_queue" && (
              <span className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-[#D8A93A]" />
            )}
          </button>
        </div>

        {/* PENDING ORG ALERT WHEN ON BADGE TAB */}
        {activeSection === "badge_queue" && pendingOrgCount > 0 && (
          <div className="p-4 rounded-2xl bg-[#D8A93A]/10 border border-[#D8A93A]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 text-[#FDE68A]">
              <Building2 className="w-4 h-4 text-[#D8A93A] shrink-0" />
              <span>
                Ada <strong className="text-white">{pendingOrgCount} pendaftaran organisasi (EO / Komunitas / Sekolah / Kampus / Venue)</strong> menunggu persetujuan admin sebelum tampil di publik.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection("org_approval")}
              className="px-3.5 py-1.5 rounded-xl bg-[#D8A93A] text-black font-bold text-xs shrink-0 cursor-pointer hover:opacity-90"
            >
              Tinjau Persetujuan Organisasi
            </button>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 1: PERSETUJUAN ORGANISASI / EO / VENUE                     */}
        {/* ============================================================== */}
        {activeSection === "org_approval" && (
          <div className="flex flex-col gap-5">
            {orgToast && (
              <div
                className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
                  orgToast.type === "success"
                    ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-300"
                    : "bg-rose-500/10 border-rose-500/35 text-rose-300"
                }`}
              >
                {orgToast.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                )}
                <span>{orgToast.text}</span>
              </div>
            )}

            <QuietSurface
              radius="2xl"
              elevation="raised"
              className="p-4 flex flex-col md:flex-row items-center justify-between gap-4"
            >
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  type="text"
                  value={orgSearch}
                  onChange={(e) => setOrgSearch(e.target.value)}
                  placeholder="Cari nama organisasi, email, atau ESPORT ID..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#FF1752]/60"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                {[
                  { id: "pending_approval", label: "Menunggu Persetujuan" },
                  { id: "approved", label: "Disetujui" },
                  { id: "rejected", label: "Ditolak" },
                  { id: "all", label: "Semua" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setOrgStatusFilter(tab.id as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                      orgStatusFilter === tab.id
                        ? "bg-[#D8A93A] text-black"
                        : "bg-white/[0.04] text-white/60 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}

                <select
                  value={orgEntityFilter}
                  onChange={(e) => setOrgEntityFilter(e.target.value)}
                  aria-label="Filter Tipe Organisasi"
                  className="px-3 py-1.5 rounded-xl bg-[#1C1F29] border border-white/10 text-xs text-white"
                >
                  <option value="all">Semua Tipe Organisasi</option>
                  <option value="organizer">Event Organizer (EO)</option>
                  <option value="community">Komunitas</option>
                  <option value="venue">Venue / Warnet</option>
                  <option value="school">Sekolah</option>
                  <option value="campus">Kampus</option>
                </select>
              </div>
            </QuietSurface>

            <QuietSurface radius="2xl" elevation="raised" className="overflow-hidden">
              {orgLoading ? (
                <div className="p-12 flex items-center justify-center gap-2 text-xs text-white/50">
                  <Loader2 className="w-4 h-4 animate-spin text-[#D8A93A]" />
                  <span>Memuat pendaftaran organisasi...</span>
                </div>
              ) : filteredOrgs.length === 0 ? (
                <div className="p-12 text-center flex flex-col items-center gap-2">
                  <CheckCircle2 className="w-9 h-9 text-emerald-400/60" />
                  <p className="text-sm font-bold text-white">Tidak Ada Organisasi pada Filter Ini</p>
                  <p className="text-xs text-white/50 max-w-sm">
                    Seluruh pendaftaran Event Organizer, Komunitas, Sekolah, Kampus, dan Venue telah ditinjau.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[820px]">
                    <thead>
                      <tr className="border-b border-white/10 bg-white/[0.02] text-white/50 font-mono uppercase text-[10px] tracking-wider">
                        <th className="py-3.5 px-4">Organisasi &amp; Tipe</th>
                        <th className="py-3.5 px-4">Wilayah</th>
                        <th className="py-3.5 px-4">Persetujuan Ketentuan (ToS)</th>
                        <th className="py-3.5 px-4">Status Approval</th>
                        <th className="py-3.5 px-4 text-right">Keputusan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {filteredOrgs.map((org) => {
                        const busy = orgBusyId === org.id;
                        return (
                          <tr key={org.id} className="hover:bg-white/[0.02]">
                            <td className="py-4 px-4">
                              <div className="flex flex-col gap-0.5">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-heading font-bold text-sm text-white">
                                    {org.displayName}
                                  </span>
                                  <span className="px-2 py-0.5 rounded bg-[#D91147]/20 border border-[#D91147]/35 text-[#FF85A5] font-mono text-[10px] font-bold">
                                    {ORG_ENTITY_LABELS[org.entityType] || org.entityType}
                                  </span>
                                </div>
                                <div className="font-mono text-[11px] text-white/50">
                                  {org.esportId} · {org.email}
                                </div>
                                {org.approvalNotes && (
                                  <p className="text-[11px] text-amber-300/90 mt-1">
                                    Catatan: {org.approvalNotes}
                                  </p>
                                )}
                              </div>
                            </td>
                            <td className="py-4 px-4 whitespace-nowrap text-white/80">
                              <div className="flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-[#D8A93A]" />
                                <span>{org.region}</span>
                              </div>
                            </td>
                            <td className="py-4 px-4 whitespace-nowrap">
                              {org.termsAcceptedAt ? (
                                <div className="flex items-center gap-1.5 text-emerald-300">
                                  <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                                  <div>
                                    <span className="block font-mono text-[11px]">
                                      {new Date(org.termsAcceptedAt).toLocaleString("id-ID")}
                                    </span>
                                    {org.termsVersion && (
                                      <span className="text-[10px] text-white/45 font-mono">
                                        Versi {org.termsVersion}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-[11px] text-white/45 font-mono">
                                  Belum tercatat
                                </span>
                              )}
                            </td>
                            <td className="py-4 px-4 whitespace-nowrap">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                                  org.approvalStatus === "approved"
                                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                    : org.approvalStatus === "rejected"
                                    ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                                    : "bg-[#D8A93A]/20 text-[#D8A93A] border border-[#D8A93A]/40"
                                }`}
                              >
                                {org.approvalStatus === "pending_approval"
                                  ? "MENUNGGU PERSETUJUAN"
                                  : org.approvalStatus === "approved"
                                  ? "DISETUJUI"
                                  : "DITOLAK"}
                              </span>
                            </td>
                            <td className="py-4 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                {org.approvalStatus !== "approved" && (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => handleApproveOrg(org)}
                                    className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>{busy ? "Memproses..." : "Setujui Organisasi"}</span>
                                  </button>
                                )}
                                {org.approvalStatus !== "rejected" && (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => {
                                      setRejectOrgTarget(org);
                                      setRejectOrgNotes("");
                                    }}
                                    className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                    <span>Tolak dengan Alasan</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </QuietSurface>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 2: VERIFIKASI IDENTITAS & LENCANA                          */}
        {/* ============================================================== */}
        {activeSection === "badge_queue" && (
          <>
            {/* SLA LEGEND BANNER */}
            <QuietSurface
              radius="2xl"
              elevation="raised"
              className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 text-xs"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-full bg-emerald-400 shrink-0" />
                <span className="text-white/70">
                  <strong className="text-emerald-400 font-bold">&lt; 24 Jam:</strong> SLA Optimal
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-full bg-amber-400 shrink-0" />
                <span className="text-white/70">
                  <strong className="text-amber-400 font-bold">24 - 48 Jam:</strong> Perlu Segera Ditinjau
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-full bg-rose-500 shrink-0" />
                <span className="text-white/70">
                  <strong className="text-rose-400 font-bold">&gt; 48 Jam:</strong> SLA Kritis (Tertunda)
                </span>
              </div>
            </QuietSurface>

            {/* FILTERS & SEARCH BAR */}
            <QuietSurface
              radius="2xl"
              elevation="raised"
              className="p-4 flex flex-col md:flex-row items-center justify-between gap-4"
            >
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama, IGN, atau ESPORT ID..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#FF1752]/60"
                />
              </div>

              <div className="flex items-center gap-1 overflow-x-auto w-full md:w-auto">
                <button
                  type="button"
                  onClick={() => setStatusFilter("pending")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                    statusFilter === "pending"
                      ? "bg-[#D8A93A] text-black"
                      : "bg-white/[0.04] text-white/60 hover:text-white"
                  }`}
                >
                  Menunggu Review
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("revision")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                    statusFilter === "revision"
                      ? "bg-amber-500 text-black"
                      : "bg-white/[0.04] text-white/60 hover:text-white"
                  }`}
                >
                  Perlu Revisi
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("verified")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                    statusFilter === "verified"
                      ? "bg-emerald-500 text-black"
                      : "bg-white/[0.04] text-white/60 hover:text-white"
                  }`}
                >
                  Terverifikasi
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("all")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                    statusFilter === "all"
                      ? "bg-white/20 text-white"
                      : "bg-white/[0.04] text-white/60 hover:text-white"
                  }`}
                >
                  Semua
                </button>
              </div>

              <div className="flex items-center gap-2 w-full md:w-auto">
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  aria-label="Filter Bidang Entitas"
                  className="px-3 py-2 rounded-xl bg-[#1C1F29] border border-white/10 text-xs text-white focus:outline-none"
                >
                  <option value="all">Semua Bidang</option>
                  <option value="player">Player</option>
                  <option value="coach">Coach</option>
                  <option value="team">Team</option>
                  <option value="organizer">Event Organizer (EO)</option>
                  <option value="community">Community</option>
                  <option value="venue">Venue</option>
                  <option value="school">School</option>
                  <option value="campus">Campus</option>
                </select>
              </div>
            </QuietSurface>

            {/* QUEUE TABLE */}
            <QuietSurface radius="2xl" elevation="raised" className="overflow-hidden">
              {isLoading ? (
                <div className="p-12 text-center text-white/50 text-xs font-mono animate-pulse">
                  Memuat data antrean verifikasi...
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="p-12 text-center flex flex-col items-center gap-3">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400/50" />
                  <p className="text-sm font-heading font-bold text-white">
                    Tidak Ada Antrean Verifikasi
                  </p>
                  <p className="text-xs text-white/40 max-w-sm">
                    Seluruh pengajuan verifikasi saat ini telah ditinjau atau tidak cocok dengan filter pencarian.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 bg-white/[0.02] text-white/40 font-mono uppercase text-[10px] tracking-wider">
                        <th className="py-3.5 px-4">SLA</th>
                        <th className="py-3.5 px-4">Entitas &amp; Profil</th>
                        <th className="py-3.5 px-4">Game &amp; Peran</th>
                        <th className="py-3.5 px-4">Wilayah</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4">Bukti</th>
                        <th className="py-3.5 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {filteredItems.map((item) => (
                        <tr key={item.id} className="hover:bg-white/[0.02] transition-colors group">
                          <td className="py-4 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <span
                                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                  item.slaColor === "green"
                                    ? "bg-emerald-400 shadow-sm shadow-emerald-400/50"
                                    : item.slaColor === "yellow"
                                    ? "bg-amber-400 shadow-sm shadow-amber-400/50"
                                    : "bg-rose-500 shadow-sm shadow-rose-500/50"
                                }`}
                              />
                              <span className="font-mono text-[11px] text-white/70">
                                {item.waitingHours}j
                              </span>
                            </div>
                          </td>

                          <td className="py-4 px-4">
                            <div className="flex flex-col gap-0.5">
                              <div className="flex items-center gap-2">
                                <span className="font-heading font-bold text-sm text-white group-hover:text-[#D8A93A] transition-colors">
                                  {item.name}
                                </span>
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono uppercase tracking-wider bg-white/10 text-white/75">
                                  {item.type}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-white/40 font-mono text-[11px]">
                                {item.ign !== "-" && (
                                  <span className="text-[#FF4D77]">IGN: {item.ign}</span>
                                )}
                                <span>•</span>
                                <span>{item.esportId}</span>
                              </div>
                            </div>
                          </td>

                          <td className="py-4 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-2 text-white/80">
                              <Gamepad2 className="w-3.5 h-3.5 text-blue-400" />
                              <span>{item.game}</span>
                            </div>
                          </td>

                          <td className="py-4 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-1.5 text-white/70">
                              <MapPin className="w-3.5 h-3.5 text-white/40" />
                              <span>{item.region}</span>
                            </div>
                          </td>

                          <td className="py-4 px-4 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider ${
                                item.status === "verified"
                                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                                  : item.status === "revision_requested"
                                  ? "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                                  : item.status === "rejected"
                                  ? "bg-rose-500/20 text-rose-400 border border-rose-500/40"
                                  : "bg-[#D8A93A]/20 text-[#D8A93A] border border-[#D8A93A]/40"
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>

                          <td className="py-4 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-1.5 text-white/60">
                              <FileText className="w-3.5 h-3.5 text-white/40" />
                              <span>{item.documents.length} berkas</span>
                            </div>
                          </td>

                          <td className="py-4 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleOpenReviewItem(item)}
                              className="px-3 py-1.5 rounded-lg bg-[#D8A93A]/15 hover:bg-[#D8A93A]/28 border border-[#D8A93A]/40 text-[#D8A93A] font-heading font-bold text-xs flex items-center gap-1.5 ml-auto transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Tinjau</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </QuietSurface>
          </>
        )}
      </main>

      {/* ============================================================== */}
      {/* REJECT ORGANIZATION MODAL                                      */}
      {/* ============================================================== */}
      {rejectOrgTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#14161D] border border-white/15 rounded-2xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-heading font-bold text-base text-white">
                Tolak Organisasi: {rejectOrgTarget.displayName}
              </h3>
              <button
                type="button"
                onClick={() => setRejectOrgTarget(null)}
                aria-label="Tutup modal penolakan"
                className="p-1 rounded-lg text-white/60 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmRejectOrg} className="flex flex-col gap-3 text-xs">
              <label className="text-white/75 font-semibold">
                Alasan Penolakan (Wajib, akan dikirim ke notifikasi pengaju)
              </label>
              <textarea
                rows={4}
                required
                value={rejectOrgNotes}
                onChange={(e) => setRejectOrgNotes(e.target.value)}
                placeholder="Jelaskan kekurangan dokumen atau alasan penolakan agar pengaju dapat memperbaiki..."
                className="w-full p-3 rounded-xl bg-[#1C1F29] border border-white/15 text-white resize-none focus:outline-none focus:border-[#D91147]"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectOrgTarget(null)}
                  className="px-4 py-2 rounded-xl bg-white/10 text-white/80 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={orgBusyId === rejectOrgTarget.id}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {orgBusyId === rejectOrgTarget.id ? "Menyimpan..." : "Konfirmasi Tolak"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* REVIEW & DECISION MODAL                                        */}
      {/* ============================================================== */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-4xl max-h-[90vh] bg-[#0A0D15] border border-white/15 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
            <div className="p-5 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#D8A93A]/20 border border-[#D8A93A]/40 flex items-center justify-center text-[#D8A93A]">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-base text-white">
                    Pemeriksaan Verifikasi: {selectedItem.name}
                  </h3>
                  <p className="text-xs font-mono text-white/50">
                    ESPORT ID: {selectedItem.esportId} • Domisili: {selectedItem.region}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Tutup Dialog"
                className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/10 flex items-center justify-center text-white/70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 flex flex-col items-center gap-4">
                <span className="text-[11px] font-mono text-white/40 uppercase tracking-wider">
                  Pratinjau Kartu Digital
                </span>
                {cardDataPreview && (
                  <div className="w-full max-w-[280px]">
                    <AdminCardPreview
                      type={(selectedItem.type as CardEntityType) || "player"}
                      rarity={mapDbRarityToCardRarity(selectedItem.profileData?.rarityTier)}
                      verification={mapVerificationToCard(selectedItem.status)}
                      data={cardDataPreview}
                      size="sm"
                    />
                  </div>
                )}
                {selectedItem.notes && (
                  <div className="w-full p-3 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white/70 leading-relaxed">
                    <span className="font-mono text-[10px] text-white/40 block mb-1 uppercase">
                      Catatan Pengaju:
                    </span>
                    {selectedItem.notes}
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 flex flex-col gap-5">
                <div>
                  <h4 className="text-xs font-mono uppercase tracking-wider text-white/60 mb-2.5 flex items-center gap-2">
                    <span>Berkas Bukti Pengajuan ({selectedItem.documents.length})</span>
                    {isLoadingDocs && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-[#D8A93A]">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Menyiapkan tautan aman...
                      </span>
                    )}
                  </h4>
                  <div className="flex flex-col gap-2">
                    {selectedItem.documents.map((doc, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-[#14161D] border border-white/10 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <FileText className="w-4 h-4 text-[#FF4D77] shrink-0" />
                          <div className="flex flex-col truncate">
                            <span className="font-bold text-white truncate">{doc.title}</span>
                            <span className="text-[10px] text-white/40 font-mono">
                              {doc.unavailableReason || doc.fileSize}
                            </span>
                          </div>
                        </div>

                        {isSafeHttpsLink(doc.url) ? (
                          <a
                            href={doc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-lg bg-white/[0.08] hover:bg-white/15 text-white/85 text-[11px] font-mono flex items-center gap-1 shrink-0 transition-colors"
                          >
                            <span>Lihat</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-[10px] text-white/40 font-mono shrink-0">
                            Tidak tersedia
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-mono uppercase tracking-wider text-white/60 mb-2.5">
                    Tetapkan Keputusan Telaah
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => setReviewDecision("verified")}
                      className={`p-2.5 rounded-xl border text-xs font-heading font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                        reviewDecision === "verified"
                          ? "bg-emerald-500/20 border-emerald-500 text-emerald-400"
                          : "bg-white/[0.02] border-white/10 text-white/60 hover:text-white"
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Setujui</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setReviewDecision("revision_requested")}
                      className={`p-2.5 rounded-xl border text-xs font-heading font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                        reviewDecision === "revision_requested"
                          ? "bg-amber-500/20 border-amber-500 text-amber-400"
                          : "bg-white/[0.02] border-white/10 text-white/60 hover:text-white"
                      }`}
                    >
                      <Clock className="w-4 h-4" />
                      <span>Minta Revisi</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setReviewDecision("rejected")}
                      className={`p-2.5 rounded-xl border text-xs font-heading font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                        reviewDecision === "rejected"
                          ? "bg-rose-500/20 border-rose-500 text-rose-400"
                          : "bg-white/[0.02] border-white/10 text-white/60 hover:text-white"
                      }`}
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Tolak</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setReviewDecision("suspended")}
                      className={`p-2.5 rounded-xl border text-xs font-heading font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                        reviewDecision === "suspended"
                          ? "bg-red-950/40 border-red-700 text-red-400"
                          : "bg-white/[0.02] border-white/10 text-white/60 hover:text-white"
                      }`}
                    >
                      <AlertOctagon className="w-4 h-4" />
                      <span>Tangguhkan</span>
                    </button>
                  </div>
                </div>

                {reviewDecision !== "verified" && (
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-mono uppercase text-white/60">
                      Alasan Keputusan (Wajib)
                    </label>
                    {REASON_TEMPLATES[reviewDecision as keyof typeof REASON_TEMPLATES] && (
                      <div className="flex flex-wrap gap-1.5 mb-1">
                        {REASON_TEMPLATES[reviewDecision as keyof typeof REASON_TEMPLATES].map(
                          (tmpl, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setReviewReason(tmpl)}
                              className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-[10px] text-white/60 hover:text-white transition-colors text-left cursor-pointer"
                            >
                              + {tmpl.substring(0, 45)}...
                            </button>
                          )
                        )}
                      </div>
                    )}
                    <textarea
                      rows={3}
                      value={reviewReason}
                      onChange={(e) => setReviewReason(e.target.value)}
                      placeholder="Tuliskan alasan jelas agar pengaju dapat memperbaiki berkas..."
                      className="w-full p-3 rounded-xl bg-black/40 border border-white/15 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#FF1752]/60 resize-none"
                    />
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-mono uppercase text-white/50">
                    Catatan Internal Admin (Opsional)
                  </label>
                  <input
                    type="text"
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Catatan untuk arsip audit log internal..."
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none"
                  />
                </div>

                {actionMessage && (
                  <div
                    className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                      actionMessage.type === "success"
                        ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-400"
                        : "bg-rose-500/10 border border-rose-500/30 text-rose-400"
                    }`}
                  >
                    {actionMessage.type === "success" ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{actionMessage.text}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-white/10 flex items-center justify-end gap-3 bg-white/[0.02]">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 text-xs font-mono text-white/70 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleProcessDecision}
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D8A93A] to-amber-500 text-black font-heading font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-amber-950/40 hover:opacity-95 transition-opacity disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmitting ? "Menyimpan..." : "Simpan Keputusan"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
