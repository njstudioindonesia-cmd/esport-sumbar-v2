"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  ArrowLeft,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  AlertOctagon,
  FileText,
  Send,
  User,
  Gamepad2,
  MapPin,
  ExternalLink,
  Lock,
  Sparkles,
  FileCheck2,
  Building2,
  Phone,
  Mail,
  Home,
  Globe,
  UserCheck,
} from "lucide-react";
import { AdminNavbar } from "@/components/AdminNavbar";
import { Footer, QuietSurface, StatusBadge } from "@esport-sumbar/ui";
import { SpecialHoloCardPreview } from "@/components/SpecialHoloCardPreview";
import { getSpecialCardMeta, type SpecialCardType } from "@esport-sumbar/domain";
import { copy } from "@esport-sumbar/lib";
import {
  getVerificationDetailAction,
  transitionVerificationAction,
  type AdminProfilePrivateSummary,
} from "@/app/actions/verification";

interface VerificationDetail {
  id: string;
  profileId: string;
  accountId: string;
  name: string;
  ign: string;
  esportId: string;
  type: string;
  game: string;
  region: string;
  regionCode?: string;
  status: string;
  submittedAtIso: string;
  notes: string;
  bio?: string | null;
  avatarUrl?: string | null;
  specialCardType?: SpecialCardType | null;
  specialCardLabel?: string | null;
  approvalStatus?: string | null;
  termsAcceptedAt?: string | null;
  termsVersion?: string | null;
  profilePrivate?: AdminProfilePrivateSummary | null;
  documents: {
    type: string;
    title: string;
    url: string | null;
    fileSize: string;
    unavailableReason?: string;
  }[];
  attributes: Record<string, any>;
}

function formatWibDate(iso?: string | null): string {
  if (!iso) return "Belum tercatat";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Belum tercatat";
  return `${d.toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })} WIB`;
}

function getSafePortfolioHref(raw?: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || /^(javascript|data|vbscript):/i.test(trimmed)) return null;
  if (/^https:\/\//i.test(trimmed)) return trimmed;
  if (/^http:\/\//i.test(trimmed)) return `https://${trimmed.slice(7)}`;
  if (/^([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/\S*)?$/.test(trimmed)) return `https://${trimmed}`;
  return null;
}

export function AdminVerificationDetailClient({
  id,
  initialItem,
  initialAdminId,
}: {
  id: string;
  initialItem?: VerificationDetail;
  initialAdminId?: string;
}) {
  const router = useRouter();

  const [item, setItem] = useState<VerificationDetail | null>(initialItem || null);
  const [currentAdminId, setCurrentAdminId] = useState<string | null>(initialAdminId || null);
  const [isLoading, setIsLoading] = useState(!initialItem);
  const [decision, setDecision] = useState<"verified" | "revision_requested" | "rejected" | "suspended">("verified");
  const [reason, setReason] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    async function fetchDetail() {
      setIsLoading(true);
      try {
        const res = await getVerificationDetailAction(id);
        if (res.success && res.item) {
          if (res.currentAdminId) setCurrentAdminId(res.currentAdminId);
          setItem(res.item as any);
        } else {
          setItem(null);
        }
      } catch (err) {
        console.error("Gagal memuat detail verifikasi:", err);
        setItem(null);
      } finally {
        setIsLoading(false);
      }
    }

    if (id) {
      fetchDetail();
    }
  }, [id]);

  const isOwnAccount = Boolean(currentAdminId && item && currentAdminId === item.accountId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isOwnAccount) {
      setFeedback({
        type: "error",
        text: "Pelanggaran Aturan: Admin tidak dapat memverifikasi atau memutuskan pengajuan akun sendiri.",
      });
      return;
    }

    if (decision !== "verified" && !reason.trim()) {
      setFeedback({
        type: "error",
        text: "Alasan keputusan wajib diisi untuk penolakan atau permintaan revisi.",
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const res = await transitionVerificationAction({
        requestId: item?.id || id,
        newStatus: decision,
        reason,
        notes: adminNotes,
      });

      if (!res.success) {
        throw new Error(res.error || "Gagal menyimpan keputusan verifikasi.");
      }

      setFeedback({
        type: "success",
        text: "Keputusan verifikasi berhasil dicatat dalam audit trail append-only.",
      });

      setTimeout(() => {
        router.push("/verification");
      }, 1500);
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err.message || "Terjadi kendala saat memproses verifikasi.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex">
      <AdminNavbar />

      <main className="flex-1 p-6 md:p-10 flex flex-col gap-6 overflow-y-auto">
        <div className="mb-2 flex items-center justify-between border-b border-white/[0.08] pb-4">
          <Link
            href="/verification"
            className="inline-flex items-center gap-2 text-xs font-semibold text-white/60 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Antrean Verifikasi
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs px-2.5 py-1 rounded bg-[#14161D] text-white/70 font-mono border border-white/[0.08]">
              ID: {id}
            </span>
          </div>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-slate-400">
            <Clock className="w-8 h-8 animate-spin mx-auto mb-3 text-pink-500" />
            <p>Memuat berkas pengajuan verifikasi...</p>
          </div>
        ) : !item ? (
          <div className="p-8 bg-slate-900/50 rounded-2xl border border-white/10 text-center text-slate-400">
            <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-amber-400" />
            <p>Data pengajuan verifikasi tidak ditemukan.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Profil & Berkas (2 Kolom) */}
            <div className="lg:col-span-2 space-y-6">
              <QuietSurface radius="2xl" elevation="raised" className="p-6">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <h1 className="text-xl font-bold text-white mb-1 flex items-center gap-2 flex-wrap">
                      <span>{item.name}</span>
                      {item.ign && item.ign !== "-" && (
                        <span className="text-xs font-mono text-pink-400 font-normal">
                          ({item.ign})
                        </span>
                      )}
                      {item.specialCardType && (
                        <span className="px-2 py-0.5 rounded bg-[#D8A93A]/20 border border-[#D8A93A]/45 text-[#FDE68A] font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          <span>
                            {getSpecialCardMeta(item.specialCardType)?.name ||
                              item.specialCardType}
                          </span>
                        </span>
                      )}
                    </h1>
                    <p className="text-xs text-slate-400 font-mono">{item.esportId}</p>
                  </div>
                  <StatusBadge
                    status={
                      item.status === "verified"
                        ? "verified"
                        : item.status === "suspended"
                        ? "suspended"
                        : "under_review"
                    }
                    size="sm"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-white/10 text-xs">
                  <div>
                    <span className="text-slate-500 block mb-1">Entitas</span>
                    <span className="font-semibold text-slate-200 capitalize">{item.type}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block mb-1">Divisi Game</span>
                    <span className="font-semibold text-slate-200">{item.game || "-"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block mb-1">Wilayah</span>
                    <span className="font-semibold text-slate-200">{item.region || "Sumatera Barat"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block mb-1">Waktu Pengajuan</span>
                    <span className="text-slate-300">
                      {new Date(item.submittedAtIso).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  {item.approvalStatus && (
                    <div>
                      <span className="text-slate-500 block mb-1">Status Approval Org</span>
                      <span className="font-mono font-bold uppercase text-amber-300">
                        {item.approvalStatus}
                      </span>
                    </div>
                  )}
                  {item.termsAcceptedAt && (
                    <div>
                      <span className="text-slate-500 block mb-1">Bukti S&amp;K</span>
                      <span className="text-emerald-300 font-mono">
                        {item.termsVersion || "resmi"} · {formatWibDate(item.termsAcceptedAt)}
                      </span>
                    </div>
                  )}
                </div>

                {item.specialCardType && (
                  <div className="mt-5 pt-5 border-t border-white/10 flex flex-col sm:flex-row items-center gap-5">
                    <SpecialHoloCardPreview
                      cardType={item.specialCardType}
                      displayName={item.name}
                      ign={item.ign !== "-" ? item.ign : null}
                      ovr={72}
                      roleName={item.type.toUpperCase()}
                      gameShort={(item.game || "ESP").slice(0, 6).toUpperCase()}
                      regionCode={item.regionCode || "SB"}
                      esportId={item.esportId}
                      avatarUrl={item.avatarUrl || null}
                      isVerified={item.status === "verified"}
                      customLabel={item.specialCardLabel || null}
                      size="mini"
                    />
                    <div className="text-xs text-slate-300 space-y-1.5">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#D8A93A] font-bold block">
                        Kartu Khusus Hologram Aktif
                      </span>
                      <p className="font-bold text-white text-sm">
                        {getSpecialCardMeta(item.specialCardType)?.name || item.specialCardType}
                      </p>
                      {item.specialCardLabel && (
                        <p className="text-slate-400">
                          Label Khusus: <strong className="text-white">{item.specialCardLabel}</strong>
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </QuietSurface>

              {/* Atribut Organisasi / EO & Bukti Kredensial */}
              {(item.type === "organizer" ||
                item.type === "community" ||
                item.type === "venue" ||
                item.type === "campus" ||
                item.type === "school") && (
                <QuietSurface radius="2xl" elevation="raised" className="p-6 space-y-4">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#D8A93A]" />
                    <span>Kredensial Organisasi / Event Organizer</span>
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    {item.attributes?.organization_type && (
                      <div>
                        <span className="text-slate-500 block mb-0.5">Status Legalitas / Jenis EO</span>
                        <span className="text-white font-semibold">
                          {item.attributes.organization_type}
                        </span>
                      </div>
                    )}
                    {item.attributes?.founded_year && (
                      <div>
                        <span className="text-slate-500 block mb-0.5">Tahun Berdiri</span>
                        <span className="text-white font-mono font-semibold">
                          {item.attributes.founded_year}
                        </span>
                      </div>
                    )}
                    {item.attributes?.coverage_area && (
                      <div>
                        <span className="text-slate-500 block mb-0.5">Cakupan Wilayah</span>
                        <span className="text-white font-semibold">
                          {item.attributes.coverage_area}
                        </span>
                      </div>
                    )}
                    {item.attributes?.portfolio_url && (
                      <div>
                        <span className="text-slate-500 block mb-0.5">Portofolio / Medsos Resmi</span>
                        {(() => {
                          const href = getSafePortfolioHref(item.attributes.portfolio_url);
                          return href ? (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-sky-400 hover:text-sky-300 font-mono underline break-all"
                            >
                              <Globe className="w-3.5 h-3.5 shrink-0" />
                              <span>{item.attributes.portfolio_url}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          ) : (
                            <span className="font-mono text-white">
                              {item.attributes.portfolio_url}
                            </span>
                          );
                        })()}
                      </div>
                    )}
                  </div>

                  {item.attributes?.experience_summary && (
                    <div className="pt-3 border-t border-white/10 text-xs">
                      <span className="text-slate-400 block mb-1 font-mono uppercase text-[10px]">
                        Rekam Jejak / Rencana Event
                      </span>
                      <p className="text-slate-200 leading-relaxed whitespace-pre-line">
                        {item.attributes.experience_summary}
                      </p>
                    </div>
                  )}

                  {item.termsAcceptedAt && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
                      <FileCheck2 className="w-4 h-4 shrink-0" />
                      <span>
                        Persetujuan S&amp;K versi{" "}
                        <strong className="font-mono">{item.termsVersion || "resmi"}</strong>{" "}
                        tercatat pada {formatWibDate(item.termsAcceptedAt)}.
                      </span>
                    </div>
                  )}
                </QuietSurface>
              )}

              {/* Data Privat Penanggung Jawab (PIC - UU PDP) */}
              {item.profilePrivate &&
                (item.profilePrivate.managerName ||
                  item.profilePrivate.whatsappE164 ||
                  item.profilePrivate.managerWhatsapp ||
                  item.profilePrivate.contactEmail ||
                  item.profilePrivate.addressStreet) && (
                  <QuietSurface
                    radius="2xl"
                    elevation="raised"
                    className="p-6 border border-[#D8A93A]/30 space-y-4"
                  >
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-[#FDE68A] flex items-center gap-2">
                      <Lock className="w-4 h-4 text-[#D8A93A]" />
                      <span>Data Privat Penanggung Jawab (Khusus Admin Verifikator)</span>
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="flex items-start gap-2">
                        <UserCheck className="w-4 h-4 text-[#D8A93A] shrink-0 mt-0.5" />
                        <div>
                          <span className="text-slate-500 block">Nama PIC &amp; Jabatan</span>
                          <span className="text-white font-semibold">
                            {item.profilePrivate.managerName || "-"}
                            {item.profilePrivate.managerRole
                              ? ` (${item.profilePrivate.managerRole})`
                              : ""}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <Phone className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-slate-500 block">WhatsApp Resmi</span>
                          <span className="text-emerald-300 font-mono font-bold">
                            {item.profilePrivate.whatsappE164 ||
                              item.profilePrivate.managerWhatsapp ||
                              "-"}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <Mail className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-slate-500 block">Email Resmi</span>
                          <span className="text-white font-mono break-all">
                            {item.profilePrivate.contactEmail || "-"}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <Home className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-slate-500 block">Alamat Sekretariat</span>
                          <span className="text-slate-200 leading-relaxed">
                            {item.profilePrivate.addressStreet || "-"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </QuietSurface>
                )}

              {/* Berkas Bukti Digital */}
              <QuietSurface radius="2xl" elevation="raised" className="p-6">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-pink-400" />
                  Berkas Bukti Verifikasi (URL Bertanda Tangan 60 Detik)
                </h2>

                <div className="space-y-3">
                  {item.documents.map((doc, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3.5 rounded-xl bg-slate-800/40 border border-white/5 hover:border-white/10 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-pink-500/10 flex items-center justify-center text-pink-400">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-white">{doc.title}</p>
                          <p className="text-xs text-slate-400">
                            {doc.type} · {doc.fileSize}
                          </p>
                        </div>
                      </div>
                      {doc.url && doc.url.startsWith("https://") ? (
                        <a
                          href={doc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-slate-200 transition-colors"
                        >
                          Buka Dokumen <ExternalLink className="w-3 h-3 text-slate-400" />
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.03] text-xs text-slate-500">
                          {doc.unavailableReason || "URL aman tidak tersedia"}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </QuietSurface>
            </div>

            {/* Panel Keputusan Admin (1 Kolom) */}
            <div className="space-y-6">
              <QuietSurface radius="2xl" elevation="raised" className="p-6">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Keputusan Verifikasi
                </h2>

                {isOwnAccount ? (
                  <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs leading-relaxed flex items-start gap-2.5">
                    <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold mb-1">Akses Dibatasi</p>
                      <p>
                        Akun ini teridentifikasi milik Anda sendiri. Sesuai prinsip integritas V3, Anda tidak dapat memverifikasi atau merevisi pengajuan akun Anda sendiri.
                      </p>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-2">
                        Tindakan
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setDecision("verified")}
                          className={`p-2.5 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            decision === "verified"
                              ? "bg-emerald-500/20 border-emerald-500 text-emerald-300"
                              : "bg-slate-800/50 border-white/5 text-slate-400 hover:border-white/10"
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Setujui
                        </button>

                        <button
                          type="button"
                          onClick={() => setDecision("revision_requested")}
                          className={`p-2.5 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            decision === "revision_requested"
                              ? "bg-amber-500/20 border-amber-500 text-amber-300"
                              : "bg-slate-800/50 border-white/5 text-slate-400 hover:border-white/10"
                          }`}
                        >
                          <AlertTriangle className="w-3.5 h-3.5" /> Minta Revisi
                        </button>

                        <button
                          type="button"
                          onClick={() => setDecision("rejected")}
                          className={`p-2.5 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            decision === "rejected"
                              ? "bg-rose-500/20 border-rose-500 text-rose-300"
                              : "bg-slate-800/50 border-white/5 text-slate-400 hover:border-white/10"
                          }`}
                        >
                          <XCircle className="w-3.5 h-3.5" /> Tolak
                        </button>

                        <button
                          type="button"
                          onClick={() => setDecision("suspended")}
                          className={`p-2.5 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            decision === "suspended"
                              ? "bg-purple-500/20 border-purple-500 text-purple-300"
                              : "bg-slate-800/50 border-white/5 text-slate-400 hover:border-white/10"
                          }`}
                        >
                          <AlertOctagon className="w-3.5 h-3.5" /> Tangguhkan
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Alasan Keputusan {decision !== "verified" && <span className="text-rose-400">*</span>}
                      </label>
                      <textarea
                        rows={3}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder={
                          decision === "verified"
                            ? "Catatan persetujuan (opsional)"
                            : "Jelaskan alasan atau instruksi revisi dokumen..."
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-800/60 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-500 resize-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Catatan Internal Admin (Opsional)
                      </label>
                      <textarea
                        rows={2}
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value)}
                        placeholder="Hanya dapat dilihat oleh admin..."
                        className="w-full px-3 py-2 rounded-xl bg-slate-800/60 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-500 resize-none"
                      />
                    </div>

                    {feedback && (
                      <div
                        className={`p-3 rounded-xl text-xs ${
                          feedback.type === "success"
                            ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300"
                            : "bg-rose-500/10 border border-rose-500/30 text-rose-300"
                        }`}
                      >
                        {feedback.text}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-medium text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-lg shadow-pink-600/20"
                    >
                      {isSubmitting ? (
                        <>
                          <Clock className="w-3.5 h-3.5 animate-spin" /> Menyimpan Keputusan...
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" /> Konfirmasi Keputusan
                        </>
                      )}
                    </button>
                  </form>
                )}
              </QuietSurface>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
