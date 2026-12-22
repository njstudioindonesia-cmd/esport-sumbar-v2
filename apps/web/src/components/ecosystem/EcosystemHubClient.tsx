"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Network,
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  Users,
  Search,
  Loader2,
  ShieldCheck,
  AlertTriangle,
  ArrowUpRight,
  Trash2,
  UserPlus,
  BookOpen,
  ChevronDown,
  ChevronUp,
  X,
  Send,
  Building2,
  RefreshCw,
} from "lucide-react";
import type { ManagedProfileSummary } from "@/lib/services/managed-profiles";
import type {
  ActiveRelationItem,
  ApplicableRelationOption,
} from "@/lib/services/relations";
import {
  requestRelationAction,
  respondRelationAction,
  endRelationAction,
  cancelRelationAction,
} from "@/app/actions/relations";
import {
  getProfileManagersAction,
  addCoManagerAction,
  removeCoManagerAction,
  type ProfileManagerItem,
} from "@/app/actions/managers";
import { InitialsAvatar } from "@/components/ui/InitialsAvatar";

const ENTITY_LABELS: Record<string, string> = {
  player: "Atlet",
  coach: "Pelatih",
  team: "Tim",
  community: "Komunitas",
  venue: "Venue",
  campus: "Kampus",
  school: "Sekolah",
};

const RELATION_LABELS: Record<string, string> = {
  anggota: "Anggota / Roster",
  pelatih: "Pelatih Tim",
  pembina: "Pembina Institusi",
  naungan: "Naungan Komunitas",
  mewakili: "Tim Perwakilan",
  basecamp: "Basecamp Latihan",
  markas: "Markas Komunitas",
  tempat_latihan: "Tempat Latihan",
  kerja_sama: "Kemitraan",
  siswa: "Siswa Ekskul",
  mahasiswa: "Mahasiswa UKM",
};

const STATUS_LABELS: Record<string, { label: string; tone: string }> = {
  active: { label: "Aktif", tone: "text-[#2BB673] bg-[#2BB673]/10 border-[#2BB673]/30" },
  pending: { label: "Menunggu", tone: "text-[#D4AF37] bg-[#D4AF37]/10 border-[#D4AF37]/30" },
  rejected: { label: "Ditolak", tone: "text-[#F87171] bg-[#F04438]/10 border-[#F04438]/30" },
  cancelled: { label: "Dibatalkan", tone: "text-[#8E97B4] bg-white/5 border-white/10" },
  ended: { label: "Berakhir", tone: "text-[#8E97B4] bg-white/5 border-white/10" },
  expired: { label: "Kedaluwarsa", tone: "text-[#8E97B4] bg-white/5 border-white/10" },
};

const SEVEN_ENTITY_GUIDE = [
  {
    pair: "Atlet <-> Tim (Roster)",
    rule: "Wajib cabang game utama sama. Maks. 3 tim aktif per atlet dan maks. 7 atlet roster per tim. Persetujuan 2 arah.",
  },
  {
    pair: "Pelatih <-> Tim / Sekolah / Kampus",
    rule: "Pelatih terhubung ke Tim wajib game sama (maks. 5 tim). Pembina Sekolah/Kampus terbuka lintas game (maks. 3).",
  },
  {
    pair: "Atlet <-> Komunitas / Sekolah / Kampus",
    rule: "Atlet bisa bergabung ke maks. 5 komunitas regional serta terhubung ke 1 sekolah atau 1 UKM kampus.",
  },
  {
    pair: "Tim <-> Komunitas / Institusi / Venue",
    rule: "Tim dapat bernaung di 1 Komunitas, mewakili 1 Sekolah/Kampus, dan memiliki hingga 2 Venue Basecamp.",
  },
  {
    pair: "Komunitas & Institusi <-> Venue",
    rule: "Komunitas menetapkan hingga 3 Venue Markas; Sekolah/Kampus menjalin mitra Tempat Latihan dan Kerja Sama.",
  },
];

interface SearchTargetItem {
  id: string;
  displayName: string;
  ign: string | null;
  entityType: string;
  esportId: string;
  slug: string;
  avatarUrl: string | null;
  mainGameId: string | null;
  rarityTier: string;
  verificationStatus: string;
}

export function EcosystemHubClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialProfileParam = searchParams.get("profile") || "";

  const [activeProfileId, setActiveProfileId] = useState<string>(initialProfileParam);
  const [activeProfile, setActiveProfile] = useState<ManagedProfileSummary | null>(null);
  const [managedProfiles, setManagedProfiles] = useState<ManagedProfileSummary[]>([]);
  const [rules, setRules] = useState<ApplicableRelationOption[]>([]);
  const [incomingPending, setIncomingPending] = useState<ActiveRelationItem[]>([]);
  const [outgoingPending, setOutgoingPending] = useState<ActiveRelationItem[]>([]);
  const [activeRelations, setActiveRelations] = useState<ActiveRelationItem[]>([]);
  const [history, setHistory] = useState<ActiveRelationItem[]>([]);

  const [activeTab, setActiveTab] = useState<"incoming" | "outgoing" | "active" | "history">(
    "incoming"
  );
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Connect New Modal State
  const [connectModalOpen, setConnectModalOpen] = useState(false);
  const [selectedOption, setSelectedOption] = useState<ApplicableRelationOption | null>(null);
  const [targetQuery, setTargetQuery] = useState("");
  const [targetResults, setTargetResults] = useState<SearchTargetItem[]>([]);
  const [searchingTargets, setSearchingTargets] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState<SearchTargetItem | null>(null);
  const [connectNotes, setConnectNotes] = useState("");
  const [submittingConnect, setSubmittingConnect] = useState(false);

  // Co-Manager State (for Organization profiles)
  const [managers, setManagers] = useState<ProfileManagerItem[]>([]);
  const [loadingManagers, setLoadingManagers] = useState(false);
  const [newManagerEmail, setNewManagerEmail] = useState("");
  const [savingManager, setSavingManager] = useState(false);

  // Collapsible Guide State
  const [guideOpen, setGuideOpen] = useState(false);

  const loadEcosystem = useCallback(async (profileId?: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs = profileId ? `?profile_id=${encodeURIComponent(profileId)}` : "";
      const res = await fetch(`/api/ecosystem${qs}`, { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login?redirectTo=/me/ecosystem");
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal memuat data ekosistem.");
        return;
      }

      setActiveProfile(data.profile || null);
      setManagedProfiles(data.managedProfiles || []);
      setRules(data.rules || []);
      setIncomingPending(data.incomingPending || []);
      setOutgoingPending(data.outgoingPending || []);
      setActiveRelations(data.active || []);
      setHistory(data.history || []);

      if (data.profile?.id) {
        setActiveProfileId(data.profile.id);
      }

      // Auto-select tab with actionable items on initial load
      if ((data.incomingPending || []).length > 0) {
        setActiveTab("incoming");
      } else if ((data.outgoingPending || []).length > 0) {
        setActiveTab("outgoing");
      } else {
        setActiveTab("active");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadEcosystem(initialProfileParam || undefined);
  }, [initialProfileParam, loadEcosystem]);

  // Fetch Co-Managers when activeProfile is an Organization
  useEffect(() => {
    if (!activeProfile || activeProfile.isPersonal) {
      setManagers([]);
      return;
    }
    let mounted = true;
    setLoadingManagers(true);
    getProfileManagersAction(activeProfile.id)
      .then((res) => {
        if (mounted && res.success) {
          setManagers(res.managers);
        }
      })
      .finally(() => {
        if (mounted) setLoadingManagers(false);
      });
    return () => {
      mounted = false;
    };
  }, [activeProfile]);

  // Search targets when Connect Modal rule or search query changes
  useEffect(() => {
    if (!connectModalOpen || !selectedOption || !activeProfile) return;
    const timer = setTimeout(async () => {
      setSearchingTargets(true);
      try {
        const params = new URLSearchParams({
          type: selectedOption.counterpartyEntityType,
          exclude: activeProfile.id,
          q: targetQuery.trim(),
        });
        if (selectedOption.gameMatchRequired && activeProfile.mainGameId) {
          params.set("game_id", activeProfile.mainGameId);
        }
        const res = await fetch(`/api/ecosystem/targets?${params.toString()}`, {
          cache: "no-store",
        });
        const json = await res.json();
        setTargetResults(json.targets || []);
      } catch {
        setTargetResults([]);
      } finally {
        setSearchingTargets(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [connectModalOpen, selectedOption, targetQuery, activeProfile]);

  const handleSwitchProfile = (id: string) => {
    setActiveProfileId(id);
    setToast(null);
    loadEcosystem(id);
  };

  const handleRespond = async (relationId: string, decision: "approve" | "reject") => {
    if (!activeProfile) return;
    setBusyId(relationId);
    setToast(null);
    const res = await respondRelationAction(
      relationId,
      decision === "approve" ? "accept" : "reject"
    );
    setBusyId(null);
    if (res.success) {
      setToast({ type: "success", text: res.message || "Keputusan berhasil disimpan." });
      await loadEcosystem(activeProfile.id);
      router.refresh();
    } else {
      setToast({ type: "error", text: res.error || "Gagal memproses keputusan." });
    }
  };

  const handleCancel = async (relationId: string) => {
    if (!activeProfile) return;
    setBusyId(relationId);
    setToast(null);
    const res = await cancelRelationAction(relationId);
    setBusyId(null);
    if (res.success) {
      setToast({ type: "success", text: res.message || "Pengajuan dibatalkan." });
      await loadEcosystem(activeProfile.id);
      router.refresh();
    } else {
      setToast({ type: "error", text: res.error || "Gagal membatalkan pengajuan." });
    }
  };

  const handleEnd = async (relationId: string, otherName: string) => {
    if (!activeProfile) return;
    const confirmed = window.confirm(
      `Akhiri koneksi ekosistem dengan ${otherName}? Anda dapat terhubung kembali di masa mendatang.`
    );
    if (!confirmed) return;

    setBusyId(relationId);
    setToast(null);
    const res = await endRelationAction(relationId, "Diakhiri oleh pengurus melalui Pusat Ekosistem");
    setBusyId(null);
    if (res.success) {
      setToast({ type: "success", text: res.message || "Koneksi ekosistem telah diakhiri." });
      await loadEcosystem(activeProfile.id);
      router.refresh();
    } else {
      setToast({ type: "error", text: res.error || "Gagal mengakhiri relasi." });
    }
  };

  const handleSubmitConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProfile || !selectedOption || !selectedTarget) return;
    setSubmittingConnect(true);
    setToast(null);

    const res = await requestRelationAction({
      actingProfileId: activeProfile.id,
      targetProfileId: selectedTarget.id,
      relationType: selectedOption.relationType,
      mode: selectedOption.mode,
      notes: connectNotes.trim() || undefined,
    });

    setSubmittingConnect(false);
    if (res.success) {
      setConnectModalOpen(false);
      setSelectedTarget(null);
      setConnectNotes("");
      setTargetQuery("");
      setToast({ type: "success", text: res.message || "Permintaan koneksi terkirim." });
      await loadEcosystem(activeProfile.id);
      router.refresh();
    } else {
      setToast({ type: "error", text: res.error || "Gagal mengirim permintaan." });
    }
  };

  const handleAddManager = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProfile || !newManagerEmail.trim()) return;
    setSavingManager(true);
    setToast(null);
    const res = await addCoManagerAction(activeProfile.id, newManagerEmail.trim());
    setSavingManager(false);
    if (res.success) {
      setNewManagerEmail("");
      setToast({ type: "success", text: res.message || "Co-Manager berhasil ditambahkan." });
      const refreshed = await getProfileManagersAction(activeProfile.id);
      if (refreshed.success) setManagers(refreshed.managers);
    } else {
      setToast({ type: "error", text: res.error || "Gagal menambahkan Co-Manager." });
    }
  };

  const handleRemoveManager = async (targetAccountId: string, email: string) => {
    if (!activeProfile) return;
    if (!window.confirm(`Cabut hak akses Co-Manager untuk ${email}?`)) return;
    const res = await removeCoManagerAction(activeProfile.id, targetAccountId);
    if (res.success) {
      setToast({ type: "success", text: res.message || "Co-Manager dihapus." });
      const refreshed = await getProfileManagersAction(activeProfile.id);
      if (refreshed.success) setManagers(refreshed.managers);
    } else {
      setToast({ type: "error", text: res.error || "Gagal mencabut akses Co-Manager." });
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="rounded-2xl bg-[#0C0C26] border border-[#242456] p-10 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#FF4D79]" />
          <p className="text-sm text-[#8E97B4]">Memuat Pusat Ekosistem 8 Entitas...</p>
        </div>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-2xl bg-[#0C0C26] border border-[#F04438]/40 p-8 text-center flex flex-col items-center gap-4">
          <AlertTriangle className="w-8 h-8 text-[#F87171]" />
          <h2 className="font-heading text-xl font-bold text-white uppercase">
            Gagal Memuat Pusat Ekosistem
          </h2>
          <p className="text-sm text-[#8E97B4]">{errorMsg}</p>
          <button
            type="button"
            onClick={() => loadEcosystem(activeProfileId || undefined)}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Coba Lagi</span>
          </button>
        </div>
      </div>
    );
  }

  if (!activeProfile) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
        <div className="rounded-2xl bg-[#0C0C26] border border-[#242456] p-8 sm:p-10 text-center flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#14143A] border border-[#242456] flex items-center justify-center text-[#FF4D79]">
            <Network className="w-6 h-6" />
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white">
            Mulai Bangun Koneksi Ekosistem Anda
          </h1>
          <p className="text-sm text-[#8E97B4] max-w-md leading-relaxed">
            Anda belum memiliki kartu profil terdaftar. Buat profil Atlet, Pelatih, atau Organisasi
            untuk mulai terhubung dengan Tim, Komunitas, Event Organizer, Venue, Kampus, dan Sekolah di Sumatera Barat.
          </p>
          <Link
            href="/onboarding"
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors mt-2"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Kartu Profil Pertama</span>
          </Link>
        </div>
      </div>
    );
  }

  const listByTab: Record<typeof activeTab, ActiveRelationItem[]> = {
    incoming: incomingPending,
    outgoing: outgoingPending,
    active: activeRelations,
    history,
  };

  const currentList = listByTab[activeTab];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 flex flex-col gap-6">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#242456]">
        <div>
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[#FF4D79]">
            Pusat Ekosistem Terpadu
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white mt-1">
            Koneksi 8 Entitas &amp; Roster
          </h1>
          <p className="text-sm text-[#8E97B4] mt-1 max-w-2xl">
            Kelola pengajuan gabung, undangan roster, afiliasi komunitas, kemitraan venue, serta hak
            pengurus (Co-Manager) organisasi dalam satu panel terpadu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/${activeProfile.entityType}/${activeProfile.slug}`}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-xs font-semibold text-white inline-flex items-center gap-2 transition-colors"
          >
            <span>Lihat Profil &amp; Kartu</span>
            <ArrowUpRight className="w-4 h-4 text-[#8E97B4]" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setSelectedOption(rules[0] || null);
              setSelectedTarget(null);
              setTargetQuery("");
              setConnectNotes("");
              setConnectModalOpen(true);
            }}
            disabled={rules.length === 0}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Hubungkan Entitas Baru</span>
          </button>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            toast.type === "success"
              ? "bg-[#2BB673]/10 border-[#2BB673]/30 text-[#2BB673]"
              : "bg-[#F04438]/10 border-[#F04438]/30 text-[#F87171]"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {toast.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span className="font-medium">{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
            className="text-current opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Profile Context Switcher (1 Personal + Co-Managed Organizations) */}
      <section className="rounded-2xl bg-[#0C0C26] border border-[#242456] p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3.5">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#FF4D79]" />
            <h2 className="text-xs font-mono font-semibold uppercase tracking-wider text-[#C8CEEA]">
              Profil yang Anda Kelola ({managedProfiles.length})
            </h2>
          </div>
          <Link
            href="/onboarding?mode=org"
            className="text-xs font-bold text-[#FF4D79] hover:text-white inline-flex items-center gap-1 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Daftarkan Organisasi (Tim / Komunitas / Venue / Kampus / Sekolah)</span>
          </Link>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {managedProfiles.map((mp) => {
            const isSelected = mp.id === activeProfile.id;
            return (
              <button
                key={mp.id}
                type="button"
                onClick={() => handleSwitchProfile(mp.id)}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[#1D1D4A] border-[#D91147] text-white"
                    : "bg-[#14143A] border-[#242456] text-[#C8CEEA] hover:border-white/25"
                }`}
              >
                <div className="w-8 h-8 rounded-lg overflow-hidden bg-[#05051A] border border-white/10 shrink-0">
                  {mp.avatarUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={mp.avatarUrl} alt={mp.displayName} className="w-full h-full object-cover" />
                  ) : (
                    <InitialsAvatar name={mp.displayName} entityType={mp.entityType} size="full" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold truncate max-w-[160px]">{mp.displayName}</span>
                    {mp.verificationStatus === "verified" && (
                      <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-[#8E97B4]">
                    {ENTITY_LABELS[mp.entityType] || mp.entityType}
                    {mp.managerRole === "manager" ? " • Co-Manager" : " • Pemilik"}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-xl bg-[#14143A] border border-[#242456]">
          <span className="text-xs text-[#8E97B4] block">Permintaan Masuk</span>
          <span className="font-heading text-3xl font-bold text-[#D4AF37] mt-1 block">
            {incomingPending.length}
          </span>
        </div>
        <div className="p-4 rounded-xl bg-[#14143A] border border-[#242456]">
          <span className="text-xs text-[#8E97B4] block">Pengajuan Keluar</span>
          <span className="font-heading text-3xl font-bold text-white mt-1 block">
            {outgoingPending.length}
          </span>
        </div>
        <div className="p-4 rounded-xl bg-[#14143A] border border-[#242456]">
          <span className="text-xs text-[#8E97B4] block">Koneksi Aktif</span>
          <span className="font-heading text-3xl font-bold text-[#2BB673] mt-1 block">
            {activeRelations.length}
          </span>
        </div>
        <div className="p-4 rounded-xl bg-[#14143A] border border-[#242456]">
          <span className="text-xs text-[#8E97B4] block">Saluran Relasi Tersedia</span>
          <span className="font-heading text-3xl font-bold text-[#FF4D79] mt-1 block">
            {rules.length}
          </span>
        </div>
      </div>

      {/* Main Grid: Relations Inbox + Sidebar (Co-Manager & Guide) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 Columns: Tabs & Relation Cards */}
        <div className="lg:col-span-2 rounded-2xl bg-[#0C0C26] border border-[#242456] overflow-hidden">
          {/* Tabs Bar */}
          <div className="flex overflow-x-auto border-b border-[#242456] px-2 pt-2 gap-1">
            {(
              [
                { id: "incoming", label: "Permintaan Masuk", count: incomingPending.length },
                { id: "outgoing", label: "Pengajuan Keluar", count: outgoingPending.length },
                { id: "active", label: "Koneksi Aktif", count: activeRelations.length },
                { id: "history", label: "Riwayat", count: history.length },
              ] as const
            ).map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[44px] px-4 py-2.5 text-xs font-bold whitespace-nowrap border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
                    selected
                      ? "border-[#D91147] text-white"
                      : "border-transparent text-[#8E97B4] hover:text-white"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-mono ${
                      selected
                        ? "bg-[#D91147] text-white"
                        : "bg-[#14143A] text-[#8E97B4]"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          <div className="p-4 sm:p-5 flex flex-col gap-3">
            {currentList.length === 0 ? (
              <div className="py-12 px-4 text-center flex flex-col items-center gap-3">
                <Network className="w-8 h-8 text-[#8E97B4]/60" />
                <p className="text-sm font-semibold text-white">
                  {activeTab === "incoming" && "Belum ada permintaan masuk yang menunggu persetujuan."}
                  {activeTab === "outgoing" && "Belum ada pengajuan keluar yang menunggu jawaban."}
                  {activeTab === "active" && "Belum ada koneksi ekosistem aktif untuk profil ini."}
                  {activeTab === "history" && "Belum ada riwayat koneksi sebelumnya."}
                </p>
                <p className="text-xs text-[#8E97B4] max-w-md">
                  Klik tombol Hubungkan Entitas Baru untuk mencari tim, atlet, pelatih, komunitas,
                  venue, kampus, atau sekolah yang ingin dihubungkan.
                </p>
              </div>
            ) : (
              currentList.map((item) => {
                const other = item.otherProfile;
                const statusInfo = STATUS_LABELS[item.status] || STATUS_LABELS.ended;
                const isBusy = busyId === item.id;

                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl bg-[#14143A] border border-[#242456] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <Link
                        href={`/${other.entityType}/${other.slug}`}
                        className="w-12 h-12 rounded-xl overflow-hidden bg-[#05051A] border border-white/10 shrink-0"
                      >
                        {other.avatarUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={other.avatarUrl}
                            alt={other.displayName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <InitialsAvatar
                            name={other.displayName}
                            entityType={other.entityType}
                            size="full"
                          />
                        )}
                      </Link>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/${other.entityType}/${other.slug}`}
                            className="text-sm font-bold text-white hover:text-[#FF4D79] transition-colors truncate"
                          >
                            {other.displayName}
                          </Link>
                          {other.verificationStatus === "verified" && (
                            <ShieldCheck className="w-4 h-4 text-[#D4AF37] shrink-0" />
                          )}
                          <span
                            className={`px-2 py-0.5 rounded border text-[11px] font-mono ${statusInfo.tone}`}
                          >
                            {statusInfo.label}
                          </span>
                        </div>
                        <div className="text-xs text-[#8E97B4] mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="font-mono text-[#C8CEEA]">
                            {ENTITY_LABELS[other.entityType] || other.entityType}
                          </span>
                          <span>•</span>
                          <span>
                            Relasi: {RELATION_LABELS[item.relationType] || item.relationType}
                          </span>
                          {other.esportId && (
                            <>
                              <span>•</span>
                              <span className="font-mono">{other.esportId}</span>
                            </>
                          )}
                        </div>
                        {item.notes && (
                          <p className="text-xs text-[#C8CEEA] mt-2 bg-[#0C0C26] border border-[#242456] rounded-lg px-3 py-1.5">
                            &ldquo;{item.notes}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Action Controls */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {activeTab === "incoming" && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRespond(item.id, "approve")}
                            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#2BB673] hover:bg-[#239960] disabled:opacity-50 text-[#05051A] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            <span>Setujui</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRespond(item.id, "reject")}
                            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#0C0C26] hover:bg-[#F04438]/20 border border-[#F04438]/40 text-[#F87171] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Tolak</span>
                          </button>
                        </>
                      )}

                      {activeTab === "outgoing" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleCancel(item.id)}
                          className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#0C0C26] hover:bg-[#1D1D4A] border border-[#242456] text-[#C8CEEA] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-[#F87171]" />
                          )}
                          <span>Batalkan</span>
                        </button>
                      )}

                      {activeTab === "active" && (
                        <>
                          <Link
                            href={`/${other.entityType}/${other.slug}`}
                            className="min-h-[40px] px-3 py-2 rounded-lg bg-[#0C0C26] hover:bg-[#1D1D4A] border border-[#242456] text-xs font-semibold text-white inline-flex items-center gap-1"
                          >
                            <span>Profil</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleEnd(item.id, other.displayName)}
                            className="min-h-[40px] px-3 py-2 rounded-lg bg-[#0C0C26] hover:bg-[#F04438]/15 border border-[#242456] hover:border-[#F04438]/40 text-xs font-semibold text-[#8E97B4] hover:text-[#F87171] inline-flex items-center gap-1 cursor-pointer"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                            <span>Akhiri</span>
                          </button>
                        </>
                      )}

                      {activeTab === "history" && (
                        <Link
                          href={`/${other.entityType}/${other.slug}`}
                          className="min-h-[40px] px-3 py-2 rounded-lg bg-[#0C0C26] hover:bg-[#1D1D4A] border border-[#242456] text-xs font-semibold text-[#C8CEEA] inline-flex items-center gap-1"
                        >
                          <span>Kunjungi Profil</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Sidebar: Co-Manager Panel (Orgs) + 7-Entity Rules Guide */}
        <div className="flex flex-col gap-5">
          {/* Co-Manager Access Panel (Organization profiles only) */}
          {!activeProfile.isPersonal && (
            <section className="rounded-2xl bg-[#0C0C26] border border-[#242456] p-5 flex flex-col gap-4">
              <div>
                <div className="flex items-center gap-2 text-white">
                  <Users className="w-4 h-4 text-[#FF4D79]" />
                  <h2 className="font-heading text-base font-bold uppercase tracking-wide">
                    Pengurus Organisasi (Co-Manager)
                  </h2>
                </div>
                <p className="text-xs text-[#8E97B4] mt-1">
                  Tambahkan akun pengurus lain agar dapat membantu mengelola roster dan kemitraan{" "}
                  <strong className="text-white">{activeProfile.displayName}</strong>.
                </p>
              </div>

              {loadingManagers ? (
                <div className="py-4 flex items-center justify-center text-xs text-[#8E97B4] gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memuat daftar pengurus...</span>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {managers.map((m) => (
                    <div
                      key={m.id}
                      className="p-3 rounded-xl bg-[#14143A] border border-[#242456] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-white block truncate">
                          {m.displayName}
                        </span>
                        <span className="text-[11px] font-mono text-[#8E97B4] block truncate">
                          {m.email}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 rounded bg-[#0C0C26] border border-[#242456] text-[11px] font-mono text-[#C8CEEA]">
                          {m.role === "owner" ? "Pemilik" : "Co-Manager"}
                        </span>
                        {activeProfile.managerRole === "owner" && m.role !== "owner" && (
                          <button
                            type="button"
                            onClick={() => handleRemoveManager(m.accountId, m.email)}
                            aria-label={`Hapus pengurus ${m.email}`}
                            className="p-1.5 rounded-lg text-[#8E97B4] hover:text-[#F87171] hover:bg-[#0C0C26] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeProfile.managerRole === "owner" && (
                <form onSubmit={handleAddManager} className="flex flex-col gap-2 pt-2 border-t border-[#242456]">
                  <label className="text-xs font-semibold text-[#C8CEEA]">
                    Tambah Co-Manager (Email Terdaftar)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      required
                      value={newManagerEmail}
                      onChange={(e) => setNewManagerEmail(e.target.value)}
                      placeholder="pengurus@email.com"
                      className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#14143A] border border-[#242456] text-xs text-white placeholder:text-[#8E97B4] outline-none focus:border-[#D91147]"
                    />
                    <button
                      type="submit"
                      disabled={savingManager}
                      className="min-h-[42px] px-3.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {savingManager ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <UserPlus className="w-3.5 h-3.5" />
                      )}
                      <span>Tambah</span>
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}

          {/* Contextual 7-Entity Rules Reference */}
          <section className="rounded-2xl bg-[#0C0C26] border border-[#242456] p-5">
            <button
              type="button"
              onClick={() => setGuideOpen(!guideOpen)}
              className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#D4AF37]" />
                <h2 className="font-heading text-base font-bold uppercase tracking-wide text-white">
                  Panduan Aturan 8 Entitas
                </h2>
              </div>
              {guideOpen ? (
                <ChevronUp className="w-4 h-4 text-[#8E97B4]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#8E97B4]" />
              )}
            </button>
            <p className="text-xs text-[#8E97B4] mt-1.5">
              Setiap koneksi bersifat dua arah, tercatat pada kedua profil, dan otomatis memperbarui
              Kartu Digital ESPORT ID.
            </p>

            {guideOpen && (
              <div className="mt-4 pt-4 border-t border-[#242456] flex flex-col gap-3">
                {SEVEN_ENTITY_GUIDE.map((item) => (
                  <div
                    key={item.pair}
                    className="p-3 rounded-xl bg-[#14143A] border border-[#242456]"
                  >
                    <span className="text-xs font-bold text-white block">{item.pair}</span>
                    <p className="text-xs text-[#8E97B4] mt-1 leading-relaxed">{item.rule}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Modal: Connect New Entity */}
      {connectModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#05051A]/85"
          role="dialog"
          aria-modal="true"
          aria-labelledby="connect-modal-heading"
        >
          <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#0C0C26] border border-[#242456] p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setConnectModalOpen(false)}
              aria-label="Tutup modal"
              className="absolute top-4 right-4 w-9 h-9 rounded-lg flex items-center justify-center text-[#8E97B4] hover:text-white hover:bg-[#14143A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3
              id="connect-modal-heading"
              className="font-heading text-xl font-bold uppercase tracking-wide text-white mb-1"
            >
              Hubungkan Entitas Baru
            </h3>
            <p className="text-xs text-[#8E97B4] mb-5">
              Mengirim atas nama <strong className="text-white">{activeProfile.displayName}</strong> (
              {ENTITY_LABELS[activeProfile.entityType] || activeProfile.entityType}).
            </p>

            <form onSubmit={handleSubmitConnect} className="flex flex-col gap-4">
              {/* Step 1: Select Rule / Direction */}
              <div>
                <label className="block text-xs font-semibold text-[#C8CEEA] mb-1.5">
                  1. Pilih Jenis Koneksi (Pengajuan atau Undangan)
                </label>
                <select
                  value={selectedOption ? `${selectedOption.ruleId}:${selectedOption.mode}` : ""}
                  onChange={(e) => {
                    const found = rules.find((r) => `${r.ruleId}:${r.mode}` === e.target.value) || null;
                    setSelectedOption(found);
                    setSelectedTarget(null);
                  }}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#14143A] border border-[#242456] text-sm text-white outline-none focus:border-[#D91147]"
                >
                  {rules.map((opt) => (
                    <option
                      key={`${opt.ruleId}:${opt.mode}`}
                      value={`${opt.ruleId}:${opt.mode}`}
                      className="bg-[#0C0C26]"
                    >
                      {opt.actionLabel} ({opt.mode === "invite" ? "Undangan" : "Pengajuan"})
                    </option>
                  ))}
                </select>
                {selectedOption && (
                  <p className="text-xs text-[#8E97B4] mt-1.5">{selectedOption.description}</p>
                )}
              </div>

              {/* Step 2: Search Target */}
              {selectedOption && (
                <div>
                  <label className="block text-xs font-semibold text-[#C8CEEA] mb-1.5">
                    2. Cari {ENTITY_LABELS[selectedOption.counterpartyEntityType]} Tujuan
                  </label>
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#8E97B4] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={targetQuery}
                      onChange={(e) => setTargetQuery(e.target.value)}
                      placeholder="Ketik nama, IGN, atau ESPORT ID..."
                      className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#14143A] border border-[#242456] text-sm text-white placeholder:text-[#8E97B4] outline-none focus:border-[#D91147]"
                    />
                  </div>

                  {/* Results list */}
                  <div className="mt-2.5 max-h-56 overflow-y-auto rounded-xl bg-[#05051A] border border-[#242456] divide-y divide-[#242456]">
                    {searchingTargets ? (
                      <div className="p-4 flex items-center justify-center gap-2 text-xs text-[#8E97B4]">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Mencari profil yang cocok...</span>
                      </div>
                    ) : targetResults.length === 0 ? (
                      <div className="p-4 text-center text-xs text-[#8E97B4]">
                        Tidak ada {ENTITY_LABELS[selectedOption.counterpartyEntityType]} yang cocok
                        {selectedOption.gameMatchRequired ? " pada cabang game yang sama" : ""}.
                      </div>
                    ) : (
                      targetResults.map((t) => {
                        const isPicked = selectedTarget?.id === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setSelectedTarget(t)}
                            className={`w-full p-3 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                              isPicked ? "bg-[#1D1D4A]" : "hover:bg-[#14143A]"
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-lg overflow-hidden bg-[#14143A] border border-white/10 shrink-0">
                                {t.avatarUrl ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={t.avatarUrl}
                                    alt={t.displayName}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <InitialsAvatar
                                    name={t.displayName}
                                    entityType={t.entityType as any}
                                    size="full"
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-bold text-white truncate">
                                    {t.displayName}
                                  </span>
                                  {t.verificationStatus === "verified" && (
                                    <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                                  )}
                                </div>
                                <span className="text-[11px] font-mono text-[#8E97B4] block truncate">
                                  {t.ign ? `@${t.ign} • ` : ""}
                                  {t.esportId}
                                </span>
                              </div>
                            </div>
                            {isPicked && (
                              <CheckCircle2 className="w-4 h-4 text-[#2BB673] shrink-0" />
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* Step 3: Optional Notes */}
              <div>
                <label className="block text-xs font-semibold text-[#C8CEEA] mb-1.5">
                  3. Catatan (Opsional)
                </label>
                <textarea
                  rows={2}
                  maxLength={240}
                  value={connectNotes}
                  onChange={(e) => setConnectNotes(e.target.value)}
                  placeholder="Tuliskan posisi, jadwal, atau pesan singkat untuk penerima..."
                  className="w-full p-3 rounded-xl bg-[#14143A] border border-[#242456] text-sm text-white placeholder:text-[#8E97B4] outline-none focus:border-[#D91147] resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#242456]">
                <button
                  type="button"
                  onClick={() => setConnectModalOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-xs font-semibold text-[#C8CEEA] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!selectedTarget || submittingConnect}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  {submittingConnect ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Mengirim...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Kirim Sekarang</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
