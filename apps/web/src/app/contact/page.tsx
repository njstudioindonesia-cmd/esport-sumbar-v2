"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { submitContactInquiryAction } from "@/app/actions/reports";
import { Mail, MessageSquare, Shield, MapPin, Send, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState("bantuan_teknis");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setErrorMsg("Mohon lengkapi nama, email, dan isi pesan Anda.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    const finalSubject = subject.trim()
      ? `[${category}] ${subject.trim()}`
      : `[${category}] Pertanyaan Layanan`;

    const res = await submitContactInquiryAction({
      name: name.trim(),
      email: email.trim(),
      subject: finalSubject,
      message: message.trim(),
    });

    setIsSubmitting(false);

    if (res.success) {
      setSubmittedNotice(
        res.message || "Pesan Anda berhasil tercatat di sistem layanan ESPORT SUMBAR."
      );
      setSubject("");
      setMessage("");
    } else {
      setErrorMsg(res.error || "Gagal menyimpan pesan. Silakan kirim email ke halo@esportsumbar.id.");
    }
  };

  return (
    <div className="min-h-screen bg-[#05051A] text-[#F5F7FF] flex flex-col">
      <Navbar />

      <main className="flex-1 py-10 pb-24 lg:pb-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto w-full">
        <div className="flex items-center gap-2 text-xs font-mono text-[#8E97B4] mb-6">
          <Link href="/" className="hover:text-white transition-colors">
            Beranda
          </Link>
          <span>/</span>
          <span className="text-white">Hubungi Kami</span>
        </div>

        <header className="mb-10">
          <span className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-widest text-[#FF4D79] mb-2">
            <MessageSquare className="w-4 h-4" />
            <span>Pusat Layanan &amp; Bantuan</span>
          </span>
          <h1 className="font-heading text-3xl sm:text-5xl font-bold uppercase tracking-tight text-white mb-3">
            Hubungi Tim ESPORT SUMBAR
          </h1>
          <p className="text-sm sm:text-base text-[#8E97B4] max-w-2xl leading-relaxed">
            Sampaikan pertanyaan seputar kartu ESPORT ID, kendala verifikasi, koneksi 7 entitas,
            atau permohonan hak perlindungan data pribadi (UU PDP).
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Official Contact Channels */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="p-5 rounded-2xl bg-[#0C0C26] border border-[#242456] flex items-start gap-3.5">
              <Mail className="w-5 h-5 text-[#FF4D79] shrink-0 mt-0.5" />
              <div>
                <span className="text-xs font-mono uppercase text-[#8E97B4] block">
                  Email Resmi Tunggal
                </span>
                <a
                  href="mailto:halo@esportsumbar.id"
                  className="text-sm font-bold text-white hover:text-[#FF4D79] transition-colors"
                >
                  halo@esportsumbar.id
                </a>
                <p className="text-xs text-[#8E97B4] mt-1">
                  Layanan umum, verifikasi, kerja sama, dan hak data pribadi (UU PDP).
                </p>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#0C0C26] border border-[#242456] flex items-start gap-3.5">
              <Shield className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
              <div>
                <span className="text-xs font-mono uppercase text-[#8E97B4] block">
                  Perlindungan Data Pribadi
                </span>
                <p className="text-xs text-[#C8CEEA] mt-1 leading-relaxed">
                  Permohonan koreksi atau penghapusan data pribadi sesuai UU No. 27/2022 diproses
                  melalui formulir ini atau email <strong className="text-white">halo@esportsumbar.id</strong>.
                </p>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#0C0C26] border border-[#242456] flex items-start gap-3.5">
              <MapPin className="w-5 h-5 text-[#2BB673] shrink-0 mt-0.5" />
              <div>
                <span className="text-xs font-mono uppercase text-[#8E97B4] block">
                  Cakupan Layanan
                </span>
                <span className="text-sm font-bold text-white block">
                  19 Kota &amp; Kabupaten Sumatera Barat
                </span>
                <p className="text-xs text-[#8E97B4] mt-1">
                  Platform digital independen untuk ekosistem esport Ranah Minang.
                </p>
              </div>
            </div>
          </div>

          {/* Direct Database Contact Form */}
          <div className="lg:col-span-7">
            <div className="p-6 sm:p-8 rounded-2xl bg-[#0C0C26] border border-[#242456]">
              {submittedNotice ? (
                <div className="py-10 flex flex-col items-center text-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#2BB673]/15 text-[#2BB673] border border-[#2BB673]/30 flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h2 className="font-heading text-2xl font-bold uppercase text-white">
                    Pesan Tercatat di Sistem
                  </h2>
                  <p className="text-xs text-[#C8CEEA] max-w-md leading-relaxed">
                    {submittedNotice}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedNotice(null)}
                    className="mt-3 min-h-[42px] px-5 py-2 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-xs font-semibold text-white cursor-pointer"
                  >
                    Kirim Pesan Lain
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                  <h2 className="font-heading text-xl font-bold uppercase text-white mb-1">
                    Kirim Pesan ke Tim Layanan
                  </h2>

                  {errorMsg && (
                    <div className="p-3.5 rounded-xl bg-[#F04438]/10 border border-[#F04438]/40 text-xs text-[#F87171] flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-[#C8CEEA] block mb-1.5">
                        Nama Lengkap *
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Nama Anda"
                        required
                        className="w-full min-h-[44px] bg-[#14143A] border border-[#242456] focus:border-[#D91147] rounded-xl px-3.5 text-sm text-white placeholder:text-[#8E97B4] outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#C8CEEA] block mb-1.5">
                        Alamat Email *
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nama@email.com"
                        required
                        className="w-full min-h-[44px] bg-[#14143A] border border-[#242456] focus:border-[#D91147] rounded-xl px-3.5 text-sm text-white placeholder:text-[#8E97B4] outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-[#C8CEEA] block mb-1.5">
                      Kategori Layanan
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full min-h-[44px] bg-[#14143A] border border-[#242456] focus:border-[#D91147] rounded-xl px-3.5 text-sm text-white outline-none"
                    >
                      <option value="bantuan_teknis">Bantuan Teknis / Akun</option>
                      <option value="verifikasi">Pertanyaan Verifikasi Lencana</option>
                      <option value="privasi">Permohonan Data Pribadi (UU PDP)</option>
                      <option value="laporan_konten">Pelaporan Konten / Profil</option>
                      <option value="kerja_sama">Kerja Sama Ekosistem</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-[#C8CEEA] block mb-1.5">
                      Subjek Pesan
                    </label>
                    <input
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Ringkasan topik Anda"
                      className="w-full min-h-[44px] bg-[#14143A] border border-[#242456] focus:border-[#D91147] rounded-xl px-3.5 text-sm text-white placeholder:text-[#8E97B4] outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-[#C8CEEA] block mb-1.5">
                      Isi Pesan *
                    </label>
                    <textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tuliskan detail pertanyaan atau kendala Anda (minimal 15 karakter)..."
                      rows={5}
                      required
                      minLength={15}
                      className="w-full p-3.5 bg-[#14143A] border border-[#242456] focus:border-[#D91147] rounded-xl text-sm text-white placeholder:text-[#8E97B4] outline-none resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full min-h-[46px] rounded-xl bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors mt-1 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Mengirim Pesan...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Kirim Pesan</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
