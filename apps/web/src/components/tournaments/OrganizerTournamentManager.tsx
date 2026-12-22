"use client";

import React, { useState } from "react";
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
  Sparkles,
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

export function OrganizerTournamentManager({ tournament }: OrganizerTournamentManagerProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Create Match State
  const [roundName, setRoundName] = useState("Babak Penyisihan");
  const [roundNumber, setRoundNumber] = useState(1);
  const [sideAId, setSideAId] = useState("");
  const [sideBId, setSideBId] = useState("");

  // Active Match Result Entry Modal/Card
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);
  const [scoreA, setScoreA] = useState(2);
  const [scoreB, setScoreB] = useState(0);
  const [winnerSide, setWinnerSide] = useState<"A" | "B" | "draw">("A");
  const [mvpProfileId, setMvpProfileId] = useState("");
  const [playerStatsInput, setPlayerStatsInput] = useState<
    Record<string, { kills: string; deaths: string; assists: string; perf: string }>
  >({});

  // Podium Finalization
  const [firstId, setFirstId] = useState("");
  const [secondId, setSecondId] = useState("");
  const [thirdId, setThirdId] = useState("");
  const [tournMvpId, setTournMvpId] = useState("");

  const activeRegs = tournament.registrations.filter((r) =>
    ["approved", "checked_in"].includes(r.status)
  );
  const regById = new Map(tournament.registrations.map((r) => [r.id, r]));

  const allRosterPlayers = Array.from(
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
  );

  const runAction = async (fn: () => Promise<any>, fallbackOk: string) => {
    setBusy(true);
    setBanner(null);
    try {
      const res = await fn();
      if (!res?.success) {
        setBanner({ type: "err", text: res?.error || "Gagal memproses aksi." });
      } else {
        setBanner({ type: "ok", text: res?.message || fallbackOk });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const editingMatch = tournament.matches.find((m) => m.id === editingMatchId) || null;
  const editingPlayers = (() => {
    if (!editingMatch) return [];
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
  })();

  const handleSubmitMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMatch) return;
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

    await runAction(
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
      "Hasil pertandingan & Rating ESBR berhasil diproses."
    );
    setEditingMatchId(null);
    setPlayerStatsInput({});
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/me/organizer"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#94A3B8] hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Workspace EO</span>
        </Link>
        <Link
          href={`/tournaments/${tournament.slug}`}
          className="text-xs font-bold text-[#F7D774] hover:underline"
        >
          Lihat Halaman Publik Turnamen →
        </Link>
      </div>

      {/* HEADER + LIFECYCLE CONTROLS */}
      <section className="p-6 rounded-3xl bg-gradient-to-br from-[#161A34] to-[#0B0E1D] border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded bg-white/10 text-[#F7D774] text-xs font-mono font-bold">
              {tournament.gameName}
            </span>
            {tournament.isRated ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#2BB673]/20 text-[#34D399] text-xs font-bold">
                <ShieldCheck className="w-3.5 h-3.5" /> Rated Aktif
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-xs font-semibold">
                {tournament.ratingApprovalStatus === "pending_admin"
                  ? "Menunggu Pengesahan Rating Admin"
                  : "Mode Open / Non-Rated"}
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
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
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

      {banner && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center gap-2 ${
            banner.type === "ok"
              ? "bg-[#2BB673]/15 border-[#2BB673]/40 text-[#6EE7B7]"
              : "bg-rose-500/15 border-rose-500/40 text-rose-200"
          }`}
        >
          {banner.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* 1. REGISTRATIONS APPROVAL & CHECK-IN */}
      <section className="p-6 rounded-3xl bg-[#0D1124] border border-white/10 flex flex-col gap-4">
        <h2 className="font-heading text-xl font-bold uppercase text-white">
          1. Persetujuan &amp; Check-In Peserta ({tournament.registrations.length})
        </h2>

        {tournament.registrations.length === 0 ? (
          <p className="text-xs text-[#94A3B8]">Belum ada peserta mendaftar ke turnamen ini.</p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {tournament.registrations.map((reg) => (
              <div
                key={reg.id}
                className="p-4 rounded-2xl bg-[#070A16] border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-heading text-lg font-bold text-white">
                      {reg.participantName}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono uppercase text-[#F7D774]">
                      OVR {reg.participantOvr}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono uppercase text-[#CBD5E1]">
                      {reg.status}
                    </span>
                  </div>
                  {reg.rosterPlayers.length > 0 && reg.entryType !== "solo" && (
                    <p className="text-[11px] text-[#94A3B8] mt-1">
                      Roster: {reg.rosterPlayers.map((p) => p.ign || p.displayName).join(", ")}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(
                        () => updateRegistrationStatusAction(tournament.id, reg.id, "approved"),
                        "Peserta disetujui."
                      )
                    }
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#2BB673]/20 hover:bg-[#2BB673]/30 border border-[#2BB673]/40 text-[#34D399] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Setujui
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(
                        () => updateRegistrationStatusAction(tournament.id, reg.id, "checked_in"),
                        "Peserta ditandai Check-In."
                      )
                    }
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#D4AF37]/20 hover:bg-[#D4AF37]/30 border border-[#D4AF37]/40 text-[#F7D774] text-xs font-bold cursor-pointer"
                  >
                    Check-In
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(
                        () => updateRegistrationStatusAction(tournament.id, reg.id, "rejected"),
                        "Peserta ditolak."
                      )
                    }
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Tolak
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. MATCH SCHEDULER & RATING SCORE INPUT */}
      <section className="p-6 rounded-3xl bg-[#0D1124] border border-white/10 flex flex-col gap-5">
        <h2 className="font-heading text-xl font-bold uppercase text-white">
          2. Jadwal Match &amp; Input Skor (Hitung Rating ESBR Otomatis)
        </h2>

        {/* Add New Match Form */}
        <div className="p-4 rounded-2xl bg-[#070A16] border border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-3">
            <label className="text-[10px] font-mono uppercase text-[#94A3B8] block mb-1">
              Nama Babak
            </label>
            <input
              type="text"
              value={roundName}
              onChange={(e) => setRoundName(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#11152A] border border-white/10 text-xs text-white"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="text-[10px] font-mono uppercase text-[#94A3B8] block mb-1">
              Peserta / Tim A
            </label>
            <select
              value={sideAId}
              onChange={(e) => setSideAId(e.target.value)}
              className="w-full h-10 px-2.5 rounded-xl bg-[#11152A] border border-white/10 text-xs text-white"
            >
              <option value="">Pilih Tim/Pemain A</option>
              {activeRegs.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.participantName}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <label className="text-[10px] font-mono uppercase text-[#94A3B8] block mb-1">
              Peserta / Tim B
            </label>
            <select
              value={sideBId}
              onChange={(e) => setSideBId(e.target.value)}
              className="w-full h-10 px-2.5 rounded-xl bg-[#11152A] border border-white/10 text-xs text-white"
            >
              <option value="">Pilih Tim/Pemain B</option>
              {activeRegs
                .filter((r) => r.id !== sideAId)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.participantName}
                  </option>
                ))}
            </select>
          </div>
          <button
            type="button"
            disabled={busy || !sideAId || !sideBId}
            onClick={() =>
              runAction(
                () =>
                  createTournamentMatchAction({
                    tournamentId: tournament.id,
                    roundName,
                    roundNumber,
                    matchNumber: tournament.matches.length + 1,
                    matchMode: "head_to_head",
                    sideARegistrationId: sideAId,
                    sideBRegistrationId: sideBId,
                  }),
                "Jadwal pertandingan ditambahkan."
              )
            }
            className="sm:col-span-3 h-10 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Tambah Match
          </button>
        </div>

        {/* Existing Matches List */}
        <div className="flex flex-col gap-3">
          {tournament.matches.map((m) => {
            const sideA = m.sideARegistrationId ? regById.get(m.sideARegistrationId) : null;
            const sideB = m.sideBRegistrationId ? regById.get(m.sideBRegistrationId) : null;
            const isLocked = Boolean(m.ratingProcessedAt);

            return (
              <div
                key={m.id}
                className="p-4 rounded-2xl bg-[#070A16] border border-white/10 flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono text-[#94A3B8]">
                      {m.roundName} #{m.matchNumber}
                    </span>
                    <strong className="text-white">
                      {sideA?.participantName || "TBD"} ({m.scoreA}) vs ({m.scoreB}){" "}
                      {sideB?.participantName || "TBD"}
                    </strong>
                  </div>

                  {isLocked ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2BB673]/15 text-[#34D399] text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Terkunci &amp; Rating Terhitung
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMatchId(editingMatchId === m.id ? null : m.id);
                        setScoreA(2);
                        setScoreB(0);
                        setWinnerSide("A");
                      }}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#D4AF37] text-[#090B17] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Input Skor &amp; Stat Pemain</span>
                    </button>
                  )}
                </div>

                {/* Hybrid Score + Optional Per-Player Stats Form */}
                {editingMatchId === m.id && !isLocked && (
                  <form
                    onSubmit={handleSubmitMatch}
                    className="p-4 rounded-2xl bg-[#11152A] border border-[#F7D774]/35 flex flex-col gap-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="text-[10px] font-mono text-[#94A3B8] block mb-1">
                          Skor {sideA?.participantName || "A"}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={scoreA}
                          onChange={(e) => setScoreA(Number(e.target.value))}
                          className="w-full h-10 px-3 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-mono text-[#94A3B8] block mb-1">
                          Skor {sideB?.participantName || "B"}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={scoreB}
                          onChange={(e) => setScoreB(Number(e.target.value))}
                          className="w-full h-10 px-3 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-mono text-[#94A3B8] block mb-1">
                          Pemenang Match
                        </label>
                        <select
                          value={winnerSide}
                          onChange={(e) => setWinnerSide(e.target.value as any)}
                          className="w-full h-10 px-2.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white"
                        >
                          <option value="A">{sideA?.participantName || "Pihak A"}</option>
                          <option value="B">{sideB?.participantName || "Pihak B"}</option>
                          <option value="draw">Seri (Draw)</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-mono text-[#94A3B8] block mb-1">
                          MVP Match (Opsional)
                        </label>
                        <select
                          value={mvpProfileId}
                          onChange={(e) => setMvpProfileId(e.target.value)}
                          className="w-full h-10 px-2.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white"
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
                        <span className="text-[11px] font-mono uppercase text-[#F7D774] flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          Statistik Individu Pemain (Opsional - Kalibrasi 6-Stat Lebih Presisi)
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
                                className="p-2.5 rounded-xl bg-[#070A16] border border-white/10 grid grid-cols-12 gap-2 items-center text-xs"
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
                                  className="col-span-2 h-8 px-2 rounded-lg bg-[#11152A] border border-white/10 text-white font-mono"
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
                                  className="col-span-2 h-8 px-2 rounded-lg bg-[#11152A] border border-white/10 text-white font-mono"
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
                                  className="col-span-2 h-8 px-2 rounded-lg bg-[#11152A] border border-white/10 text-white font-mono"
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
                                  className="col-span-2 h-8 px-2 rounded-lg bg-[#11152A] border border-white/10 text-[#F7D774] font-mono"
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingMatchId(null)}
                        className="min-h-[40px] px-4 rounded-xl bg-white/5 text-xs font-bold text-[#94A3B8] cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={busy}
                        className="min-h-[40px] px-5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                      >
                        {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>Simpan Skor &amp; Hitung Rating ESBR</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. FINALIZE PODIUM & TOURNAMENT MVP */}
      <section className="p-6 rounded-3xl bg-[#0D1124] border border-white/10 flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[#F7D774]" />
          <h2 className="font-heading text-xl font-bold uppercase text-white">
            3. Finalisasi Podium Juara &amp; Bonus Rating Turnamen
          </h2>
        </div>

        {tournament.podiumFinalizedAt ? (
          <div className="p-4 rounded-2xl bg-[#2BB673]/15 border border-[#2BB673]/35 text-xs text-[#6EE7B7] flex items-center gap-2">
            <Trophy className="w-4 h-4 shrink-0" />
            <span>
              Podium juara &amp; bonus rating turnamen ini telah difinalisasi secara permanen.
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            <div>
              <label className="text-[10px] font-mono uppercase text-[#F7D774] block mb-1">
                Juara 1 (Champion)
              </label>
              <select
                value={firstId}
                onChange={(e) => setFirstId(e.target.value)}
                className="w-full h-10 px-2.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white"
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
              <label className="text-[10px] font-mono uppercase text-[#CBD5E1] block mb-1">
                Juara 2 (Runner-Up)
              </label>
              <select
                value={secondId}
                onChange={(e) => setSecondId(e.target.value)}
                className="w-full h-10 px-2.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white"
              >
                <option value="">Pilih Juara 2</option>
                {activeRegs.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.participantName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase text-[#E2B48D] block mb-1">
                Juara 3
              </label>
              <select
                value={thirdId}
                onChange={(e) => setThirdId(e.target.value)}
                className="w-full h-10 px-2.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white"
              >
                <option value="">Pilih Juara 3</option>
                {activeRegs.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.participantName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase text-[#FF4D79] block mb-1">
                MVP Turnamen (Opsional)
              </label>
              <select
                value={tournMvpId}
                onChange={(e) => setTournMvpId(e.target.value)}
                className="w-full h-10 px-2.5 rounded-xl bg-[#070A16] border border-white/12 text-xs text-white"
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
                    "Podium juara difinalisasi & bonus rating diberikan."
                  )
                }
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C454] disabled:opacity-50 text-[#090B17] text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
              >
                <Trophy className="w-4 h-4" />
                <span>Finalisasi Podium &amp; Bagikan Bonus Rating</span>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
