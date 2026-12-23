"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Network,
  Plus,
  CheckCircle2,
  XCircle,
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
  Sparkles,
  Layers,
  Info,
} from "lucide-react";
import { getSpecialCardMeta } from "@esport-sumbar/domain";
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
import { MarawaTopRule } from "@/components/motion/EditorialMotion";
import { AddTeamDivisionModal } from "@/components/team/AddTeamDivisionModal";

const ENTITY_LABELS: Record<string, string> = {
  player: "Atlet",
  coach: "Pelatih",
  team: "Tim",
  community: "Komunitas",
  venue: "Venue",
  campus: "Kampus",
  school: "Sekolah",
  organizer: "Event Organizer",
};

const RELATION_LABELS: Record<string, string> = {
  anggota: "Anggota / Roster",
  pelatih: "Pelatih Tim",
  pembina: "Pembina Institusi",
  penasihat: "Penasihat Komunitas",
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
  active: { label: "Aktif", tone: "text-[#34D399] border-[#2BB673]/40 bg-[#2BB673]/10" },
  pending: { label: "Menunggu", tone: "text-[#D8A93A] border-[#D8A93A]/40 bg-[#D8A93A]/10" },
  rejected: { label: "Ditolak", tone: "text-[#FF6B63] border-[#D92D20]/40 bg-[#D92D20]/10" },
  cancelled: { label: "Dibatalkan", tone: "text-[#A8ABB6] border-white/15 bg-white/[0.04]" },
  ended: { label: "Berakhir", tone: "text-[#A8ABB6] border-white/15 bg-white/[0.04]" },
  expired: { label: "Kedaluwarsa", tone: "text-[#A8ABB6] border-white/15 bg-white/[0.04]" },
};

const EIGHT_ENTITY_GUIDE = [
  {
    pair: "Atlet <-> Tim (Roster Wajib Satu Cabang Game)",
    rule: "Koneksi roster wajib satu cabang game yang sama dengan divisi tim. Pemilik tim dapat membuka divisi game baru tanpa batas (setiap divisi memiliki Kartu Marawa, roster 0/7, dan rating ESBR OVR independen). Maks. 3 tim aktif per atlet.",
  },
  {
    pair: "Pelatih <-> Tim / Sekolah / Kampus / Komunitas",
    rule: "Pelatih wajib satu cabang game saat melatih divisi tim (maks. 5 tim), dan tetap bebas lintas cabang game untuk Pembina Sekolah/Kampus (maks. 3) atau Penasihat Komunitas.",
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
  {
    pair: "Event Organizer (EO) <-> Venue / Komunitas / Tim / Institusi",
    rule: "Event Organizer dapat menjalin kemitraan resmi dua arah bersama Venue, Komunitas, Tim, Kampus, dan Sekolah untuk penyelenggaraan turnamen.",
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
  mainGameName?: string | null;
  mainGameShort?: string | null;
  regionId?: string;
  regionName?: string | null;
  sameGame?: boolean;
  rarityTier: string;
  specialCardType?: string | null;
  specialCardLabel?: string | null;
  verificationStatus: string;
}

interface OtherGameMatchHint {
  count: number;
  samples: Array<{
    id: string;
    displayName: string;
    slug: string;
    mainGameId: string | null;
    mainGameName: string;
    mainGameShort: string | null;
  }>;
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

  const [connectModalOpen, setConnectModalOpen] = useState(false);
  const [selectedOption, setSelectedOption] = useState<ApplicableRelationOption | null>(null);
  const [targetQuery, setTargetQuery] = useState("");
  const [targetResults, setTargetResults] = useState<SearchTargetItem[]>([]);
  const [otherGameMatches, setOtherGameMatches] = useState<OtherGameMatchHint | null>(null);
  const [searchingTargets, setSearchingTargets] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState<SearchTargetItem | null>(null);
  const [connectNotes, setConnectNotes] = useState("");
  const [submittingConnect, setSubmittingConnect] = useState(false);
  const [addDivisionModalOpen, setAddDivisionModalOpen] = useState(false);

  const [managers, setManagers] = useState<ProfileManagerItem[]>([]);
  const [loadingManagers, setLoadingManagers] = useState(false);
  const [newManagerEmail, setNewManagerEmail] = useState("");
  const [savingManager, setSavingManager] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  const loadEcosystem = useCallback(
    async (profileId?: string) => {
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
    },
    [router]
  );

  useEffect(() => {
    loadEcosystem(initialProfileParam || undefined);
  }, [initialProfileParam, loadEcosystem]);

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

  useEffect(() => {
    if (!connectModalOpen) return;
    if (!selectedOption && rules.length > 0) {
      setSelectedOption(rules[0]);
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setConnectModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [connectModalOpen, selectedOption, rules]);

  useEffect(() => {
    if (!connectModalOpen || !selectedOption || !activeProfile) return;
    let cancelled = false;
    const controller = new AbortController();
    const delay = targetQuery.trim() ? 200 : 0;

    const timer = setTimeout(async () => {
      setSearchingTargets(true);
      try {
        const params = new URLSearchParams({
          type: selectedOption.counterpartyEntityType,
          source_type: activeProfile.entityType,
          relation_type: selectedOption.relationType,
          exclude: activeProfile.id,
          q: targetQuery.trim(),
        });
        if (selectedOption.gameMatchRequired) {
          params.set("strict_game", "1");
        }
        if (activeProfile.mainGameId) {
          params.set("preferred_game_id", activeProfile.mainGameId);
        }
        const res = await fetch(`/api/ecosystem/targets?${params.toString()}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const json = await res.json();
        if (!cancelled) {
          setTargetResults(Array.isArray(json.targets) ? json.targets : []);
          setOtherGameMatches(
            json?.otherGameMatches && typeof json.otherGameMatches.count === "number"
              ? json.otherGameMatches
              : null
          );
        }
      } catch (err: any) {
        if (!cancelled && err?.name !== "AbortError") {
          setTargetResults([]);
          setOtherGameMatches(null);
        }
      } finally {
        if (!cancelled) {
          setSearchingTargets(false);
        }
      }
    }, delay);

    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timer);
    };
  }, [connectModalOpen, selectedOption, targetQuery, activeProfile]);

  const handleSwitchProfile = (id: string) => {
    setActiveProfileId(id);
    setToast(null);
    if (typeof window !== "undefined") {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set("profile", id);
      window.history.replaceState(
        null,
        "",
        `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`
      );
    }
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
    const res = await endRelationAction(
      relationId,
      "Diakhiri oleh pengurus melalui Pusat Ekosistem"
    );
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="border-y border-white/12 py-14 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#D91147]" />
          <p className="text-sm text-[#A8ABB6]">Memuat Pusat Ekosistem 8 Entitas...</p>
        </div>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="border-l-4 border-[#D92D20] bg-[#13151C] p-8 flex flex-col items-start gap-4">
          <AlertTriangle className="w-7 h-7 text-[#FF6B63]" />
          <h2 className="font-heading text-2xl font-black text-[#F7F6F2] uppercase">
            Gagal Memuat Pusat Ekosistem
          </h2>
          <p className="text-sm text-[#A8ABB6]">{errorMsg}</p>
          <button
            type="button"
            onClick={() => loadEcosystem(activeProfileId || undefined)}
            className="min-h-[46px] px-5 py-2.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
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
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="border-y border-white/14 py-12 flex flex-col items-start gap-4">
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
            Tahap 01 Belum Selesai
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-black uppercase text-[#F7F6F2]">
            Mulai Bangun Koneksi Ekosistem Anda
          </h1>
          <p className="text-sm text-[#A8ABB6] max-w-xl leading-relaxed">
            Anda belum memiliki kartu profil terdaftar. Buat profil Atlet, Pelatih, atau Organisasi
            untuk mulai terhubung dengan Tim, Komunitas, Event Organizer, Venue, Kampus, dan Sekolah
            di Sumatera Barat.
          </p>
          <Link
            href="/onboarding"
            className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors mt-2"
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

  const activeClubTeamSource =
    activeProfile.entityType === "team"
      ? activeProfile
      : managedProfiles.find((m) => m.entityType === "team") || null;

  const activeClubGroupId = activeClubTeamSource
    ? activeClubTeamSource.teamGroupId || activeClubTeamSource.id
    : null;

  const activeClubDivisions = activeClubTeamSource
    ? managedProfiles
        .filter(
          (m) =>
            m.entityType === "team" &&
            (m.teamGroupId || m.id) === activeClubGroupId
        )
        .map((d) => ({
          id: d.id,
          mainGameId: d.mainGameId,
          mainGameName: d.mainGameName,
          mainGameShort: d.mainGameShort,
          slug: d.slug,
        }))
    : [];

  return (
    <div className="w-full flex flex-col">
      {/* ================================================================= */}
      {/* BAND 1: ARENA OBSIDIAN MASTHEAD + PROFILE SWITCHER + KPI STRIP    */}
      {/* ================================================================= */}
      <section className="w-full bg-[#0B0C10] border-b border-white/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-6 flex flex-col gap-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A]">
                Pusat Ekosistem Terpadu
              </span>
              <h1 className="font-heading text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#F7F6F2] mt-1">
                Koneksi 8 Entitas &amp; Roster
              </h1>
              <p className="text-sm text-[#A8ABB6] mt-1.5 max-w-2xl leading-relaxed">
                Kelola pengajuan gabung, undangan roster, afiliasi komunitas, kemitraan venue, serta
                hak pengurus (Co-Manager) organisasi dalam satu panel terpadu.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={`/${activeProfile.entityType}/${activeProfile.slug}`}
                className="min-h-[46px] px-4 py-2 rounded-lg border border-white/24 hover:bg-[#F7F6F2] hover:text-[#0B0C10] text-xs font-bold text-[#F7F6F2] inline-flex items-center gap-2 transition-colors"
              >
                <span>Lihat Profil &amp; Kartu</span>
                <ArrowUpRight className="w-4 h-4" />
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
                className="min-h-[46px] px-5 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Hubungkan Entitas Baru</span>
              </button>
            </div>
          </div>

          {/* Toast Feedback Banner */}
          {toast && (
            <div
              role="status"
              className={`p-4 border-l-4 bg-[#13151C] text-xs flex items-center justify-between gap-3 ${
                toast.type === "success"
                  ? "border-[#2BB673] text-[#34D399]"
                  : "border-[#D92D20] text-[#FF6B63]"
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

          {/* Profile Context Switcher Strip */}
          <div className="pt-5 border-t border-white/10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#D8A93A]" />
                <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-[#A8ABB6]">
                  Profil yang Anda Kelola ({managedProfiles.length})
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {activeClubTeamSource && (
                  <button
                    type="button"
                    onClick={() => setAddDivisionModalOpen(true)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1C1F29] hover:bg-[#252936] border border-[#D8A93A]/45 text-xs font-bold text-[#D8A93A] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>+ Tambah Divisi Game</span>
                  </button>
                )}
                <Link
                  href="/onboarding?mode=org"
                  className="text-xs font-bold text-[#D8A93A] hover:text-white inline-flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Daftarkan Organisasi (Tim / Komunitas / Venue / Kampus / Sekolah / EO)</span>
                </Link>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {managedProfiles.map((mp) => {
                const isSelected = mp.id === activeProfile.id;
                const gameBadge =
                  mp.mainGameShort ||
                  (mp.entityType === "team" ? mp.divisionLabel || mp.mainGameName : null);
                return (
                  <button
                    key={mp.id}
                    type="button"
                    onClick={() => handleSwitchProfile(mp.id)}
                    className={`min-h-[46px] px-3.5 py-2 rounded-lg border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#13151C] border-[#D91147] text-[#F7F6F2]"
                        : "bg-transparent border-white/14 text-[#A8ABB6] hover:border-white/35 hover:text-white"
                    }`}
                  >
                    <div className="w-8 h-8 rounded-md overflow-hidden bg-[#0B0C10] border border-white/12 shrink-0">
                      {mp.avatarUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={mp.avatarUrl}
                          alt={mp.displayName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <InitialsAvatar
                          name={mp.displayName}
                          entityType={mp.entityType}
                          size="full"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold truncate max-w-[160px]">
                          {mp.displayName}
                        </span>
                        {gameBadge && (
                          <span
                            className={`px-1.5 py-0.5 rounded font-mono text-[9.5px] font-bold uppercase shrink-0 ${
                              mp.entityType === "team"
                                ? "bg-[#D91147]/20 border border-[#D91147]/50 text-[#FF8CA8]"
                                : "bg-white/10 border border-white/15 text-[#F7F6F2]"
                            }`}
                          >
                            {gameBadge}
                          </span>
                        )}
                        {mp.verificationStatus === "verified" ? (
                          <ShieldCheck
                            className="w-3.5 h-3.5 text-[#D8A93A] shrink-0"
                            aria-label="Terverifikasi Emas"
                          />
                        ) : mp.verificationStatus === "submitted" ||
                          mp.verificationStatus === "under_review" ? (
                          <span
                            className="w-2 h-2 rounded-full bg-[#E59A2D] shrink-0"
                            title="Menunggu Verifikasi Admin"
                            aria-hidden="true"
                          />
                        ) : mp.verificationStatus === "revision_requested" ||
                          mp.verificationStatus === "rejected" ? (
                          <span
                            className="w-2 h-2 rounded-full bg-[#FF6B63] shrink-0"
                            title="Perlu Revisi / Ditolak"
                            aria-hidden="true"
                          />
                        ) : null}
                      </div>
                      <div className="text-[11px] font-mono text-[#A8ABB6]">
                        {ENTITY_LABELS[mp.entityType] || mp.entityType}
                        {mp.entityType === "team" && mp.mainGameName
                          ? ` / ${mp.mainGameName}`
                          : ""}
                        {mp.managerRole === "manager" ? " / Co-Manager" : " / Pemilik"}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Divided Hairline KPI Strip (Zero 4 Floating Metric Boxes) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-white/12 pt-5 divide-y sm:divide-y-0 sm:divide-x divide-white/12">
            <div className="py-2 sm:py-0 sm:pr-6">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#A8ABB6] block">
                Permintaan Masuk
              </span>
              <span className="font-heading text-3xl sm:text-4xl font-black text-[#D8A93A] tabular-nums mt-0.5 block">
                {incomingPending.length}
              </span>
            </div>
            <div className="py-2 sm:py-0 sm:px-6">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#A8ABB6] block">
                Pengajuan Keluar
              </span>
              <span className="font-heading text-3xl sm:text-4xl font-black text-[#F7F6F2] tabular-nums mt-0.5 block">
                {outgoingPending.length}
              </span>
            </div>
            <div className="py-2 sm:py-0 sm:px-6">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#A8ABB6] block">
                Koneksi Aktif
              </span>
              <span className="font-heading text-3xl sm:text-4xl font-black text-[#34D399] tabular-nums mt-0.5 block">
                {activeRelations.length}
              </span>
            </div>
            <div className="py-2 sm:py-0 sm:pl-6">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#A8ABB6] block">
                Saluran Tersedia
              </span>
              <span className="font-heading text-3xl sm:text-4xl font-black text-[#F7F6F2] tabular-nums mt-0.5 block">
                {rules.length}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* BAND 2: GRAPHITE WORKSPACE (RELATIONS LEDGER + SIDEBAR)           */}
      {/* ================================================================= */}
      <section className="w-full bg-[#13151C] flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 8 Columns: Architectural Tabs & Hairline Relation Rows */}
          <div className="lg:col-span-8 flex flex-col">
            <div className="flex overflow-x-auto border-b border-white/14 gap-6 scrollbar-none">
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
                    className={`min-h-[46px] pb-3 text-xs font-bold whitespace-nowrap border-b-2 -mb-[1px] transition-colors flex items-center gap-2 cursor-pointer ${
                      selected
                        ? "border-[#D91147] text-[#F7F6F2]"
                        : "border-transparent text-[#A8ABB6] hover:text-white"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-sm text-[11px] font-mono tabular-nums ${
                        selected ? "bg-[#D91147] text-white" : "bg-white/10 text-[#A8ABB6]"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {currentList.length === 0 ? (
              <div className="py-14 text-center flex flex-col items-center gap-3 border-b border-white/10">
                <Network className="w-8 h-8 text-[#A8ABB6]/60" />
                <p className="text-sm font-bold text-[#F7F6F2]">
                  {activeTab === "incoming" &&
                    "Belum ada permintaan masuk yang menunggu persetujuan."}
                  {activeTab === "outgoing" &&
                    "Belum ada pengajuan keluar yang menunggu jawaban."}
                  {activeTab === "active" &&
                    "Belum ada koneksi ekosistem aktif untuk profil ini."}
                  {activeTab === "history" && "Belum ada riwayat koneksi sebelumnya."}
                </p>
                <p className="text-xs text-[#A8ABB6] max-w-md leading-relaxed">
                  Klik tombol Hubungkan Entitas Baru untuk mencari tim, atlet, pelatih, komunitas,
                  venue, kampus, atau sekolah yang ingin dihubungkan.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/10 border-b border-white/10">
                {currentList.map((item) => {
                  const other = item.otherProfile;
                  const statusInfo = STATUS_LABELS[item.status] || STATUS_LABELS.ended;
                  const isBusy = busyId === item.id;
                  const specialMeta = other.specialCardType
                    ? getSpecialCardMeta(other.specialCardType)
                    : null;

                  return (
                    <div
                      key={item.id}
                      className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <Link
                          href={`/${other.entityType}/${other.slug}`}
                          className="w-12 h-12 rounded-lg overflow-hidden bg-[#0B0C10] border border-white/14 shrink-0"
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
                              className="text-sm font-bold text-[#F7F6F2] hover:text-[#D8A93A] transition-colors truncate"
                            >
                              {other.displayName}
                            </Link>
                            {other.verificationStatus === "verified" && (
                              <ShieldCheck className="w-4 h-4 text-[#D8A93A] shrink-0" />
                            )}
                            {specialMeta && (
                              <span
                                title={other.specialCardLabel || specialMeta.name}
                                className="inline-flex items-center gap-1 px-1.5 py-[1.5px] rounded font-mono text-[9.5px] font-extrabold uppercase border shrink-0"
                                style={{
                                  borderColor: `${specialMeta.primaryAccent}85`,
                                  color: specialMeta.primaryAccent,
                                  backgroundColor: `${specialMeta.primaryAccent}1A`,
                                }}
                              >
                                <Sparkles className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                                <span>{specialMeta.shortLabel}</span>
                              </span>
                            )}
                            <span
                              className={`px-2 py-0.5 rounded-sm border text-[10px] font-mono font-bold uppercase ${statusInfo.tone}`}
                            >
                              {statusInfo.label}
                            </span>
                          </div>
                          <div className="text-xs text-[#A8ABB6] mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="font-mono text-[#F7F6F2]">
                              {ENTITY_LABELS[other.entityType] || other.entityType}
                            </span>
                            <span>/</span>
                            <span>
                              Relasi: {RELATION_LABELS[item.relationType] || item.relationType}
                            </span>
                            {other.esportId && (
                              <>
                                <span>/</span>
                                <span className="font-mono">{other.esportId}</span>
                              </>
                            )}
                          </div>
                          {item.notes && (
                            <p className="text-xs text-[#A8ABB6] mt-2 pl-3 border-l-2 border-white/20 italic">
                              &ldquo;{item.notes}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Row Actions */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {activeTab === "incoming" && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleRespond(item.id, "approve")}
                              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#2BB673] hover:bg-[#239960] disabled:opacity-50 text-[#0B0C10] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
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
                              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#D92D20]/50 hover:bg-[#D92D20]/15 text-[#FF6B63] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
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
                            className="min-h-[40px] px-3.5 py-2 rounded-lg border border-white/18 hover:border-white/40 text-[#F7F6F2] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5 text-[#FF6B63]" />
                            )}
                            <span>Batalkan</span>
                          </button>
                        )}

                        {activeTab === "active" && (
                          <>
                            <Link
                              href={`/${other.entityType}/${other.slug}`}
                              className="min-h-[40px] px-3 py-2 rounded-lg border border-white/18 hover:bg-white/10 text-xs font-semibold text-[#F7F6F2] inline-flex items-center gap-1"
                            >
                              <span>Profil</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </Link>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleEnd(item.id, other.displayName)}
                              className="min-h-[40px] px-3 py-2 rounded-lg border border-white/14 hover:border-[#D92D20]/50 text-xs font-semibold text-[#A8ABB6] hover:text-[#FF6B63] inline-flex items-center gap-1 cursor-pointer"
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
                            className="min-h-[40px] px-3 py-2 rounded-lg border border-white/18 hover:bg-white/10 text-xs font-semibold text-[#F7F6F2] inline-flex items-center gap-1"
                          >
                            <span>Kunjungi Profil</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right 4 Columns: Co-Manager & 8-Entity Rules (Hairline Rail, Zero Nested Boxes) */}
          <aside className="lg:col-span-4 lg:border-l lg:border-white/12 lg:pl-7 flex flex-col gap-7">
            {!activeProfile.isPersonal && (
              <section className="pb-6 border-b border-white/12 flex flex-col gap-4">
                <div>
                  <div className="flex items-center gap-2 text-[#F7F6F2]">
                    <Users className="w-4 h-4 text-[#D8A93A]" />
                    <h2 className="font-heading text-lg font-black uppercase tracking-wide">
                      Pengurus Organisasi (Co-Manager)
                    </h2>
                  </div>
                  <p className="text-xs text-[#A8ABB6] mt-1 leading-relaxed">
                    Tambahkan akun pengurus lain agar dapat membantu mengelola roster dan kemitraan{" "}
                    <strong className="text-[#F7F6F2]">{activeProfile.displayName}</strong>.
                  </p>
                </div>

                {loadingManagers ? (
                  <div className="py-4 flex items-center text-xs text-[#A8ABB6] gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memuat daftar pengurus...</span>
                  </div>
                ) : (
                  <div className="divide-y divide-white/10 border-y border-white/10">
                    {managers.map((m) => (
                      <div key={m.id} className="py-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-[#F7F6F2] block truncate">
                            {m.displayName}
                          </span>
                          <span className="text-[11px] font-mono text-[#A8ABB6] block truncate">
                            {m.email}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="px-2 py-0.5 rounded-sm bg-white/10 text-[10px] font-mono text-[#F7F6F2]">
                            {m.role === "owner" ? "Pemilik" : "Co-Manager"}
                          </span>
                          {activeProfile.managerRole === "owner" && m.role !== "owner" && (
                            <button
                              type="button"
                              onClick={() => handleRemoveManager(m.accountId, m.email)}
                              aria-label={`Hapus pengurus ${m.email}`}
                              className="p-1.5 rounded-md text-[#A8ABB6] hover:text-[#FF6B63] cursor-pointer"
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
                  <form onSubmit={handleAddManager} className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-[#F7F6F2]">
                      Tambah Co-Manager (Email Terdaftar)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="email"
                        required
                        value={newManagerEmail}
                        onChange={(e) => setNewManagerEmail(e.target.value)}
                        placeholder="pengurus@email.com"
                        className="flex-1 min-h-[42px] px-3 rounded-lg bg-[#0B0C10] border border-white/16 text-xs text-[#F7F6F2] placeholder:text-[#8B8F9C] outline-none focus:border-[#D91147]"
                      />
                      <button
                        type="submit"
                        disabled={savingManager}
                        className="min-h-[42px] px-3.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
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

            {/* Collapsible 8-Entity Rules Reference */}
            <section>
              <button
                type="button"
                onClick={() => setGuideOpen(!guideOpen)}
                className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#D8A93A]" />
                  <h2 className="font-heading text-lg font-black uppercase tracking-wide text-[#F7F6F2]">
                    Panduan Aturan 8 Entitas
                  </h2>
                </div>
                {guideOpen ? (
                  <ChevronUp className="w-4 h-4 text-[#A8ABB6]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#A8ABB6]" />
                )}
              </button>
              <p className="text-xs text-[#A8ABB6] mt-1.5 leading-relaxed">
                Setiap koneksi bersifat dua arah, tercatat pada kedua profil, dan otomatis
                memperbarui Kartu Digital ESPORT ID.
              </p>

              {guideOpen && (
                <div className="mt-4 pt-3 border-t border-white/12 divide-y divide-white/10">
                  {EIGHT_ENTITY_GUIDE.map((item) => (
                    <div key={item.pair} className="py-3">
                      <span className="text-xs font-bold text-[#F7F6F2] block">{item.pair}</span>
                      <p className="text-xs text-[#A8ABB6] mt-1 leading-relaxed">{item.rule}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </aside>
        </div>
      </section>

      {/* Modal: Connect New Entity */}
      {connectModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0C10]/85 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="connect-modal-heading"
        >
          <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl bg-[#13151C] border border-white/15 shadow-panel">
            <MarawaTopRule />
            <div className="p-6">
              <button
                type="button"
                onClick={() => setConnectModalOpen(false)}
                aria-label="Tutup modal"
                className="absolute top-5 right-5 w-9 h-9 rounded-lg flex items-center justify-center text-[#A8ABB6] hover:text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91147] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <h3
                id="connect-modal-heading"
                className="font-heading text-2xl font-black uppercase tracking-wide text-[#F7F6F2] mb-1"
              >
                Hubungkan Entitas Baru
              </h3>
              <p className="text-xs text-[#A8ABB6] mb-5 flex flex-wrap items-center gap-1.5">
                <span>Mengirim atas nama</span>
                <strong className="text-[#F7F6F2]">{activeProfile.displayName}</strong>
                <span>({ENTITY_LABELS[activeProfile.entityType] || activeProfile.entityType})</span>
                {(activeProfile.mainGameShort || activeProfile.mainGameName) && (
                  <span className="px-1.5 py-0.5 rounded bg-[#D91147]/20 border border-[#D91147]/50 font-mono text-[10px] font-bold text-[#FF8CA8] uppercase">
                    {activeProfile.mainGameShort || activeProfile.mainGameName}
                  </span>
                )}
              </p>

              <form onSubmit={handleSubmitConnect} className="flex flex-col gap-4">
                <div>
                  <label
                    htmlFor="ecosystem-relation-rule"
                    className="block text-xs font-bold text-[#F7F6F2] mb-1.5"
                  >
                    1. Pilih Jenis Koneksi (Pengajuan atau Undangan)
                  </label>
                  <select
                    id="ecosystem-relation-rule"
                    value={selectedOption ? `${selectedOption.ruleId}:${selectedOption.mode}` : ""}
                    onChange={(e) => {
                      const found =
                        rules.find((r) => `${r.ruleId}:${r.mode}` === e.target.value) || null;
                      setSelectedOption(found);
                      setSelectedTarget(null);
                    }}
                    className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#0B0C10] border border-white/16 text-sm text-[#F7F6F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91147] focus:border-[#D91147] cursor-pointer"
                  >
                    {rules.map((opt) => (
                      <option
                        key={`${opt.ruleId}:${opt.mode}`}
                        value={`${opt.ruleId}:${opt.mode}`}
                        className="bg-[#0B0C10]"
                      >
                        {opt.actionLabel} ({opt.mode === "invite" ? "Undangan" : "Pengajuan"})
                      </option>
                    ))}
                  </select>
                  {selectedOption && (
                    <p className="text-xs text-[#A8ABB6] mt-1.5">{selectedOption.description}</p>
                  )}
                </div>

                {selectedOption && (
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <label
                        htmlFor="ecosystem-target-search"
                        className="block text-xs font-bold text-[#F7F6F2]"
                      >
                        2. Cari {ENTITY_LABELS[selectedOption.counterpartyEntityType]} Tujuan
                      </label>
                      {selectedOption.gameMatchRequired && (
                        <span className="px-2 py-0.5 rounded bg-[#D8A93A]/15 border border-[#D8A93A]/45 font-mono text-[10px] font-bold text-[#D8A93A]">
                          Wajib Satu Cabang: {activeProfile.mainGameName || activeProfile.mainGameShort || "Belum Diatur"}
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <Search className="w-4 h-4 text-[#A8ABB6] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="ecosystem-target-search"
                        type="text"
                        value={targetQuery}
                        onChange={(e) => setTargetQuery(e.target.value)}
                        placeholder="Ketik nama, IGN, ESPORT ID, atau kota/kabupaten..."
                        className="w-full min-h-[44px] pl-10 pr-4 rounded-lg bg-[#0B0C10] border border-white/16 text-sm text-[#F7F6F2] placeholder:text-[#8B8F9C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91147] focus:border-[#D91147]"
                      />
                    </div>

                    <div className="mt-2.5 max-h-60 overflow-y-auto rounded-lg bg-[#0B0C10] border border-white/14 divide-y divide-white/10">
                      {searchingTargets ? (
                        <div className="p-4 flex items-center justify-center gap-2 text-xs text-[#A8ABB6]">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Mencari profil yang cocok...</span>
                        </div>
                      ) : targetResults.length === 0 ? (
                        <div className="p-4 text-center text-xs text-[#A8ABB6] flex flex-col gap-2">
                          <span>
                            {selectedOption.gameMatchRequired && !activeProfile.mainGameId
                              ? "Atur cabang game utama pada menu Edit Profil terlebih dahulu sebelum terhubung ke roster tim."
                              : targetQuery.trim()
                              ? `Belum ada ${ENTITY_LABELS[selectedOption.counterpartyEntityType]} pada cabang ${activeProfile.mainGameName || "yang sama"} yang cocok dengan kata kunci tersebut.`
                              : `Belum ada ${ENTITY_LABELS[selectedOption.counterpartyEntityType]} terdaftar yang cocok saat ini.`}
                          </span>
                        </div>
                      ) : (
                        targetResults.map((t) => {
                          const isPicked = selectedTarget?.id === t.id;
                          const targetSpecialMeta = t.specialCardType
                            ? getSpecialCardMeta(t.specialCardType)
                            : null;
                          const gameBadge = t.mainGameShort || t.mainGameName || null;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => setSelectedTarget(t)}
                              className={`w-full p-3 text-left flex items-center justify-between gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D91147] cursor-pointer ${
                                isPicked ? "bg-[#D91147]/20" : "hover:bg-white/[0.04]"
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-md overflow-hidden bg-[#13151C] border border-white/12 shrink-0">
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
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-xs font-bold text-[#F7F6F2] truncate">
                                      {t.displayName}
                                    </span>
                                    {t.verificationStatus === "verified" && (
                                      <ShieldCheck className="w-3.5 h-3.5 text-[#D8A93A] shrink-0" />
                                    )}
                                    {targetSpecialMeta && (
                                      <span
                                        className="inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded font-mono text-[9px] font-extrabold uppercase border shrink-0"
                                        style={{
                                          borderColor: `${targetSpecialMeta.primaryAccent}85`,
                                          color: targetSpecialMeta.primaryAccent,
                                          backgroundColor: `${targetSpecialMeta.primaryAccent}1A`,
                                        }}
                                      >
                                        <Sparkles className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                                        <span>{targetSpecialMeta.shortLabel}</span>
                                      </span>
                                    )}
                                    {t.sameGame && (
                                      <span className="inline-flex items-center px-1.5 py-[1px] rounded font-mono text-[9.5px] font-bold uppercase border border-[#2BB673]/50 bg-[#2BB673]/15 text-[#4ADE80] shrink-0">
                                        Cabang Sama
                                      </span>
                                    )}
                                  </div>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#B8BCC8]">
                                    <span className="font-mono truncate">
                                      {t.ign ? `@${t.ign} / ` : ""}
                                      {t.esportId}
                                    </span>
                                    {gameBadge && (
                                      <span className="px-1.5 py-[0.5px] rounded bg-white/[0.08] border border-white/15 font-mono text-[10px] font-semibold text-[#F7F6F2] shrink-0">
                                        {gameBadge}
                                      </span>
                                    )}
                                    {t.regionName && (
                                      <span className="text-[11px] text-[#B8BCC8] truncate">
                                        {t.regionName}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              {isPicked && (
                                <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" />
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>

                    {selectedOption.gameMatchRequired &&
                      otherGameMatches &&
                      otherGameMatches.count > 0 &&
                      otherGameMatches.samples[0] && (
                        <div className="mt-2.5 p-3 rounded-lg bg-[#1D1910] border border-[#D8A93A]/40 text-xs text-[#F7F6F2] flex items-start gap-2.5">
                          <Info className="w-4 h-4 text-[#D8A93A] shrink-0 mt-0.5" />
                          <div className="leading-relaxed">
                            {selectedOption.counterpartyEntityType === "team" ? (
                              <>
                                Ditemukan tim{" "}
                                <strong className="text-[#D8A93A]">
                                  &apos;{otherGameMatches.samples[0].displayName}&apos;
                                </strong>{" "}
                                di divisi{" "}
                                <strong>{otherGameMatches.samples[0].mainGameName}</strong>
                                {otherGameMatches.count > 1
                                  ? ` (+${otherGameMatches.count - 1} divisi tim cabang lain)`
                                  : ""}
                                , namun cabang game profil Anda adalah{" "}
                                <strong>{activeProfile.mainGameName || "lain"}</strong>. Koneksi
                                roster wajib satu cabang game. Pemilik tim dapat membuka divisi{" "}
                                {activeProfile.mainGameName || "cabang Anda"} melalui menu{" "}
                                <strong>Tambah Divisi Game</strong>.
                              </>
                            ) : (
                              <>
                                Ditemukan {ENTITY_LABELS[selectedOption.counterpartyEntityType]}{" "}
                                <strong className="text-[#D8A93A]">
                                  &apos;{otherGameMatches.samples[0].displayName}&apos;
                                </strong>{" "}
                                di cabang{" "}
                                <strong>{otherGameMatches.samples[0].mainGameName}</strong>
                                {otherGameMatches.count > 1
                                  ? ` (+${otherGameMatches.count - 1} profil cabang lain)`
                                  : ""}
                                , namun divisi tim ini adalah{" "}
                                <strong>{activeProfile.mainGameName || "lain"}</strong>. Koneksi
                                roster wajib satu cabang game.
                              </>
                            )}
                          </div>
                        </div>
                      )}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="ecosystem-connect-notes"
                    className="block text-xs font-bold text-[#F7F6F2] mb-1.5"
                  >
                    3. Catatan (Opsional)
                  </label>
                  <textarea
                    id="ecosystem-connect-notes"
                    rows={2}
                    maxLength={240}
                    value={connectNotes}
                    onChange={(e) => setConnectNotes(e.target.value)}
                    placeholder="Tuliskan posisi, jadwal, atau pesan singkat untuk penerima..."
                    className="w-full p-3 rounded-lg bg-[#0B0C10] border border-white/16 text-sm text-[#F7F6F2] placeholder:text-[#8B8F9C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91147] focus:border-[#D91147] resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/12">
                  <button
                    type="button"
                    onClick={() => setConnectModalOpen(false)}
                    className="min-h-[44px] px-4 py-2 rounded-lg border border-white/20 hover:bg-white/10 text-xs font-bold text-[#F7F6F2] cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={!selectedTarget || submittingConnect}
                    className="min-h-[44px] px-5 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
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
        </div>
      )}
      {activeClubTeamSource && (
        <AddTeamDivisionModal
          isOpen={addDivisionModalOpen}
          onClose={() => setAddDivisionModalOpen(false)}
          sourceTeamProfileId={activeClubTeamSource.id}
          teamDisplayName={activeClubTeamSource.displayName}
          existingDivisions={activeClubDivisions}
          onCreated={(created) => {
            setToast({
              type: "success",
              text: `Divisi ${created.mainGameName} (${created.esportId}) berhasil diterbitkan dengan kartu dan rating independen.`,
            });
            loadEcosystem(created.id);
          }}
        />
      )}
    </div>
  );
}
