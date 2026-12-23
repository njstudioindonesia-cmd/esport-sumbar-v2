"use client";

import React, { useState, useEffect } from "react";
import { AdminNavbar } from "@/components/AdminNavbar";
import { Save, CheckCircle2, AlertTriangle, Loader2, Settings } from "lucide-react";
import {
  getSiteSettingsAdminAction,
  saveSiteSettingsAdminAction,
  type AdminSiteSettingsForm,
} from "@/app/actions/modules";

const OFFICIAL_EMAIL = "esportssumbar@gmail.com";
const OFFICIAL_INSTAGRAM_URL = "https://instagram.com/esport.sumbar";
const OFFICIAL_WHATSAPP_DISPLAY = "089514236189";
const OFFICIAL_WHATSAPP_URL = "https://wa.me/6289514236189";

const INITIAL_FORM: AdminSiteSettingsForm = {
  brandName: "ESPORT SUMBAR",
  legalEntityName: "ESPORT SUMBAR",
  tagline: "Pusat Data & Identitas Esport Sumatera Barat",
  mission:
    "Membangun ekosistem kartu identitas digital 8 entitas yang mandiri, transparan, dan terverifikasi untuk 19 kota/kabupaten Sumatera Barat.",
  contactEmail: OFFICIAL_EMAIL,
  address: "Padang, Sumatera Barat, Indonesia",
  foundingYear: "2026",
  instagramUrl: OFFICIAL_INSTAGRAM_URL,
  youtubeUrl: "",
  announcementBanner: "",
  announcementActive: false,
  maintenanceMode: false,
  registrationOpen: true,
};

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [form, setForm] = useState<AdminSiteSettingsForm>(INITIAL_FORM);
  const [whatsappNumber, setWhatsappNumber] = useState(OFFICIAL_WHATSAPP_DISPLAY);

  useEffect(() => {
    getSiteSettingsAdminAction().then((res) => {
      if (res.success && res.settings) {
        const rawEmail = (res.settings.contactEmail || "").trim().toLowerCase();
        const isLegacyEmail =
          !rawEmail ||
          rawEmail.endsWith("@esportsumbar.id") ||
          rawEmail.endsWith("@esportsumbar.com");
        const sanitizedEmail = isLegacyEmail ? OFFICIAL_EMAIL : res.settings.contactEmail;

        const rawIg = (res.settings.instagramUrl || "").trim().toLowerCase();
        const isLegacyIg =
          !rawIg ||
          rawIg.endsWith("/esportsumbar") ||
          rawIg.endsWith("/esi_sumbar");
        const sanitizedInstagram = isLegacyIg
          ? OFFICIAL_INSTAGRAM_URL
          : res.settings.instagramUrl;

        setForm({
          ...res.settings,
          contactEmail: sanitizedEmail,
          instagramUrl: sanitizedInstagram,
          youtubeUrl: "",
        });
      } else if (res.error) {
        setToast({ type: "err", text: res.error });
      }
      setLoading(false);
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    const res = await saveSiteSettingsAdminAction({
      ...form,
      youtubeUrl: "",
    });
    setSaving(false);
    if (res.success) {
      setToast({
        type: "ok",
        text: "Konfigurasi platform berhasil disimpan ke public.site_settings (id = default).",
      });
    } else {
      setToast({ type: "err", text: res.error || "Gagal menyimpan pengaturan." });
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col lg:flex-row">
      <AdminNavbar />

      <main className="flex-1 p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto">
        <div className="border-b border-white/[0.09] pb-5">
          <h1 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white flex items-center gap-2.5">
            <Settings className="w-7 h-7 text-[#FF4D79]" />
            <span>Pengaturan Platform (Live)</span>
          </h1>
          <p className="text-xs text-[#8B8F9C] mt-1">
            Disimpan langsung ke public.site_settings (baris default) dan disinkronkan ke situs publik.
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
          <div className="p-12 flex items-center justify-center gap-2 text-xs text-[#8B8F9C]">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Memuat konfigurasi...</span>
          </div>
        ) : (
          <form
            onSubmit={handleSave}
            className="max-w-3xl rounded-2xl bg-[#14161D] border border-white/[0.09] p-6 flex flex-col gap-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-[#A8ABB6] block mb-1.5">
                  Nama Platform
                </label>
                <input
                  type="text"
                  required
                  value={form.brandName}
                  onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-xs text-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#A8ABB6] block mb-1.5">
                  Nama Entitas Legal
                </label>
                <input
                  type="text"
                  required
                  value={form.legalEntityName}
                  onChange={(e) => setForm({ ...form, legalEntityName: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-[#A8ABB6] block mb-1.5">
                  Email Kontak Resmi
                </label>
                <input
                  type="email"
                  required
                  value={form.contactEmail}
                  onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                  placeholder={OFFICIAL_EMAIL}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-xs text-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#A8ABB6] block mb-1.5">
                  Alamat Sekretariat / Wilayah
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#A8ABB6] block mb-1.5">Tagline</label>
              <input
                type="text"
                required
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-xs text-white"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#A8ABB6] block mb-1.5">
                Misi &amp; Deskripsi Metadata Default
              </label>
              <textarea
                rows={3}
                value={form.mission}
                onChange={(e) => setForm({ ...form, mission: e.target.value })}
                className="w-full p-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-xs text-white resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-[#A8ABB6] block mb-1.5">
                  URL Instagram Resmi (HTTPS)
                </label>
                <input
                  type="url"
                  value={form.instagramUrl}
                  onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
                  placeholder={OFFICIAL_INSTAGRAM_URL}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-xs text-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#A8ABB6] block mb-1.5">
                  WhatsApp Layanan Resmi
                </label>
                <input
                  type="tel"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder={OFFICIAL_WHATSAPP_DISPLAY}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#1C1F29] border border-white/[0.09] text-xs text-white"
                />
                <span className="text-[11px] text-[#8B8F9C] mt-1 block">
                  Tautan resmi aktif: {OFFICIAL_WHATSAPP_URL}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#1C1F29]/60 border border-white/[0.09] flex flex-col gap-3">
              <div>
                <label className="text-xs font-semibold text-[#A8ABB6] block mb-1.5">
                  Teks Pengumuman Global
                </label>
                <input
                  type="text"
                  value={form.announcementBanner}
                  onChange={(e) => setForm({ ...form, announcementBanner: e.target.value })}
                  placeholder="Contoh: Pendaftaran Liga Regional Sumbar 2026 kini dibuka."
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#14161D] border border-white/[0.09] text-xs text-white"
                />
              </div>
              <div className="flex flex-wrap gap-5 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-[#A8ABB6] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.announcementActive}
                    onChange={(e) => setForm({ ...form, announcementActive: e.target.checked })}
                    className="rounded border-white/20"
                  />
                  <span>Tampilkan Banner Pengumuman</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-[#A8ABB6] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.registrationOpen}
                    onChange={(e) => setForm({ ...form, registrationOpen: e.target.checked })}
                    className="rounded border-white/20"
                  />
                  <span>Pendaftaran Akun Terbuka</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-[#F87171] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.maintenanceMode}
                    onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })}
                    className="rounded border-white/20"
                  />
                  <span>Mode Pemeliharaan</span>
                </label>
              </div>
            </div>

            <div className="pt-3 border-t border-white/[0.09] flex justify-end">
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
