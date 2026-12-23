"use client";

import React, { useEffect, useState, useCallback } from "react";
import { AdminNavbar } from "@/components/AdminNavbar";
import { Gamepad2, Plus, Loader2, CheckCircle2, AlertTriangle, X } from "lucide-react";
import {
  getGamesAdminAction,
  createGameAdminAction,
  toggleGameAdminAction,
} from "@/app/actions/modules";

interface GameRow {
  id: string;
  slug: string;
  name: string;
  short_name: string;
  genre: string | null;
  platform: string | null;
  is_active: boolean;
}

const GENRE_OPTIONS = [
  { value: "moba", label: "MOBA" },
  { value: "battle_royale", label: "Battle Royale" },
  { value: "fps", label: "FPS / Tactical Shooter" },
  { value: "sports", label: "Sports" },
  { value: "fighting", label: "Fighting" },
  { value: "racing", label: "Racing" },
  { value: "strategy", label: "Strategy" },
  { value: "other", label: "Lainnya (Other)" },
] as const;

const PLATFORM_OPTIONS = [
  { value: "mobile", label: "Mobile" },
  { value: "pc", label: "PC" },
  { value: "console", label: "Console" },
  { value: "cross_platform", label: "Cross Platform" },
] as const;

const GENRE_LABEL_MAP = Object.fromEntries(GENRE_OPTIONS.map((g) => [g.value, g.label]));
const PLATFORM_LABEL_MAP = Object.fromEntries(PLATFORM_OPTIONS.map((p) => [p.value, p.label]));

export default function AdminGamesPage() {
  const [games, setGames] = useState<GameRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [genre, setGenre] = useState("moba");
  const [platform, setPlatform] = useState("mobile");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadGames = useCallback(async () => {
    setLoading(true);
    const res = await getGamesAdminAction();
    if (res.success) setGames(res.games as GameRow[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadGames();
  }, [loadGames]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    const res = await createGameAdminAction({ name, shortName, genre, platform });
    setSaving(false);
    if (res.success) {
      setModalOpen(false);
      setName("");
      setShortName("");
      setGenre("moba");
      setPlatform("mobile");
      setToast({ type: "ok", text: "Cabang game baru berhasil ditambahkan ke Supabase." });
      await loadGames();
    } else {
      setToast({ type: "err", text: res.error || "Gagal menambah game." });
    }
  };

  const handleToggle = async (g: GameRow) => {
    const res = await toggleGameAdminAction(g.id, !g.is_active);
    if (res.success) {
      setToast({ type: "ok", text: `Status ${g.name} diperbarui.` });
      await loadGames();
    } else {
      setToast({ type: "err", text: res.error || "Gagal memperbarui status game." });
    }
  };

  const activeCount = games.filter((g) => g.is_active).length;

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col lg:flex-row">
      <AdminNavbar />

      <main className="flex-1 p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.09] pb-5">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white flex items-center gap-2.5">
              <Gamepad2 className="w-7 h-7 text-[#FF4D79]" />
              <span>Katalog Game Resmi (Live)</span>
            </h1>
            <p className="text-xs text-[#8B8F9C] mt-1">
              Kelola daftar cabang game kompetitif dari tabel public.games dengan skema genre &amp; platform terstandar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="min-h-[42px] px-4 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer self-start"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Cabang Game</span>
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-[#14161D] border-l-4 border-[#2BB673] border-y border-r border-white/[0.09] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-start gap-2.5 text-[#E5E7EB]">
            <CheckCircle2 className="w-4 h-4 text-[#2BB673] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong className="text-white">Sinkronisasi Live Web Publik Aktif:</strong> Cabang
              game berstatus <strong>Aktif</strong> otomatis muncul secara real-time di Beranda,
              katalog /games, registrasi /onboarding, edit profil, seluruh filter direktori dan
              leaderboard, formulir turnamen EO, serta singkatan pada Kartu Marawa Monolith.
            </p>
          </div>
          {!loading && (
            <span className="font-mono text-[11px] font-bold text-[#D8A93A] whitespace-nowrap shrink-0">
              {activeCount}/{games.length} Aktif
            </span>
          )}
        </div>

        {toast && (
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
              toast.type === "ok"
                ? "bg-[#2BB673]/10 border-[#2BB673]/40 text-[#2BB673]"
                : "bg-[#F04438]/10 border-[#F04438]/40 text-[#F87171]"
            }`}
          >
            {toast.type === "ok" ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            <span>{toast.text}</span>
          </div>
        )}

        <div className="rounded-2xl bg-[#14161D] border border-white/[0.09] overflow-x-auto">
          {loading ? (
            <div className="p-12 flex items-center justify-center gap-2 text-xs text-[#8B8F9C]">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Memuat katalog game...</span>
            </div>
          ) : (
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead className="bg-[#1C1F29] border-b border-white/[0.09] text-[#A8ABB6] font-mono uppercase">
                <tr>
                  <th className="py-3.5 px-4">ID</th>
                  <th className="py-3.5 px-4">Nama Cabang Game</th>
                  <th className="py-3.5 px-4">Singkatan</th>
                  <th className="py-3.5 px-4">Genre / Platform</th>
                  <th className="py-3.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07]">
                {games.map((g) => (
                  <tr key={g.id} className="hover:bg-[#1C1F29]/40">
                    <td className="py-3.5 px-4 font-mono text-[#8B8F9C]">{g.id}</td>
                    <td className="py-3.5 px-4 font-bold text-white">{g.name}</td>
                    <td className="py-3.5 px-4 font-mono text-[#D8A93A]">{g.short_name}</td>
                    <td className="py-3.5 px-4 text-[#A8ABB6]">
                      {(g.genre && GENRE_LABEL_MAP[g.genre]) || g.genre || "-"} ·{" "}
                      {(g.platform && PLATFORM_LABEL_MAP[g.platform]) || g.platform || "-"}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggle(g)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                          g.is_active
                            ? "bg-[#2BB673]/20 text-[#2BB673] border border-[#2BB673]/40"
                            : "bg-[#F04438]/15 text-[#F87171] border border-[#F04438]/40"
                        }`}
                      >
                        {g.is_active ? "Aktif" : "Nonaktif"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0C10]/85">
          <div className="w-full max-w-md rounded-2xl bg-[#14161D] border border-white/[0.09] p-6 relative">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Tutup dialog"
              className="absolute top-4 right-4 w-8 h-8 rounded-lg flex items-center justify-center text-[#8B8F9C] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h2 className="font-heading text-xl font-bold uppercase text-white mb-4">
              Tambah Cabang Game
            </h2>
            <form onSubmit={handleAdd} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[#A8ABB6]">Nama Game</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Valorant"
                  className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-xs text-white"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[#A8ABB6]">Singkatan</label>
                <input
                  type="text"
                  required
                  value={shortName}
                  onChange={(e) => setShortName(e.target.value)}
                  placeholder="Contoh: VAL"
                  className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-[#A8ABB6]">Genre</label>
                  <select
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-xs text-white"
                  >
                    {GENRE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-[#A8ABB6]">Platform</label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-xs text-white"
                  >
                    {PLATFORM_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] mt-2 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {saving ? "Menyimpan..." : "Simpan Cabang Game"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
