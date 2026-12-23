"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  X,
  Plus,
  Gamepad2,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ArrowUpRight,
  Layers,
  Sparkles,
} from "lucide-react";
import { useActiveGames } from "@/hooks/useActiveGames";
import {
  createTeamDivisionAction,
  listClubDivisionsAction,
  type CreatedTeamDivisionSummary,
} from "@/app/actions/team-divisions";
import { MarawaTopRule } from "@/components/motion/EditorialMotion";

export interface ExistingClubDivisionRef {
  id: string;
  mainGameId: string | null;
  mainGameName?: string | null;
  mainGameShort?: string | null;
  slug?: string;
}

export interface AddTeamDivisionModalProps {
  isOpen: boolean;
  onClose: () => void;
  sourceTeamProfileId: string;
  teamDisplayName: string;
  existingDivisions?: ExistingClubDivisionRef[];
  onCreated?: (created: CreatedTeamDivisionSummary) => void;
}

export function AddTeamDivisionModal({
  isOpen,
  onClose,
  sourceTeamProfileId,
  teamDisplayName,
  existingDivisions,
  onCreated,
}: AddTeamDivisionModalProps) {
  const router = useRouter();
  const { games, loading: loadingGames } = useActiveGames();

  const [fetchedDivisions, setFetchedDivisions] = useState<ExistingClubDivisionRef[]>([]);
  const [loadingDivisions, setLoadingDivisions] = useState(false);
  const [selectedGameId, setSelectedGameId] = useState<string>("");
  const [customLabel, setCustomLabel] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<CreatedTeamDivisionSummary | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setCreatedResult(null);
    setSelectedGameId("");
    setCustomLabel("");

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !sourceTeamProfileId) return;
    let active = true;
    setLoadingDivisions(true);
    listClubDivisionsAction(sourceTeamProfileId)
      .then((res) => {
        if (!active) return;
        if (res.ok && Array.isArray(res.divisions)) {
          setFetchedDivisions(
            res.divisions.map((d) => ({
              id: d.id,
              mainGameId: d.mainGameId,
              mainGameName: d.mainGameName,
              mainGameShort: d.mainGameShort,
              slug: d.slug,
            }))
          );
        }
      })
      .finally(() => {
        if (active) setLoadingDivisions(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, sourceTeamProfileId]);

  const activeDivisionGameIds = useMemo(() => {
    const set = new Set<string>();
    (existingDivisions || []).forEach((d) => {
      if (d.mainGameId) set.add(d.mainGameId);
    });
    fetchedDivisions.forEach((d) => {
      if (d.mainGameId) set.add(d.mainGameId);
    });
    if (createdResult?.mainGameId) {
      set.add(createdResult.mainGameId);
    }
    return set;
  }, [existingDivisions, fetchedDivisions, createdResult]);

  const selectedGame = useMemo(
    () => games.find((g) => g.id === selectedGameId) || null,
    [games, selectedGameId]
  );

  const availableCount = useMemo(
    () => games.filter((g) => !activeDivisionGameIds.has(g.id)).length,
    [games, activeDivisionGameIds]
  );

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGameId) {
      setErrorMsg("Pilih salah satu cabang game terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const res = await createTeamDivisionAction({
      sourceTeamProfileId,
      mainGameId: selectedGameId,
      divisionLabel: customLabel.trim() || undefined,
    });

    setSubmitting(false);

    if (res.ok && res.profile) {
      setCreatedResult(res.profile);
      setFetchedDivisions((prev) => [
        ...prev,
        {
          id: res.profile!.id,
          mainGameId: res.profile!.mainGameId,
          mainGameName: res.profile!.mainGameName,
          mainGameShort: res.profile!.mainGameShort,
          slug: res.profile!.slug,
        },
      ]);
      setSelectedGameId("");
      setCustomLabel("");
      if (onCreated) onCreated(res.profile);
      router.refresh();
    } else {
      setErrorMsg(res.error || "Gagal menambah divisi game baru.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0C10]/85 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-division-modal-title"
    >
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-[#13151C] border border-white/16 shadow-2xl text-left">
        <MarawaTopRule />

        <div className="p-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog tambah divisi"
            className="absolute top-5 right-5 w-9 h-9 rounded-lg flex items-center justify-center text-[#A8ABB6] hover:text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91147] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-start gap-3 pr-10 mb-4">
            <div className="w-10 h-10 rounded-lg bg-[#0B0C10] border border-[#D8A93A]/40 flex items-center justify-center text-[#D8A93A] shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#D8A93A] block">
                Klub Multi-Divisi Tanpa Batas
              </span>
              <h3
                id="add-division-modal-title"
                className="font-heading text-2xl font-black uppercase tracking-wide text-[#F7F6F2] mt-0.5"
              >
                Tambah Divisi Game: {teamDisplayName}
              </h3>
              <p className="text-xs text-[#A8ABB6] mt-1 leading-relaxed">
                Setiap divisi game mendapatkan Kartu Marawa, roster anggota, dan rating ESBR OVR
                terpisah secara independen.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 p-3.5 rounded-lg border-l-4 border-[#D92D20] bg-[#241215] text-xs text-[#FCA5A5] flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 text-[#FF6B63] shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {createdResult ? (
            <div className="p-5 rounded-xl bg-[#0F241B] border border-[#2BB673]/45 flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#34D399] shrink-0 mt-0.5" />
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#34D399] block">
                    Kartu Divisi Baru Resmi Diterbitkan
                  </span>
                  <h4 className="font-heading text-xl font-black uppercase text-[#F7F6F2] mt-0.5">
                    {teamDisplayName} ({createdResult.mainGameName})
                  </h4>
                  <div className="flex flex-wrap items-center gap-2 mt-2 font-mono text-xs">
                    <span className="px-2 py-0.5 rounded bg-[#0B0C10] border border-[#D8A93A]/50 text-[#D8A93A] font-bold">
                      {createdResult.esportId}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#0B0C10] border border-white/15 text-[#F7F6F2]">
                      Divisi: {createdResult.mainGameShort}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#0B0C10] border border-[#2BB673]/40 text-[#34D399]">
                      OVR Awal: 58 (Independen)
                    </span>
                  </div>
                  <p className="text-xs text-[#C6F2DC] mt-2 leading-relaxed">
                    Seluruh Co-Manager klub otomatis tersinkronisasi. Anda kini bisa mengundang
                    atlet dan pelatih khusus cabang {createdResult.mainGameName} ke divisi ini.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#2BB673]/25">
                <Link
                  href={`/me/card?profile=${createdResult.id}`}
                  onClick={onClose}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Lihat Kartu Divisi Baru</span>
                </Link>
                <Link
                  href={`/team/${createdResult.slug}`}
                  onClick={onClose}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0B0C10] hover:bg-[#1C1F29] border border-white/20 text-[#F7F6F2] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>Buka Halaman Tim Divisi</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
                {availableCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setCreatedResult(null)}
                    className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#34D399]/40 text-[#34D399] hover:bg-[#34D399]/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Divisi Lain</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              {/* Step 1: Select Active Game */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label className="text-xs font-bold text-[#F7F6F2] flex items-center gap-1.5">
                    <Gamepad2 className="w-4 h-4 text-[#D8A93A]" />
                    <span>1. Pilih Cabang Game untuk Divisi Baru</span>
                  </label>
                  <span className="font-mono text-[11px] text-[#A8ABB6]">
                    {activeDivisionGameIds.size} Aktif / {availableCount} Tersedia
                  </span>
                </div>

                {loadingGames && games.length === 0 ? (
                  <div className="p-6 rounded-lg bg-[#0B0C10] border border-white/12 flex items-center justify-center gap-2 text-xs text-[#A8ABB6]">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memuat daftar cabang game aktif...</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                    {games.map((game) => {
                      const alreadyActive = activeDivisionGameIds.has(game.id);
                      const isSelected = selectedGameId === game.id;

                      return (
                        <button
                          key={game.id}
                          type="button"
                          disabled={alreadyActive || submitting}
                          onClick={() => {
                            setSelectedGameId(game.id);
                            setErrorMsg(null);
                          }}
                          className={`min-h-[54px] p-3 rounded-lg border text-left flex items-center justify-between gap-2.5 transition-colors ${
                            alreadyActive
                              ? "bg-[#0B0C10]/60 border-white/10 text-[#6F7482] cursor-not-allowed"
                              : isSelected
                              ? "bg-[#D91147]/20 border-[#D91147] text-[#F7F6F2] cursor-pointer"
                              : "bg-[#0B0C10] border-white/14 text-[#E5E7EB] hover:border-white/35 cursor-pointer"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold uppercase shrink-0 ${
                                  alreadyActive
                                    ? "bg-white/5 text-[#6F7482]"
                                    : isSelected
                                    ? "bg-[#D91147] text-white"
                                    : "bg-white/10 text-[#D8A93A]"
                                }`}
                              >
                                {game.shortName}
                              </span>
                              <span className="text-xs font-bold truncate">{game.name}</span>
                            </div>
                            <span className="text-[10px] font-mono text-[#8B8F9C] block mt-1">
                              {game.genre} / {game.platform}
                            </span>
                          </div>

                          {alreadyActive ? (
                            <span className="px-2 py-0.5 rounded bg-[#2BB673]/15 border border-[#2BB673]/35 text-[#34D399] font-mono text-[10px] font-bold shrink-0">
                              Sudah Aktif
                            </span>
                          ) : isSelected ? (
                            <CheckCircle2 className="w-4 h-4 text-[#FF4D79] shrink-0" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                )}

                {loadingDivisions && (
                  <p className="text-[11px] text-[#8B8F9C] mt-1.5 font-mono">
                    Menyinkronkan divisi aktif klub Anda...
                  </p>
                )}
              </div>

              {/* Step 2: Optional Division Label */}
              <div>
                <label
                  htmlFor="add-division-label-input"
                  className="block text-xs font-bold text-[#F7F6F2] mb-1.5"
                >
                  2. Label Divisi Khusus (Opsional)
                </label>
                <input
                  id="add-division-label-input"
                  type="text"
                  maxLength={80}
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  placeholder={
                    selectedGame
                      ? `Default: ${selectedGame.shortName} (${selectedGame.name})`
                      : "Contoh: Divisi MLBB Ladies / Squad Utama"
                  }
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#0B0C10] border border-white/16 text-sm text-[#F7F6F2] placeholder:text-[#8B8F9C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91147] focus:border-[#D91147]"
                />
                <p className="text-[11px] text-[#8B8F9C] mt-1">
                  Biarkan kosong untuk menggunakan nama singkat cabang game secara otomatis.
                </p>
              </div>

              {/* Independence Summary */}
              <div className="p-3.5 rounded-lg bg-[#0B0C10] border border-white/12 text-xs text-[#C8CEEA] leading-relaxed">
                <strong className="text-[#D8A93A] block mb-0.5">
                  Apa yang otomatis disiapkan untuk divisi baru?
                </strong>
                Nama klub, logo, sampul, wilayah domisili, dan Co-Manager disalin otomatis.
                Divisi baru langsung memiliki Nomor ESPORT ID sendiri, Kartu Marawa sendiri,
                kuota roster 0/7 sendiri, dan rating ESBR OVR awal 58 yang berdiri terpisah.
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/12">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-white/20 hover:bg-white/10 text-xs font-bold text-[#F7F6F2] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!selectedGameId || submitting || availableCount === 0}
                  className="min-h-[44px] px-5 py-2 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Menerbitkan Kartu Divisi...</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>
                        {selectedGame
                          ? `Buat Divisi ${selectedGame.shortName}`
                          : "Terbitkan Divisi Baru"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export interface AddTeamDivisionButtonProps {
  sourceTeamProfileId: string;
  teamDisplayName: string;
  existingDivisions?: ExistingClubDivisionRef[];
  autoOpen?: boolean;
  label?: string;
  variant?: "primary" | "gold" | "outline";
  className?: string;
}

/**
 * Tombol pemicu AddTeamDivisionModal yang siap digunakan langsung dari Server Component (/me/card).
 */
export function AddTeamDivisionButton({
  sourceTeamProfileId,
  teamDisplayName,
  existingDivisions,
  autoOpen = false,
  label = "Tambah Divisi Game",
  variant = "gold",
  className = "",
}: AddTeamDivisionButtonProps) {
  const [open, setOpen] = useState(Boolean(autoOpen));

  useEffect(() => {
    if (autoOpen) {
      setOpen(true);
    }
  }, [autoOpen]);

  const variantCls =
    variant === "primary"
      ? "bg-[#D91147] hover:bg-[#B80D3B] text-white border border-transparent"
      : variant === "outline"
      ? "bg-transparent hover:bg-white/10 text-[#D8A93A] border border-[#D8A93A]/50"
      : "bg-[#1C1F29] hover:bg-[#252936] text-[#D8A93A] border border-[#D8A93A]/45";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${variantCls} ${className}`}
      >
        <Plus className="w-4 h-4 shrink-0" />
        <span>{label}</span>
      </button>

      <AddTeamDivisionModal
        isOpen={open}
        onClose={() => setOpen(false)}
        sourceTeamProfileId={sourceTeamProfileId}
        teamDisplayName={teamDisplayName}
        existingDivisions={existingDivisions}
      />
    </>
  );
}
