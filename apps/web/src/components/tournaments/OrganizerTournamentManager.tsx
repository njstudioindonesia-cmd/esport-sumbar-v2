"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Check,
  X,
  Trophy,
  Plus,
  Play,
  Award,
  Loader2,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Activity,
  Users,
  Crosshair,
  Clock,
  RefreshCw,
} from "lucide-react";
import type { TournamentDetail } from "@/lib/services/tournaments";
import {
  createTournamentMatchAction,
  finalizeTournamentPodiumAction,
  submitMatchResultAction,
  updateRegistrationStatusAction,
  updateTournamentStatusAction,
} from "@/app/actions/tournaments";

interface OrganizerTournamentManagerProps {
  tournament: TournamentDetail;
}

interface LobbyRowState {
  included: boolean;
  placement: string;
  kills: string;
  points: string;
}

function sanitizeSafeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "169.254.169.254" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function OrganizerTournamentManager({ tournament }: OrganizerTournamentManagerProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const isBattleRoyaleDefault = tournament.format === "battle_royale_points";
  const isOfficiallyRated =
    tournament.isRated && tournament.ratingApprovalStatus === "approved";

  // Create Match State
  const [matchMode, setMatchMode] = useState<"head_to_head" | "battle_royale_lobby">(
    isBattleRoyaleDefault ? "battle_royale_lobby" : "head_to_head"
  );
  const [roundName, setRoundName] = useState(
    isBattleRoyaleDefault ? "Match Lobby 1" : "Babak Penyisihan"
  );
  const [roundNumber, setRoundNumber] = useState(1);
  const [sideAId, setSideAId] = useState("");
  const [sideBId, setSideBId] = useState("");

  // Active Match Result Entry State
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);
  const [scoreA, setScoreA] = useState(2);
  const [scoreB, setScoreB] = useState(0);
  const [winnerSide, setWinnerSide] = useState<"A" | "B" | "draw">("A");
  const [mvpProfileId, setMvpProfileId] = useState("");
  const [playerStatsInput, setPlayerStatsInput] = useState<
    Record<string, { kills: string; deaths: string; assists: string; perf: string }>
  >({});
  const [lobbyInputs, setLobbyInputs] = useState<Record<string, LobbyRowState>>({});

  // Podium Finalization State
  const [firstId, setFirstId] = useState("");
  const [secondId, setSecondId] = useState("");
  const [thirdId, setThirdId] = useState("");
  const [tournMvpId, setTournMvpId] = useState("");

  const customFieldLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const f of tournament.customFields || []) {
      map.set(f.id, f.label || f.id);
    }
    return map;
  }, [tournament.customFields]);

  const activeRegs = useMemo(
    () => tournament.registrations.filter((r) => ["approved", "checked_in"].includes(r.status)),
    [tournament.registrations]
  );

  const regById = useMemo(
    () => new Map(tournament.registrations.map((r) => [r.id, r])),
    [tournament.registrations]
  );

  const allRosterPlayers = useMemo(
    () =>
      Array.from(
        new Map(
          activeRegs
            .flatMap((r) =>
              r.entryType === "solo"
                ? [{ id: r.participantProfileId, name: r.participantName }]
                : r.rosterPlayers.map((rp) => ({
                    id: rp.id,
                    name: `${rp.ign || rp.displayName} (${r.participantName})`,
                  }))
            )
            .map((x) => [x.id, x])
        ).values()
      ),
    [activeRegs]
  );

  const runAction = async (fn: () => Promise<any>, fallbackOk: string): Promise<boolean> => {
    setBusy(true);
    setBanner(null);
    try {
      const res = await fn();
      if (!res?.success) {
        setBanner({ type: "err", text: res?.error || "Gagal memproses aksi." });
        return false;
      }
      setBanner({ type: "ok", text: res?.message || fallbackOk });
      router.refresh();
      return true;
    } finally {
      setBusy(false);
    }
  };

  const editingMatch = tournament.matches.find((m) => m.id === editingMatchId) || null;

  const editingPlayers = useMemo(() => {
    if (!editingMatch) return [];
    if (editingMatch.matchMode === "battle_royale_lobby") {
      return activeRegs
        .filter((r) => lobbyInputs[r.id]?.included !== false)
        .flatMap((r) =>
          r.entryType === "solo"
            ? [{ id: r.participantProfileId, label: r.participantName, side: "Lobby" }]
            : r.rosterPlayers.map((rp) => ({
                id: rp.id,
                label: `${rp.ign || rp.displayName} (${r.participantName})`,
                side: r.participantName,
              }))
        );
    }

    const rA = editingMatch.sideARegistrationId
      ? regById.get(editingMatch.sideARegistrationId)
      : null;
    const rB = editingMatch.sideBRegistrationId
      ? regById.get(editingMatch.sideBRegistrationId)
      : null;
    const list: Array<{ id: string; label: string; side: string }> = [];
    for (const r of [
      { reg: rA, side: "Tim A" },
      { reg: rB, side: "Tim B" },
    ]) {
      if (!r.reg) continue;
      if (r.reg.entryType === "solo") {
        list.push({ id: r.reg.participantProfileId, label: r.reg.participantName, side: r.side });
      } else {
        r.reg.rosterPlayers.forEach((rp) => {
          list.push({
            id: rp.id,
            label: `${rp.ign || rp.displayName} (${r.reg!.participantName})`,
            side: r.side,
          });
        });
      }
    }
    return list;
  }, [editingMatch, activeRegs, lobbyInputs, regById]);

  const openMatchScoring = (matchId: string, mode: "head_to_head" | "battle_royale_lobby") => {
    if (editingMatchId === matchId) {
      setEditingMatchId(null);
      return;
    }
    setEditingMatchId(matchId);
    setMvpProfileId("");
    setPlayerStatsInput({});
    if (mode === "battle_royale_lobby") {
      const initialRows: Record<string, LobbyRowState> = {};
      activeRegs.forEach((reg, idx) => {
        initialRows[reg.id] = {
          included: true,
          placement: String(idx + 1),
          kills: "0",
          points: "0",
        };
      });
      setLobbyInputs(initialRows);
    } else {
      setScoreA(2);
      setScoreB(0);
      setWinnerSide("A");
    }
  };

  const handleSubmitMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMatch) return;

    if (editingMatch.matchMode === "battle_royale_lobby") {
      const includedEntries = activeRegs
        .filter((reg) => lobbyInputs[reg.id]?.included)
        .map((reg, idx) => {
          const row = lobbyInputs[reg.id];
          return {
            registrationId: reg.id,
            placement: Math.max(1, Number(row?.placement) || idx + 1),
            kills: Math.max(0, Number(row?.kills) || 0),
            points: Math.max(0, Number(row?.points) || 0),
          };
        });

      if (includedEntries.length < 2) {
        setBanner({
          type: "err",
          text: "Pilih minimal 2 peserta yang bertanding pada lobby Battle Royale ini.",
        });
        return;
      }

      const ok = await runAction(
        () =>
          submitMatchResultAction({
            tournamentId: tournament.id,
            matchId: editingMatch.id,
            scoreA: 0,
            scoreB: 0,
            winnerSide: "A",
            mvpProfileId: mvpProfileId || null,
            lobbyResults: includedEntries,
          }),
        "Hasil Lobby Battle Royale dan Kalkulasi Rating ESBR Otomatis berhasil diproses."
      );
      if (ok) {
        setEditingMatchId(null);
        setLobbyInputs({});
        setMvpProfileId("");
      }
      return;
    }

    const statsPayload = Object.entries(playerStatsInput)
      .map(([profileId, v]) => {
        const hasAny = v.kills !== "" || v.deaths !== "" || v.assists !== "" || v.perf !== "";
        if (!hasAny) return null;
        return {
          profileId,
          kills: v.kills !== "" ? Number(v.kills) : undefined,
          deaths: v.deaths !== "" ? Number(v.deaths) : undefined,
          assists: v.assists !== "" ? Number(v.assists) : undefined,
          performanceScore: v.perf !== "" ? Number(v.perf) : undefined,
          isMvp: mvpProfileId === profileId,
        };
      })
      .filter(Boolean) as any[];

    const ok = await runAction(
      () =>
        submitMatchResultAction({
          tournamentId: tournament.id,
          matchId: editingMatch.id,
          scoreA,
          scoreB,
          winnerSide,
          mvpProfileId: mvpProfileId || null,
          playerStats: statsPayload,
        }),
      "Hasil pertandingan dan Kalkulasi Rating ESBR Otomatis berhasil diproses."
    );
    if (ok) {
      setEditingMatchId(null);
      setPlayerStatsInput({});
      setMvpProfileId("");
    }
  };

  const handleSideAChange = (nextA: string) => {
    setSideAId(nextA);
    if (nextA && nextA === sideBId) {
      setSideBId("");
    }
  };

  const handleFirstPodiumChange = (nextFirst: string) => {
    setFirstId(nextFirst);
    if (nextFirst && nextFirst === secondId) setSecondId("");
    if (nextFirst && nextFirst === thirdId) setThirdId("");
  };

  const handleSecondPodiumChange = (nextSecond: string) => {
    setSecondId(nextSecond);
    if (nextSecond && nextSecond === thirdId) setThirdId("");
  };

  const canCreateMatch =
    matchMode === "battle_royale_lobby"
      ? activeRegs.length >= 2 && Boolean(roundName.trim())
      : Boolean(sideAId && sideBId && sideAId !== sideBId);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/me/organizer"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A8ABB6] hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke Workspace EO</span>
        </Link>
        <Link
          href={`/tournaments/${tournament.slug}`}
          className="text-xs font-bold text-[#D8A93A] hover:underline"
        >
          Lihat Halaman Publik Turnamen
        </Link>
      </div>

      {/* HEADER + LIFECYCLE CONTROLS */}
      <section className="p-6 rounded-2xl bg-[#13151C] border border-white/12 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-sm bg-white/10 text-[#D8A93A] text-xs font-mono font-bold">
              {tournament.gameName}
            </span>
            {isOfficiallyRated ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm bg-[#2BB673]/20 text-[#34D399] text-xs font-bold">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Kalkulasi Rating ESBR Otomatis: Aktif
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-sm bg-amber-500/15 text-amber-300 text-xs font-semibold">
                {tournament.ratingApprovalStatus === "pending_admin"
                  ? "Kalkulasi Rating ESBR: Menunggu Pengesahan Admin"
                  : "Mode Open / Non-Rated (Arsip Skor)"}
              </span>
            )}
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold uppercase text-white">
            {tournament.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "registration_open", label: "Buka Daftar" },
              { id: "registration_closed", label: "Tutup Daftar" },
              { id: "ongoing", label: "Mulai (Live)" },
              { id: "completed", label: "Selesai" },
            ] as const
          ).map((st) => (
            <button
              key={st.id}
              type="button"
              disabled={busy || tournament.status === st.id}
              onClick={() =>
                runAction(
                  () => updateTournamentStatusAction(tournament.id, st.id),
                  `Status turnamen diubah ke ${st.label}.`
                )
              }
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                tournament.status === st.id
                  ? "bg-[#D91147] text-white"
                  : "bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-[#CBD5E1]"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </section>

      {/* STATUS PENGESAHAN RATING ADMIN ESPORT SUMBAR */}
      {isOfficiallyRated && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#0F241B] border border-[#2BB673]/40 text-xs text-[#E6F7EF] flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong className="text-[#34D399] block text-sm">
              Disetujui Admin: Turnamen Resmi Ber-Rating ESBR Aktif
            </strong>
            <p className="text-[#D1FAE5] mt-0.5 leading-relaxed">
              Setiap hasil pertandingan dan finalisasi podium yang Anda input di bawah ini akan
              otomatis memproses perhitungan Rating OVR Pemain, Tim, dan Pelatih secara transparan.
            </p>
          </div>
        </div>
      )}

      {!isOfficiallyRated && tournament.ratingApprovalStatus === "pending_admin" && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#1D1910] border border-[#D8A93A]/45 text-xs text-[#F7F6F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-[#D8A93A] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <strong className="text-[#D8A93A] block text-sm">
                Pengajuan Rating ESBR Sedang Ditinjau Admin ESPORT SUMBAR
              </strong>
              <p className="text-[#E5E7EB] mt-0.5 leading-relaxed">
                Pendaftaran peserta sudah terbuka dan dapat langsung Anda terima. Begitu Admin
                mengesahkan rating turnamen ini, lencana berubah hijau dan input skor otomatis
                menghitung OVR resmi.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => router.refresh()}
            className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/18 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Periksa Status Admin</span>
          </button>
        </div>
      )}

      {!isOfficiallyRated && tournament.ratingApprovalStatus === "rejected" && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#241215] border border-[#D92D20]/40 text-xs text-[#FECACA] flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[#FF6B63] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong className="text-white block text-sm">
              Pengajuan Bobot Rating Ditolak Admin (Berjalan Mode Open / Non-Rated)
            </strong>
            <p className="text-[#FECACA]/90 mt-0.5 leading-relaxed">
              Turnamen Anda tetap aktif dan terbuka untuk peserta, pencatatan bagan, serta arsip
              skor tanpa mengubah poin OVR resmi pemain.
            </p>
          </div>
        </div>
      )}

      {banner && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center gap-2 ${
            banner.type === "ok"
              ? "bg-[#2BB673]/15 border-[#2BB673]/40 text-[#6EE7B7]"
              : "bg-rose-500/15 border-rose-500/40 text-rose-200"
          }`}
        >
          {banner.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* 1. REGISTRATIONS APPROVAL, CHECK-IN & CUSTOM ANSWERS */}
      <section className="p-6 rounded-2xl bg-[#13151C] border border-white/12 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-xl font-bold uppercase text-white">
            1. Persetujuan &amp; Check-In Peserta ({tournament.registrations.length})
          </h2>
          <span className="font-mono text-xs text-[#A8ABB6]">
            Aktif bertanding: {activeRegs.length} / {tournament.maxParticipants} Slot
          </span>
        </div>

        {tournament.registrations.length === 0 ? (
          <p className="text-xs text-[#A8ABB6]">Belum ada peserta mendaftar ke turnamen ini.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {tournament.registrations.map((reg) => {
              const customEntries = Object.entries(reg.customAnswers || {}).filter(
                ([, val]) => typeof val === "string" && val.trim().length > 0
              );

              return (
                <div
                  key={reg.id}
                  className="p-4 rounded-xl bg-[#0B0C10] border border-white/10 flex flex-col gap-3"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-heading text-lg font-bold text-white">
                          {reg.participantName}
                        </span>
                        <span className="px-2 py-0.5 rounded-sm bg-white/10 text-[10px] font-mono uppercase text-[#D8A93A]">
                          OVR {reg.participantOvr}
                        </span>
                        <span className="px-2 py-0.5 rounded-sm bg-white/10 text-[10px] font-mono uppercase text-[#CBD5E1]">
                          {reg.status}
                        </span>
                      </div>
                      {reg.rosterPlayers.length > 0 && reg.entryType !== "solo" && (
                        <p className="text-[11px] text-[#A8ABB6] mt-1">
                          Roster:{" "}
                          {reg.rosterPlayers.map((p) => p.ign || p.displayName).join(", ")}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAction(
                            () =>
                              updateRegistrationStatusAction(tournament.id, reg.id, "approved"),
                            "Peserta disetujui."
                          )
                        }
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#2BB673]/20 hover:bg-[#2BB673]/30 border border-[#2BB673]/40 text-[#34D399] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" /> Setujui
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAction(
                            () =>
                              updateRegistrationStatusAction(tournament.id, reg.id, "checked_in"),
                            "Peserta ditandai Check-In."
                          )
                        }
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#D8A93A]/20 hover:bg-[#D8A93A]/30 border border-[#D8A93A]/40 text-[#F7D774] text-xs font-bold cursor-pointer"
                      >
                        Check-In
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAction(
                            () =>
                              updateRegistrationStatusAction(tournament.id, reg.id, "rejected"),
                            "Peserta ditolak."
                          )
                        }
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" /> Tolak
                      </button>
                    </div>
                  </div>

                  {/* Render custom_answers_jsonb cleanly so EOs can inspect proof links & IDs */}
                  {customEntries.length > 0 && (
                    <div className="pt-2.5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {customEntries.map(([fieldKey, answerVal]) => {
                        const label = customFieldLabelMap.get(fieldKey) || fieldKey;
                        const safeLink = sanitizeSafeExternalUrl(answerVal);
                        return (
                          <div
                            key={fieldKey}
                            className="px-3 py-2 rounded-lg bg-[#13151C] border border-white/8 text-xs flex flex-col gap-0.5"
                          >
                            <span className="font-mono text-[10px] uppercase text-[#8B8F9C]">
                              {label}
                            </span>
                            {safeLink ? (
                              <a
                                href={safeLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#D8A93A] hover:underline font-semibold inline-flex items-center gap-1 break-all"
                              >
                                <span className="truncate">{safeLink}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                              </a>
                            ) : (
                              <span className="text-[#F7F6F2] font-medium break-words">
                                {answerVal}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. MATCH SCHEDULER & RATING SCORE INPUT */}
      <section className="p-6 rounded-2xl bg-[#13151C] border border-white/12 flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-heading text-xl font-bold uppercase text-white">
              2. Jadwal Match &amp; Input Skor (Kalkulasi Rating ESBR Otomatis)
            </h2>
            <p className="text-xs text-[#A8ABB6] mt-0.5">
              {isOfficiallyRated
                ? "Setiap match yang dikunci langsung menghitung ulang OVR Atlet, Connected Team Rating, Pelatih, dan Klasemen Publik."
                : "Turnamen ini berstatus Non-Rated atau menunggu persetujuan Admin. Skor tetap tersimpan tanpa mengubah OVR resmi."}
            </p>
          </div>

          {/* Match Mode Switcher: Head-to-Head vs Battle Royale Lobby */}
          <div
            role="tablist"
            aria-label="Pilih mode skor pertandingan"
            className="inline-flex rounded-lg bg-[#0B0C10] border border-white/12 p-1 self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={matchMode === "head_to_head"}
              onClick={() => {
                setMatchMode("head_to_head");
                if (roundName.startsWith("Match Lobby")) setRoundName("Babak Penyisihan");
              }}
              className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                matchMode === "head_to_head"
                  ? "bg-[#D91147] text-white"
                  : "text-[#A8ABB6] hover:text-white"
              }`}
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Head-to-Head</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={matchMode === "battle_royale_lobby"}
              onClick={() => {
                setMatchMode("battle_royale_lobby");
                if (roundName === "Babak Penyisihan") {
                  setRoundName(`Match Lobby ${tournament.matches.length + 1}`);
                }
              }}
              className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                matchMode === "battle_royale_lobby"
                  ? "bg-[#D91147] text-white"
                  : "text-[#A8ABB6] hover:text-white"
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Battle Royale Lobby</span>
            </button>
          </div>
        </div>

        {/* Add New Match Form */}
        <div className="p-4 rounded-xl bg-[#0B0C10] border border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-2">
            <label
              htmlFor="match-round-number"
              className="text-[10px] font-mono uppercase text-[#A8ABB6] block mb-1"
            >
              Ronde Ke-
            </label>
            <input
              id="match-round-number"
              type="number"
              min={1}
              max={99}
              value={roundNumber}
              onChange={(e) => setRoundNumber(Math.max(1, Number(e.target.value) || 1))}
              className="w-full h-10 px-3 rounded-lg bg-[#13151C] border border-white/12 text-xs text-white font-mono"
            />
          </div>

          <div className={matchMode === "battle_royale_lobby" ? "sm:col-span-6" : "sm:col-span-3"}>
            <label
              htmlFor="match-round-name"
              className="text-[10px] font-mono uppercase text-[#A8ABB6] block mb-1"
            >
              Nama Babak / Lobby
            </label>
            <input
              id="match-round-name"
              type="text"
              value={roundName}
              onChange={(e) => setRoundName(e.target.value)}
              placeholder={
                matchMode === "battle_royale_lobby"
                  ? "mis. Lobby 1 - Erangel"
                  : "mis. Quarter Final / Grand Final"
              }
              className="w-full h-10 px-3 rounded-lg bg-[#13151C] border border-white/12 text-xs text-white"
            />
          </div>

          {matchMode === "head_to_head" && (
            <>
              <div className="sm:col-span-2">
                <label
                  htmlFor="match-side-a"
                  className="text-[10px] font-mono uppercase text-[#A8ABB6] block mb-1"
                >
                  Peserta / Tim A
                </label>
                <select
                  id="match-side-a"
                  value={sideAId}
                  onChange={(e) => handleSideAChange(e.target.value)}
                  className="w-full h-10 px-2.5 rounded-lg bg-[#13151C] border border-white/12 text-xs text-white"
                >
                  <option value="">Pilih Tim/Atlet A</option>
                  {activeRegs.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.participantName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="match-side-b"
                  className="text-[10px] font-mono uppercase text-[#A8ABB6] block mb-1"
                >
                  Peserta / Tim B
                </label>
                <select
                  id="match-side-b"
                  value={sideBId}
                  onChange={(e) => setSideBId(e.target.value)}
                  className="w-full h-10 px-2.5 rounded-lg bg-[#13151C] border border-white/12 text-xs text-white"
                >
                  <option value="">Pilih Tim/Atlet B</option>
                  {activeRegs
                    .filter((r) => r.id !== sideAId)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.participantName}
                      </option>
                    ))}
                </select>
              </div>
            </>
          )}

          <button
            type="button"
            disabled={busy || !canCreateMatch}
            onClick={() =>
              runAction(
                () =>
                  createTournamentMatchAction({
                    tournamentId: tournament.id,
                    roundName,
                    roundNumber,
                    matchNumber: tournament.matches.length + 1,
                    matchMode,
                    sideARegistrationId: matchMode === "head_to_head" ? sideAId : null,
                    sideBRegistrationId: matchMode === "head_to_head" ? sideBId : null,
                  }),
                matchMode === "battle_royale_lobby"
                  ? "Match Lobby Battle Royale ditambahkan."
                  : "Jadwal pertandingan Head-to-Head ditambahkan."
              )
            }
            className={`${
              matchMode === "battle_royale_lobby" ? "sm:col-span-4" : "sm:col-span-3"
            } h-10 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer`}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>
              {matchMode === "battle_royale_lobby" ? "Tambah Match Lobby" : "Tambah Match"}
            </span>
          </button>
        </div>

        {/* Existing Matches List */}
        <div className="flex flex-col gap-3">
          {tournament.matches.length === 0 ? (
            <p className="text-xs text-[#A8ABB6]">
              Belum ada jadwal match. Setujui minimal 2 peserta di bagian atas lalu tambahkan match
              pertama.
            </p>
          ) : (
            tournament.matches.map((m) => {
              const sideA = m.sideARegistrationId ? regById.get(m.sideARegistrationId) : null;
              const sideB = m.sideBRegistrationId ? regById.get(m.sideBRegistrationId) : null;
              const isLocked = Boolean(m.ratingProcessedAt);
              const isBrMatch = m.matchMode === "battle_royale_lobby";

              return (
                <div
                  key={m.id}
                  className="p-4 rounded-xl bg-[#0B0C10] border border-white/10 flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded-sm bg-white/8 font-mono text-[10px] text-[#D8A93A]">
                        R{m.roundNumber} #{m.matchNumber}
                      </span>
                      <span className="font-mono text-[#A8ABB6]">{m.roundName}</span>
                      {isBrMatch ? (
                        <strong className="text-white">
                          Lobby Battle Royale ({m.lobbyResults.length || activeRegs.length} Tim)
                        </strong>
                      ) : (
                        <strong className="text-white">
                          {sideA?.participantName || "TBD"} ({m.scoreA}) vs ({m.scoreB}){" "}
                          {sideB?.participantName || "TBD"}
                        </strong>
                      )}
                    </div>

                    {isLocked ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#2BB673]/15 border border-[#2BB673]/30 text-[#34D399] text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {isOfficiallyRated
                            ? "Kalkulasi Rating ESBR Otomatis: Selesai & Terkunci"
                            : "Skor Tersimpan & Terkunci (Non-Rated)"}
                        </span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openMatchScoring(m.id, m.matchMode)}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#D8A93A] hover:bg-[#E5BE5E] text-[#0B0C10] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {isBrMatch ? "Input Hasil Lobby & Rating" : "Input Skor & Stat Pemain"}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Completed Battle Royale Lobby Summary */}
                  {isLocked && isBrMatch && m.lobbyResults.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-white/8">
                      {[...m.lobbyResults]
                        .sort((a, b) => a.placement - b.placement)
                        .slice(0, 6)
                        .map((lr) => {
                          const reg = regById.get(lr.registrationId);
                          return (
                            <span
                              key={lr.registrationId}
                              className="px-2.5 py-1 rounded-sm bg-[#13151C] border border-white/10 font-mono text-[11px] text-[#F7F6F2]"
                            >
                              #{lr.placement} {reg?.participantName || "Tim"} ({lr.kills}K /{" "}
                              {lr.points}P)
                            </span>
                          );
                        })}
                    </div>
                  )}

                  {/* Scoring Form: Battle Royale Lobby OR Head-to-Head */}
                  {editingMatchId === m.id && !isLocked && (
                    <form
                      onSubmit={handleSubmitMatch}
                      className="p-4 rounded-xl bg-[#13151C] border border-[#D8A93A]/35 flex flex-col gap-4"
                    >
                      {isBrMatch ? (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-mono uppercase text-[#D8A93A] font-bold">
                              Input Peringkat, Kill &amp; Poin Lobby Battle Royale
                            </span>
                            <div className="w-full sm:w-64">
                              <label
                                htmlFor="br-lobby-mvp"
                                className="text-[10px] font-mono text-[#A8ABB6] block mb-1"
                              >
                                MVP Lobby (Opsional)
                              </label>
                              <select
                                id="br-lobby-mvp"
                                value={mvpProfileId}
                                onChange={(e) => setMvpProfileId(e.target.value)}
                                className="w-full h-9 px-2.5 rounded-lg bg-[#0B0C10] border border-white/12 text-xs text-white"
                              >
                                <option value="">Tidak ditentukan</option>
                                {editingPlayers.map((ep) => (
                                  <option key={ep.id} value={ep.id}>
                                    {ep.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-1">
                            <div className="grid grid-cols-12 gap-2 px-2 text-[10px] font-mono uppercase text-[#8B8F9C]">
                              <span className="col-span-6">Peserta Lobby</span>
                              <span className="col-span-2">Rank #</span>
                              <span className="col-span-2">Kills</span>
                              <span className="col-span-2">Poin</span>
                            </div>
                            {activeRegs.map((reg, idx) => {
                              const row = lobbyInputs[reg.id] || {
                                included: true,
                                placement: String(idx + 1),
                                kills: "0",
                                points: "0",
                              };
                              return (
                                <div
                                  key={reg.id}
                                  className="p-2.5 rounded-lg bg-[#0B0C10] border border-white/10 grid grid-cols-12 gap-2 items-center text-xs"
                                >
                                  <label className="col-span-6 flex items-center gap-2 text-white font-semibold truncate cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={row.included}
                                      onChange={(e) =>
                                        setLobbyInputs((prev) => ({
                                          ...prev,
                                          [reg.id]: { ...row, included: e.target.checked },
                                        }))
                                      }
                                      className="accent-[#D91147]"
                                    />
                                    <span className="truncate">{reg.participantName}</span>
                                  </label>
                                  <input
                                    type="number"
                                    min={1}
                                    max={100}
                                    disabled={!row.included}
                                    value={row.placement}
                                    onChange={(e) =>
                                      setLobbyInputs((prev) => ({
                                        ...prev,
                                        [reg.id]: { ...row, placement: e.target.value },
                                      }))
                                    }
                                    aria-label={`Peringkat ${reg.participantName}`}
                                    className="col-span-2 h-8 px-2 rounded-md bg-[#13151C] border border-white/12 text-white font-mono disabled:opacity-40"
                                  />
                                  <input
                                    type="number"
                                    min={0}
                                    disabled={!row.included}
                                    value={row.kills}
                                    onChange={(e) =>
                                      setLobbyInputs((prev) => ({
                                        ...prev,
                                        [reg.id]: { ...row, kills: e.target.value },
                                      }))
                                    }
                                    aria-label={`Kill ${reg.participantName}`}
                                    className="col-span-2 h-8 px-2 rounded-md bg-[#13151C] border border-white/12 text-white font-mono disabled:opacity-40"
                                  />
                                  <input
                                    type="number"
                                    min={0}
                                    disabled={!row.included}
                                    value={row.points}
                                    onChange={(e) =>
                                      setLobbyInputs((prev) => ({
                                        ...prev,
                                        [reg.id]: { ...row, points: e.target.value },
                                      }))
                                    }
                                    aria-label={`Poin ${reg.participantName}`}
                                    className="col-span-2 h-8 px-2 rounded-md bg-[#13151C] border border-white/12 text-[#D8A93A] font-mono disabled:opacity-40"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <div>
                              <label className="text-[10px] font-mono text-[#A8ABB6] block mb-1">
                                Skor {sideA?.participantName || "A"}
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={scoreA}
                                onChange={(e) => setScoreA(Number(e.target.value))}
                                className="w-full h-10 px-3 rounded-lg bg-[#0B0C10] border border-white/12 text-xs text-white font-mono"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-mono text-[#A8ABB6] block mb-1">
                                Skor {sideB?.participantName || "B"}
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={scoreB}
                                onChange={(e) => setScoreB(Number(e.target.value))}
                                className="w-full h-10 px-3 rounded-lg bg-[#0B0C10] border border-white/12 text-xs text-white font-mono"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-mono text-[#A8ABB6] block mb-1">
                                Pemenang Match
                              </label>
                              <select
                                value={winnerSide}
                                onChange={(e) => setWinnerSide(e.target.value as any)}
                                className="w-full h-10 px-2.5 rounded-lg bg-[#0B0C10] border border-white/12 text-xs text-white"
                              >
                                <option value="A">{sideA?.participantName || "Pihak A"}</option>
                                <option value="B">{sideB?.participantName || "Pihak B"}</option>
                                <option value="draw">Seri (Draw)</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-[10px] font-mono text-[#A8ABB6] block mb-1">
                                MVP Match (Opsional)
                              </label>
                              <select
                                value={mvpProfileId}
                                onChange={(e) => setMvpProfileId(e.target.value)}
                                className="w-full h-10 px-2.5 rounded-lg bg-[#0B0C10] border border-white/12 text-xs text-white"
                              >
                                <option value="">Tidak ditentukan</option>
                                {editingPlayers.map((ep) => (
                                  <option key={ep.id} value={ep.id}>
                                    {ep.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          {/* Optional Individual Player Stats (Hybrid A5) */}
                          {editingPlayers.length > 0 && (
                            <div className="flex flex-col gap-2">
                              <span className="text-[11px] font-mono uppercase text-[#D8A93A] flex items-center gap-1.5">
                                <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                                Statistik Individu Pemain (Opsional, Kalibrasi 6-Stat Lebih Presisi)
                              </span>
                              <div className="grid grid-cols-1 gap-2 max-h-56 overflow-y-auto pr-1">
                                {editingPlayers.map((ep) => {
                                  const val = playerStatsInput[ep.id] || {
                                    kills: "",
                                    deaths: "",
                                    assists: "",
                                    perf: "",
                                  };
                                  return (
                                    <div
                                      key={ep.id}
                                      className="p-2.5 rounded-lg bg-[#0B0C10] border border-white/10 grid grid-cols-12 gap-2 items-center text-xs"
                                    >
                                      <span className="col-span-4 text-white font-semibold truncate">
                                        {ep.label}
                                      </span>
                                      <input
                                        type="number"
                                        min={0}
                                        placeholder="K"
                                        value={val.kills}
                                        onChange={(e) =>
                                          setPlayerStatsInput((prev) => ({
                                            ...prev,
                                            [ep.id]: { ...val, kills: e.target.value },
                                          }))
                                        }
                                        className="col-span-2 h-8 px-2 rounded-md bg-[#13151C] border border-white/10 text-white font-mono"
                                      />
                                      <input
                                        type="number"
                                        min={0}
                                        placeholder="D"
                                        value={val.deaths}
                                        onChange={(e) =>
                                          setPlayerStatsInput((prev) => ({
                                            ...prev,
                                            [ep.id]: { ...val, deaths: e.target.value },
                                          }))
                                        }
                                        className="col-span-2 h-8 px-2 rounded-md bg-[#13151C] border border-white/10 text-white font-mono"
                                      />
                                      <input
                                        type="number"
                                        min={0}
                                        placeholder="A"
                                        value={val.assists}
                                        onChange={(e) =>
                                          setPlayerStatsInput((prev) => ({
                                            ...prev,
                                            [ep.id]: { ...val, assists: e.target.value },
                                          }))
                                        }
                                        className="col-span-2 h-8 px-2 rounded-md bg-[#13151C] border border-white/10 text-white font-mono"
                                      />
                                      <input
                                        type="number"
                                        min={1}
                                        max={10}
                                        step={0.1}
                                        placeholder="Skor 1-10"
                                        value={val.perf}
                                        onChange={(e) =>
                                          setPlayerStatsInput((prev) => ({
                                            ...prev,
                                            [ep.id]: { ...val, perf: e.target.value },
                                          }))
                                        }
                                        className="col-span-2 h-8 px-2 rounded-md bg-[#13151C] border border-white/10 text-[#D8A93A] font-mono"
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                        <span className="text-[11px] font-mono text-[#A8ABB6]">
                          {isOfficiallyRated
                            ? "Kalkulasi Rating ESBR Otomatis akan mengunci match ini setelah disimpan."
                            : "Skor akan dikunci sebagai arsip resmi turnamen (Non-Rated)."}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingMatchId(null)}
                            className="min-h-[40px] px-4 rounded-lg bg-white/5 text-xs font-bold text-[#A8ABB6] cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            disabled={busy}
                            className="min-h-[40px] px-5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                          >
                            {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                            <span>Simpan Skor &amp; Hitung Rating ESBR</span>
                          </button>
                        </div>
                      </div>
                    </form>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* 3. FINALIZE PODIUM & TOURNAMENT MVP */}
      <section className="p-6 rounded-2xl bg-[#13151C] border border-white/12 flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[#D8A93A]" aria-hidden="true" />
          <h2 className="font-heading text-xl font-bold uppercase text-white">
            3. Finalisasi Podium Juara &amp; Bonus Rating Turnamen
          </h2>
        </div>

        {tournament.podiumFinalizedAt ? (
          <div className="p-4 rounded-xl bg-[#2BB673]/15 border border-[#2BB673]/35 text-xs text-[#6EE7B7] flex items-center gap-2">
            <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Kalkulasi Rating ESBR Otomatis untuk podium juara dan bonus MVP turnamen ini telah
              difinalisasi secara permanen.
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            <div>
              <label
                htmlFor="podium-first"
                className="text-[10px] font-mono uppercase text-[#D8A93A] block mb-1"
              >
                Juara 1 (Champion)
              </label>
              <select
                id="podium-first"
                value={firstId}
                onChange={(e) => handleFirstPodiumChange(e.target.value)}
                className="w-full h-10 px-2.5 rounded-lg bg-[#0B0C10] border border-white/12 text-xs text-white"
              >
                <option value="">Pilih Juara 1</option>
                {activeRegs.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.participantName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="podium-second"
                className="text-[10px] font-mono uppercase text-[#CBD5E1] block mb-1"
              >
                Juara 2 (Runner-Up)
              </label>
              <select
                id="podium-second"
                value={secondId}
                onChange={(e) => handleSecondPodiumChange(e.target.value)}
                className="w-full h-10 px-2.5 rounded-lg bg-[#0B0C10] border border-white/12 text-xs text-white"
              >
                <option value="">Pilih Juara 2</option>
                {activeRegs
                  .filter((r) => r.id !== firstId)
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.participantName}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="podium-third"
                className="text-[10px] font-mono uppercase text-[#E2B48D] block mb-1"
              >
                Juara 3
              </label>
              <select
                id="podium-third"
                value={thirdId}
                onChange={(e) => setThirdId(e.target.value)}
                className="w-full h-10 px-2.5 rounded-lg bg-[#0B0C10] border border-white/12 text-xs text-white"
              >
                <option value="">Pilih Juara 3</option>
                {activeRegs
                  .filter((r) => r.id !== firstId && r.id !== secondId)
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.participantName}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="podium-mvp"
                className="text-[10px] font-mono uppercase text-[#FF4D79] block mb-1"
              >
                MVP Turnamen (Opsional)
              </label>
              <select
                id="podium-mvp"
                value={tournMvpId}
                onChange={(e) => setTournMvpId(e.target.value)}
                className="w-full h-10 px-2.5 rounded-lg bg-[#0B0C10] border border-white/12 text-xs text-white"
              >
                <option value="">Pilih MVP</option>
                {allRosterPlayers.map((pl) => (
                  <option key={pl.id} value={pl.id}>
                    {pl.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
              <button
                type="button"
                disabled={busy || !firstId}
                onClick={() =>
                  runAction(
                    () =>
                      finalizeTournamentPodiumAction({
                        tournamentId: tournament.id,
                        firstRegistrationId: firstId || null,
                        secondRegistrationId: secondId || null,
                        thirdRegistrationId: thirdId || null,
                        mvpProfileId: tournMvpId || null,
                      }),
                    "Podium juara difinalisasi dan bonus rating diberikan."
                  )
                }
                className="min-h-[44px] px-6 py-2.5 rounded-lg bg-[#D8A93A] hover:bg-[#E5BE5E] disabled:opacity-50 text-[#0B0C10] text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
              >
                <Trophy className="w-4 h-4" aria-hidden="true" />
                <span>Finalisasi Podium &amp; Bagikan Bonus Rating</span>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
