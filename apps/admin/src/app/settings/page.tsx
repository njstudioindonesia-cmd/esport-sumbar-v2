"use client";

import React, { useState, useEffect } from "react";
import { AdminNavbar } from "@/components/AdminNavbar";
import { Save, CheckCircle2, AlertTriangle, Loader2, Settings } from "lucide-react";
import {
  getSiteSettingsAdminAction,
  saveSiteSettingsAdminAction,
} from "@/app/actions/modules";

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [form, setForm] = useState({
    brandName: "ESPORT SUMBAR",
    legalEntityName: "ESPORT SUMBAR",
    tagline: "Pusat Data & Identitas Esport Sumatera Barat",
    mission:
      "Membangun ekosistem kartu identitas digital 8 entitas yang mandiri, transparan, dan terverifikasi untuk 19 kota/kabupaten Sumatera Barat.",
    contactEmail: "halo@esportsumbar.id",
    address: "Sumatera Barat, Indonesia",
    foundingYear: "2026",
    instagramUrl: "https://instagram.com/esportsumbar",
    youtubeUrl: "https://youtube.com/@esportsumbar",
    announcementBanner: "",
    announcementActive: false,
  });

  useEffect(() => {
    getSiteSettingsAdminAction().then((res) => {
      if (res.success && res.settings) {
        setForm(res.settings);
      }
      setLoading(false);
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    const res = await saveSiteSettingsAdminAction(form);
    setSaving(false);
    if (res.success) {
      setToast({ type: "ok", text: "Konfigurasi platform berhasil disimpan ke tabel site_settings." });
    } else {
      setToast({ type: "err", text: res.error || "Gagal menyimpan pengaturan." });
    }
  };

  return (
    <div className="min-h-screen bg-[#05051A] text-white flex flex-col lg:flex-row">
      <AdminNavbar />

      <main className="flex-1 p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto">
        <div className="border-b border-[#242456] pb-5">
          <h1 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white flex items-center gap-2.5">
            <Settings className="w-7 h-7 text-[#FF4D79]" />
            <span>Pengaturan Platform (Live)</span>
          </h1>
          <p className="text-xs text-[#8E97B4] mt-1">
            Disimpan langsung ke public.site_settings dengan email resmi tunggal halo@esportsumbar.id.
          </p>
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

        {loading ? (
          <div className="p-12 flex items-center justify-center gap-2 text-xs text-[#8E97B4]">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Memuat konfigurasi...</span>
          </div>
        ) : (
          <form
            onSubmit={handleSave}
            className="max-w-3xl rounded-2xl bg-[#0C0C26] border border-[#242456] p-6 flex flex-col gap-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-[#C8CEEA] block mb-1.5">
                  Nama Platform
                </label>
                <input
                  type="text"
                  value={form.brandName}
                  onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#14143A] border border-[#242456] text-xs text-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#C8CEEA] block mb-1.5">
                  Email Kontak Resmi
                </label>
                <input
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#14143A] border border-[#242456] text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#C8CEEA] block mb-1.5">Tagline</label>
              <input
                type="text"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#14143A] border border-[#242456] text-xs text-white"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#C8CEEA] block mb-1.5">
                Misi Platform
              </label>
              <textarea
                rows={3}
                value={form.mission}
                onChange={(e) => setForm({ ...form, mission: e.target.value })}
                className="w-full p-3 rounded-xl bg-[#14143A] border border-[#242456] text-xs text-white resize-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#C8CEEA] block mb-1.5">
                Teks Pengumuman Global
              </label>
              <input
                type="text"
                value={form.announcementBanner}
                onChange={(e) => setForm({ ...form, announcementBanner: e.target.value })}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#14143A] border border-[#242456] text-xs text-white"
              />
            </div>

            <div className="pt-3 border-t border-[#242456] flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] px-6 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Simpan Pengaturan</span>
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
