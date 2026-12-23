"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Link2,
  CheckCircle2,
  Clock,
  X,
  AlertTriangle,
  Loader2,
  Send,
  UserPlus,
  Building2,
  ArrowRight,
  Gamepad2,
} from "lucide-react";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import type { ManagedProfileSummary } from "@/lib/services/managed-profiles";
import type {
  ActiveRelationItem,
  ApplicableRelationOption,
  RelationRuleItem,
} from "@/lib/services/relations";
import { requestRelationAction } from "@/app/actions/relations";
import { OFFICIAL_GAMES } from "@/data/games";
import { createClient } from "@/lib/supabase/client";

const ENTITY_LABEL: Record<string, string> = {
  player: "Atlet",
  coach: "Pelatih",
  team: "Tim",
  community: "Komunitas",
  venue: "Venue",
  campus: "Kampus",
  school: "Sekolah",
  organizer: "Event Organizer",
};

interface EcosystemApiResponse {
  profile: ManagedProfileSummary | null;
  managedProfiles: ManagedProfileSummary[];
  rules: ApplicableRelationOption[];
  allRules: RelationRuleItem[];
  active: ActiveRelationItem[];
  incomingPending: ActiveRelationItem[];
  outgoingPending: ActiveRelationItem[];
}

interface CatalogGameItem {
  id: string;
  name: string;
  slug?: string;
  shortName?: string;
}

function getGameNameById(
  gameId?: string | null,
  liveGames?: CatalogGameItem[]
): string {
  if (!gameId) return "Belum diatur";
  const needle = gameId.toLowerCase();
  if (liveGames && liveGames.length > 0) {
    const liveMatch = liveGames.find(
      (g) =>
        g.id === gameId ||
        g.slug === gameId ||
        g.name.toLowerCase() === needle
    );
    if (liveMatch) return liveMatch.name;
  }
  const found = OFFICIAL_GAMES.find(
    (g) => g.id === gameId || g.slug === gameId || g.name.toLowerCase() === needle
  );
  return found ? found.name : gameId;
}

function getDefaultGuestCtaLabel(targetType: string): string {
  switch (targetType) {
    case "team":
      return "Ajukan Gabung Tim";
    case "player":
      return "Undang ke Roster / Komunitas";
    case "coach":
      return "Undang Jadi Pelatih";
    case "community":
      return "Gabung Komunitas";
    case "venue":
      return "Ajukan Basecamp / Markas";
    case "campus":
      return "Hubungkan ke Kampus";
    case "school":
      return "Hubungkan ke Sekolah";
    case "organizer":
      return "Ajukan Kemitraan EO";
    default:
      return "Hubungkan Ekosistem";
  }
}

const STRICT_GAME_MATCH_RULES = new Set([
  "player:team:anggota",
  "coach:team:pelatih",
]);

function computeMatchingOptions(
  allRules: RelationRuleItem[],
  actingType: string,
  targetType: string
): ApplicableRelationOption[] {
  const options: ApplicableRelationOption[] = [];

  for (const r of allRules) {
    if (!r.isActive || r.sourceEntityType === r.targetEntityType) continue;
    const ruleKey = `${r.sourceEntityType}:${r.targetEntityType}:${r.relationType}`;
    const isStrictTeamPair = STRICT_GAME_MATCH_RULES.has(ruleKey);
    const effectiveGameMatch = isStrictTeamPair ? true : r.gameMatchRequired;

    // Request mode: acting is canonical source, target is canonical target
    if (r.sourceEntityType === actingType && r.targetEntityType === targetType) {
      options.push({
        ruleId: r.id,
        relationType: r.relationType,
        mode: "request",
        actingEntityType: actingType as any,
        counterpartyEntityType: targetType as any,
        canonicalSourceType: r.sourceEntityType,
        canonicalTargetType: r.targetEntityType,
        maxActiveLimit: r.maxActiveLimit,
        targetMaxActiveLimit: r.targetMaxActiveLimit,
        gameMatchRequired: effectiveGameMatch,
        requiresApproval: r.requiresApproval,
        actionLabel:
          r.relationType === "anggota" && targetType === "team"
            ? "Ajukan Gabung Roster Tim"
            : r.relationType === "anggota" && targetType === "community"
            ? "Ajukan Gabung Komunitas"
            : r.relationType === "pelatih"
            ? "Ajukan Jadi Pelatih Tim"
            : r.relationType === "basecamp"
            ? "Ajukan Basecamp Latihan"
            : r.relationType === "markas"
            ? "Ajukan Markas Komunitas"
            : r.relationType === "naungan"
            ? "Ajukan Naungan Komunitas"
            : r.relationType === "mewakili"
            ? "Ajukan Tim Perwakilan"
            : r.relationType === "kerja_sama"
            ? "Ajukan Kemitraan"
            : `Ajukan Koneksi (${r.relationType.replace(/_/g, " ")})`,
        description: effectiveGameMatch
          ? "Wajib satu cabang game yang sama dengan divisi tim dan persetujuan dua arah."
          : "Memerlukan persetujuan dua arah dari pihak terkait.",
      });
    }
    // Invite mode: acting is canonical target, target is canonical source
    if (r.targetEntityType === actingType && r.sourceEntityType === targetType) {
      options.push({
        ruleId: r.id,
        relationType: r.relationType,
        mode: "invite",
        actingEntityType: actingType as any,
        counterpartyEntityType: targetType as any,
        canonicalSourceType: r.sourceEntityType,
        canonicalTargetType: r.targetEntityType,
        maxActiveLimit: r.maxActiveLimit,
        targetMaxActiveLimit: r.targetMaxActiveLimit,
        gameMatchRequired: effectiveGameMatch,
        requiresApproval: r.requiresApproval,
        actionLabel:
          r.relationType === "anggota" && actingType === "team"
            ? "Undang Atlet ke Roster"
            : r.relationType === "anggota" && actingType === "community"
            ? "Undang Jadi Anggota Komunitas"
            : r.relationType === "pelatih"
            ? "Undang Pelatih untuk Tim"
            : r.relationType === "basecamp"
            ? "Undang Tim Jadikan Basecamp"
            : r.relationType === "markas"
            ? "Undang Komunitas Jadikan Markas"
            : r.relationType === "naungan"
            ? "Undang Tim Masuk Naungan"
            : r.relationType === "mewakili"
            ? "Undang Tim Mewakili Institusi"
            : r.relationType === "kerja_sama"
            ? "Undang Kemitraan Resmi"
            : `Undang Koneksi (${r.relationType.replace(/_/g, " ")})`,
        description: effectiveGameMatch
          ? "Undangan resmi dua arah. Wajib cabang game utama yang sama dengan divisi tim."
          : "Undangan resmi dua arah dari organisasi Anda.",
      });
    }
  }

  return options;
}

interface ConnectEntityButtonProps {
  targetProfile: UnifiedProfileDetail;
  isOwner?: boolean;
  className?: string;
}

export function ConnectEntityButton({
  targetProfile,
  isOwner = false,
  className = "",
}: ConnectEntityButtonProps) {
  const router = useRouter();
  const [authState, setAuthState] = useState<"loading" | "guest" | "authenticated">("loading");
  const [ecoData, setEcoData] = useState<EcosystemApiResponse | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [selectedActingId, setSelectedActingId] = useState<string>("");
  const [selectedOptionKey, setSelectedOptionKey] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [liveGames, setLiveGames] = useState<CatalogGameItem[]>([]);

  useEffect(() => {
    if (!modalOpen || liveGames.length > 0) return;
    let active = true;
    fetch("/api/games", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && Array.isArray(json?.games)) {
          setLiveGames(json.games);
        }
      })
      .catch(() => {
        // Fallback ke OFFICIAL_GAMES
      });
    return () => {
      active = false;
    };
  }, [modalOpen, liveGames.length]);

  useEffect(() => {
    if (!modalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen]);

  useEffect(() => {
    if (isOwner) return;
    let active = true;

    const supabase = createClient();
    supabase.auth
      .getUser()
      .then(async ({ data }) => {
        if (!active) return;
        if (!data?.user) {
          setAuthState("guest");
          return;
        }
        const res = await fetch("/api/ecosystem", { cache: "no-store" });
        if (!active) return;
        if (res.status === 401 || !res.ok) {
          setAuthState("guest");
          return;
        }
        const json = await res.json();
        setEcoData(json);
        setAuthState("authenticated");
      })
      .catch(() => {
        if (active) setAuthState("guest");
      });

    return () => {
      active = false;
    };
  }, [isOwner, targetProfile.id]);

  // All managed profiles of the viewer that are NOT the target profile itself
  const candidateProfiles = useMemo(() => {
    return (ecoData?.managedProfiles || []).filter((p) => p.id !== targetProfile.id);
  }, [ecoData, targetProfile.id]);

  // Pre-compute compatible (actingProfile, options) pairs
  const compatibleProfiles = useMemo(() => {
    const allRules = ecoData?.allRules || [];
    return candidateProfiles
      .map((mp) => ({
        profile: mp,
        options: computeMatchingOptions(allRules, mp.entityType, targetProfile.entityType),
      }))
      .filter((entry) => entry.options.length > 0);
  }, [candidateProfiles, ecoData, targetProfile.entityType]);

  // Initialize default selection when modal opens or compatible list loads
  useEffect(() => {
    if (compatibleProfiles.length > 0) {
      const currentValid = compatibleProfiles.find((c) => c.profile.id === selectedActingId);
      const chosen = currentValid || compatibleProfiles[0];
      setSelectedActingId(chosen.profile.id);
      if (chosen.options.length > 0) {
        const firstOpt = chosen.options[0];
        setSelectedOptionKey(`${firstOpt.ruleId}:${firstOpt.mode}`);
      }
    }
  }, [compatibleProfiles, selectedActingId]);

  const selectedEntry = compatibleProfiles.find((c) => c.profile.id === selectedActingId);
  const selectedOption = selectedEntry?.options.find(
    (o) => `${o.ruleId}:${o.mode}` === selectedOptionKey
  );

  const hasBlockingGameMismatch = Boolean(
    selectedOption?.gameMatchRequired &&
      (!selectedEntry?.profile.mainGameId ||
        !targetProfile.mainGameId ||
        selectedEntry.profile.mainGameId !== targetProfile.mainGameId)
  );

  const matchingSiblingDivision = useMemo(() => {
    if (
      !hasBlockingGameMismatch ||
      targetProfile.entityType !== "team" ||
      !selectedEntry?.profile.mainGameId ||
      !Array.isArray(targetProfile.siblingDivisions)
    ) {
      return null;
    }
    return (
      targetProfile.siblingDivisions.find(
        (d) => d.id !== targetProfile.id && d.mainGameId === selectedEntry.profile.mainGameId
      ) || null
    );
  }, [hasBlockingGameMismatch, targetProfile, selectedEntry]);

  if (isOwner) return null;

  // Check existing active or pending relation with targetProfile
  const existingActive = ecoData?.active?.find((r) => r.otherProfile.id === targetProfile.id);
  const existingPending =
    ecoData?.outgoingPending?.find((r) => r.otherProfile.id === targetProfile.id) ||
    ecoData?.incomingPending?.find((r) => r.otherProfile.id === targetProfile.id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEntry || !selectedOption) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await requestRelationAction({
        actingProfileId: selectedEntry.profile.id,
        targetProfileId: targetProfile.id,
        relationType: selectedOption.relationType,
        mode: selectedOption.mode,
        notes: notes.trim() || undefined,
      });

      if (res.success) {
        setFeedback({
          type: "success",
          text: res.message || "Pengajuan koneksi berhasil dikirim.",
        });
        setNotes("");
        // Refresh local ecosystem state and Next.js cache
        const refreshed = await fetch(`/api/ecosystem?profile_id=${selectedEntry.profile.id}`, {
          cache: "no-store",
        }).then((r) => r.json());
        setEcoData(refreshed);
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Gagal mengirim permintaan koneksi.",
        });
      }
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err?.message || "Terjadi kesalahan saat memproses koneksi.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Guest button -> routes cleanly to login with redirect back
  if (authState === "guest") {
    const returnPath = `/${targetProfile.entityType}/${targetProfile.slug}`;
    return (
      <Link
        href={`/login?redirectTo=${encodeURIComponent(returnPath)}`}
        className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold tracking-wide transition-colors ${className}`}
      >
        <Link2 className="w-4 h-4 shrink-0" />
        <span>{getDefaultGuestCtaLabel(targetProfile.entityType)}</span>
      </Link>
    );
  }

  if (authState === "loading") {
    return (
      <div
        className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#14143A] border border-white/10 text-xs text-[#8E97B4] ${className}`}
      >
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Memeriksa koneksi...</span>
      </div>
    );
  }

  // Already active
  if (existingActive) {
    return (
      <Link
        href="/me/ecosystem"
        className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#14143A] border border-[#2BB673]/40 text-[#2BB673] hover:bg-[#1D1D4A] text-xs font-bold transition-colors ${className}`}
      >
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>Terhubung ({existingActive.relationType.replace(/_/g, " ")})</span>
      </Link>
    );
  }

  // Pending request/invite
  if (existingPending) {
    return (
      <Link
        href="/me/ecosystem"
        className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#14143A] border border-[#D4AF37]/40 text-[#D4AF37] hover:bg-[#1D1D4A] text-xs font-bold transition-colors ${className}`}
      >
        <Clock className="w-4 h-4 shrink-0" />
        <span>Menunggu Persetujuan</span>
      </Link>
    );
  }

  const primaryLabel =
    compatibleProfiles[0]?.options[0]?.actionLabel ||
    getDefaultGuestCtaLabel(targetProfile.entityType);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setFeedback(null);
          setModalOpen(true);
        }}
        className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold tracking-wide transition-colors cursor-pointer ${className}`}
      >
        <Link2 className="w-4 h-4 shrink-0" />
        <span>{primaryLabel}</span>
      </button>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#05051A]/85"
          role="dialog"
          aria-modal="true"
          aria-labelledby="connect-entity-title"
        >
          <div className="relative w-full max-w-lg rounded-2xl bg-[#0C0C26] border border-[#242456] p-6 shadow-2xl text-left">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Tutup dialog koneksi"
              className="absolute top-4 right-4 w-9 h-9 rounded-lg flex items-center justify-center text-[#8E97B4] hover:text-white hover:bg-[#14143A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91147] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-5 pr-8">
              <div className="w-10 h-10 rounded-xl bg-[#14143A] border border-[#242456] flex items-center justify-center text-[#FF4D79] shrink-0">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h3
                  id="connect-entity-title"
                  className="font-heading text-lg font-bold uppercase tracking-wide text-white"
                >
                  Hubungkan Ekosistem
                </h3>
                <p className="text-xs text-[#8E97B4]">
                  Target: <strong className="text-white">{targetProfile.displayName}</strong> (
                  {ENTITY_LABEL[targetProfile.entityType] || targetProfile.entityType})
                </p>
              </div>
            </div>

            {feedback && (
              <div
                className={`mb-4 p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                  feedback.type === "success"
                    ? "bg-[#2BB673]/10 border-[#2BB673]/30 text-[#2BB673]"
                    : "bg-[#F04438]/10 border-[#F04438]/30 text-[#F87171]"
                }`}
              >
                {feedback.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            {candidateProfiles.length === 0 ? (
              <div className="p-5 rounded-xl bg-[#14143A] border border-[#242456] flex flex-col gap-3">
                <p className="text-sm text-white font-semibold">
                  Anda belum memiliki kartu profil terdaftar.
                </p>
                <p className="text-xs text-[#8E97B4] leading-relaxed">
                  Buat profil identitas digital Anda terlebih dahulu untuk mengajukan koneksi roster,
                  komunitas, atau kemitraan ekosistem di ESPORT SUMBAR.
                </p>
                <Link
                  href="/onboarding"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold transition-colors mt-1"
                >
                  <span>Buat Kartu Profil Sekarang</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : compatibleProfiles.length === 0 ? (
              <div className="p-5 rounded-xl bg-[#14143A] border border-[#242456] flex flex-col gap-3">
                <div className="flex items-start gap-2.5 text-[#D4AF37]">
                  <Building2 className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm text-white font-semibold">
                      Belum ada profil Anda yang dapat terhubung langsung dengan{" "}
                      {ENTITY_LABEL[targetProfile.entityType] || targetProfile.entityType}.
                    </p>
                    <p className="text-xs text-[#8E97B4] mt-1 leading-relaxed">
                      Sesuai aturan 8 entitas ESPORT SUMBAR, sesama Atlet atau Pelatih tidak terhubung
                      langsung tanpa wadah organisasi. Anda dapat mendaftarkan profil Tim, Komunitas,
                      Event Organizer, Venue, Kampus, atau Sekolah menggunakan akun yang sama (Co-Manager).
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Link
                    href="/onboarding?mode=org"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold transition-colors"
                  >
                    <span>Daftarkan Organisasi</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/me/ecosystem"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#0C0C26] border border-[#242456] hover:bg-[#1D1D4A] text-white text-xs font-semibold transition-colors"
                  >
                    <span>Buka Pusat Ekosistem</span>
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                {/* 1. Acting Profile Selector */}
                <div>
                  <label
                    htmlFor="connect-acting-profile"
                    className="block text-xs font-semibold text-[#C8CEEA] mb-1.5"
                  >
                    Bertindak Sebagai Profil
                  </label>
                  <select
                    id="connect-acting-profile"
                    value={selectedActingId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedActingId(nextId);
                      const nextEntry = compatibleProfiles.find((c) => c.profile.id === nextId);
                      if (nextEntry && nextEntry.options[0]) {
                        setSelectedOptionKey(
                          `${nextEntry.options[0].ruleId}:${nextEntry.options[0].mode}`
                        );
                      }
                    }}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#14143A] border border-[#242456] text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91147] focus:border-[#D91147] cursor-pointer"
                  >
                    {compatibleProfiles.map(({ profile }) => (
                      <option key={profile.id} value={profile.id} className="bg-[#0C0C26]">
                        {profile.displayName}
                        {profile.entityType === "team" &&
                        (profile.mainGameShort || profile.mainGameName)
                          ? ` [${profile.mainGameShort || profile.mainGameName}]`
                          : ""}{" "}
                        ({ENTITY_LABEL[profile.entityType] || profile.entityType})
                        {profile.managerRole === "manager" ? " - Co-Manager" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Relation Rule / Mode Selector */}
                {selectedEntry && (
                  <div>
                    <label className="block text-xs font-semibold text-[#C8CEEA] mb-1.5">
                      Jenis Koneksi Ekosistem
                    </label>
                    <div className="flex flex-col gap-2">
                      {selectedEntry.options.map((opt) => {
                        const key = `${opt.ruleId}:${opt.mode}`;
                        const active = selectedOptionKey === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setSelectedOptionKey(key)}
                            className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                              active
                                ? "bg-[#1D1D4A] border-[#D91147]"
                                : "bg-[#14143A] border-[#242456] hover:border-white/25"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-sm font-bold text-white">{opt.actionLabel}</span>
                              <span className="px-2 py-0.5 rounded bg-[#0C0C26] border border-[#242456] text-xs font-mono text-[#C8CEEA]">
                                {opt.mode === "invite" ? "Undangan" : "Pengajuan"}
                              </span>
                            </div>
                            <p className="text-xs text-[#8E97B4]">{opt.description}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Strict Same-Game Match Verification Box */}
                {selectedOption?.gameMatchRequired && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                      hasBlockingGameMismatch
                        ? "bg-[#F04438]/10 border-[#F04438]/40 text-[#FCA5A5]"
                        : "bg-[#14143A] border-[#2BB673]/40 text-[#C8CEEA]"
                    }`}
                  >
                    <Gamepad2
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        hasBlockingGameMismatch ? "text-[#FF6B63]" : "text-[#34D399]"
                      }`}
                    />
                    <div className="flex flex-col gap-1.5 min-w-0">
                      <span className="font-bold block text-white">
                        {hasBlockingGameMismatch
                          ? "Cabang Game Divisi Berbeda (Wajib Satu Cabang Game)"
                          : "Cabang Game Utama Cocok"}
                      </span>
                      <span className="text-[#C8CEEA] block">
                        Profil Anda:{" "}
                        <strong>
                          {selectedEntry?.profile.mainGameName ||
                            getGameNameById(selectedEntry?.profile.mainGameId, liveGames)}
                        </strong>{" "}
                        | Target:{" "}
                        <strong>
                          {targetProfile.mainGameName ||
                            getGameNameById(targetProfile.mainGameId, liveGames)}
                        </strong>
                      </span>
                      {hasBlockingGameMismatch && matchingSiblingDivision && (
                        <div className="pt-1">
                          <Link
                            href={`/team/${matchingSiblingDivision.slug}`}
                            onClick={() => setModalOpen(false)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold transition-colors"
                          >
                            <span>
                              Buka Divisi {matchingSiblingDivision.mainGameName} (
                              {matchingSiblingDivision.displayName})
                            </span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      )}
                      {hasBlockingGameMismatch && !matchingSiblingDivision && (
                        <span className="text-[#FCA5A5] leading-relaxed">
                          Koneksi roster tim wajib satu cabang game. Pemilik tim dapat membuka
                          divisi{" "}
                          {selectedEntry?.profile.mainGameName ||
                            getGameNameById(selectedEntry?.profile.mainGameId, liveGames)}{" "}
                          terlebih dahulu melalui menu Tambah Divisi Game.
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* 3. Optional Notes */}
                <div>
                  <label
                    htmlFor="connect-entity-notes"
                    className="block text-xs font-semibold text-[#C8CEEA] mb-1.5"
                  >
                    Catatan Singkat (Opsional)
                  </label>
                  <textarea
                    id="connect-entity-notes"
                    rows={2}
                    maxLength={240}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Contoh: Role Goldlaner, siap latihan rutin malam hari..."
                    className="w-full p-3 rounded-xl bg-[#14143A] border border-[#242456] text-sm text-white placeholder:text-[#8E97B4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91147] focus:border-[#D91147] resize-none"
                  />
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#242456]">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    disabled={submitting}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-xs font-semibold text-[#C8CEEA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91147] transition-colors cursor-pointer"
                  >
                    Tutup
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || hasBlockingGameMismatch || feedback?.type === "success"}
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white transition-colors cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Mengirim...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Kirim Permintaan</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
