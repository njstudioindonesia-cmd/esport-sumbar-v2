"use client";

import React, { useEffect, useState, useCallback } from "react";
import { AdminNavbar } from "@/components/AdminNavbar";
import { Trophy, Plus, Loader2, CheckCircle2, XCircle, AlertTriangle, X } from "lucide-react";
import {
  getAchievementsAdminAction,
  createAchievementAdminAction,
  validateAchievementAdminAction,
  type ValidAchievementLevel,
} from "@/app/actions/modules";

const LEVEL_OPTIONS: { value: ValidAchievementLevel; label: string }[] = [
  { value: "kota", label: "Kota / Kabupaten" },
  { value: "provinsi", label: "Provinsi" },
  { value: "nasional", label: "Nasional" },
  { value: "internasional", label: "Internasional" },
  { value: "lainnya", label: "Lainnya" },
];

const LEVEL_LABEL_MAP: Record<string, string> = Object.fromEntries(
  LEVEL_OPTIONS.map((l) => [l.value, l.label])
);

export default function AdminAchievementsPage() {
  const [achievements, setAchievements] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [profileId, setProfileId] = useState("");
  const [title, setTitle] = useState("");
  const [eventName, setEventName] = useState("");
  const [placement, setPlacement] = useState("Juara 1");
  const [level, setLevel] = useState<ValidAchievementLevel>("provinsi");
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await getAchievementsAdminAction();
    if (res.success) {
      setAchievements(res.achievements);
      setProfiles(res.profiles);
      if (res.profiles.length > 0 && !profileId) setProfileId(res.profiles[0].id);
    }
    setLoading(false);
  }, [profileId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileId || !title.trim()) return;
    setSaving(true);
    setToast(null);
    const res = await createAchievementAdminAction({
      profileId,
      title,
      eventName: eventName || title,
      placement,
      level,
      eventDate,
    });
    setSaving(false);
    if (res.success) {
      setModalOpen(false);
      setTitle("");
      setEventName("");
      setPlacement("Juara 1");
      setLevel("provinsi");
      setToast({ type: "ok", text: "Prestasi dicatat & tier kartu profil otomatis diperbarui." });
      await loadData();
    } else {
      setToast({ type: "err", text: res.error || "Gagal mencatat prestasi." });
    }
  };

  const handleValidate = async (id: string, pId: string, decision: "validated" | "rejected") => {
    const res = await validateAchievementAdminAction(id, pId, decision);
    if (res.success) {
      setToast({ type: "ok", text: `Prestasi diperbarui menjadi ${decision}.` });
      await loadData();
    } else {
      setToast({ type: "err", text: res.error || "Gagal memvalidasi prestasi." });
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col lg:flex-row">
      <AdminNavbar />

      <main className="flex-1 p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.09] pb-5">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white flex items-center gap-2.5">
              <Trophy className="w-7 h-7 text-[#D8A93A]" />
              <span>Validasi Prestasi Resmi (Live)</span>
            </h1>
            <p className="text-xs text-[#8B8F9C] mt-1">
              Validasi prestasi meningkatkan Tier Kartu otomatis (Elite / Legend) pada profil dan kartu publik.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="min-h-[42px] px-4 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer self-start"
          >
            <Plus className="w-4 h-4" />
            <span>Catat Prestasi Baru</span>
          </button>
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
              <span>Memuat data prestasi...</span>
            </div>
          ) : achievements.length === 0 ? (
            <div className="p-12 text-center text-xs text-[#8B8F9C]">
              Belum ada prestasi atlet/tim yang tercatat di database.
            </div>
          ) : (
            <table className="w-full text-left text-xs min-w-[700px]">
              <thead className="bg-[#1C1F29] border-b border-white/[0.09] text-[#A8ABB6] font-mono uppercase">
                <tr>
                  <th className="py-3.5 px-4">Profil Penerima</th>
                  <th className="py-3.5 px-4">Judul &amp; Event</th>
                  <th className="py-3.5 px-4">Peringkat / Tingkat</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07]">
                {achievements.map((a) => (
                  <tr key={a.id} className="hover:bg-[#1C1F29]/40">
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-white block">
                        {a.profiles?.display_name || "-"}
                      </span>
                      <span className="font-mono text-[#8B8F9C]">{a.profiles?.esport_id}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-white block">{a.title}</span>
                      <span className="text-[#8B8F9C]">{a.event_name}</span>
                    </td>
                    <td className="py-3.5 px-4 text-[#A8ABB6]">
                      {a.placement} · {LEVEL_LABEL_MAP[a.level] || a.level}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded font-mono text-xs ${
                          a.validation_status === "validated"
                            ? "bg-[#2BB673]/20 text-[#2BB673]"
                            : a.validation_status === "rejected"
                            ? "bg-[#F04438]/15 text-[#F87171]"
                            : "bg-[#D8A93A]/20 text-[#D8A93A]"
                        }`}
                      >
                        {a.validation_status || "pending"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleValidate(a.id, a.profile_id, "validated")}
                          className="px-2.5 py-1 rounded-lg bg-[#2BB673]/20 hover:bg-[#2BB673]/30 text-[#2BB673] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Sah</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleValidate(a.id, a.profile_id, "rejected")}
                          className="px-2.5 py-1 rounded-lg bg-[#F04438]/15 hover:bg-[#F04438]/25 text-[#F87171] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Tolak</span>
                        </button>
                      </div>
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
              Catat Prestasi Resmi
            </h2>
            <form onSubmit={handleCreate} className="flex flex-col gap-3.5">
              <select
                value={profileId}
                onChange={(e) => setProfileId(e.target.value)}
                required
                className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-xs text-white"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.display_name} ({p.esport_id})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Judul Prestasi (contoh: Juara 1 Liga Sumbar MLBB)"
                className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-xs text-white"
              />
              <input
                type="text"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder="Nama Turnamen"
                className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={placement}
                  onChange={(e) => setPlacement(e.target.value)}
                  placeholder="Juara 1 / MVP"
                  className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-xs text-white"
                />
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value as ValidAchievementLevel)}
                  className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-xs text-white"
                >
                  {LEVEL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-xs text-white"
              />
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] mt-1 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {saving ? "Menyimpan..." : "Simpan & Validasi"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
