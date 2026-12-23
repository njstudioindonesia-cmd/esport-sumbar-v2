"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EditorialBackdrop } from "@/components/ui/EditorialBackdrop";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import { BRAND_CONTACT } from "@/lib/config/brand-contact";
import { submitContactInquiryAction } from "@/app/actions/reports";
import {
  Mail,
  MessageSquare,
  Shield,
  MapPin,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronRight,
  Phone,
  AtSign,
  ExternalLink,
} from "lucide-react";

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
      setErrorMsg(
        res.error ||
          `Gagal menyimpan pesan. Silakan kirim email ke ${BRAND_CONTACT.email} atau hubungi WhatsApp ${BRAND_CONTACT.whatsappDisplay}.`
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 pb-16 lg:pb-0">
        {/* Band 1: Arena Obsidian Editorial Masthead */}
        <section className="relative overflow-hidden bg-[#0B0C10] border-b border-white/12 py-12 sm:py-16">
          <EditorialBackdrop variant="media" opacityClass="opacity-[0.16]" />
          <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav
              aria-label="Navigasi halaman"
              className="flex items-center gap-2 text-xs font-mono text-[#A8ABB6] mb-6 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
            >
              <Link href="/" className="hover:text-[#F7F6F2] transition-colors">
                Beranda
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-[#D8A93A] font-bold">Hubungi Kami</span>
            </nav>

            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              <span>Pusat Layanan &amp; Bantuan</span>
            </span>
            <h1 className="font-heading text-4xl sm:text-6xl font-black uppercase tracking-tight text-[#F7F6F2] mt-2 leading-[0.95] drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
              Hubungi Tim ESPORT SUMBAR
            </h1>
            <p className="text-sm sm:text-base text-[#D4D7E0] max-w-2xl mt-4 leading-relaxed drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              Sampaikan pertanyaan seputar kartu ESPORT ID, kendala verifikasi, koneksi 8 entitas,
              kemitraan Event Organizer, atau permohonan hak perlindungan data pribadi (UU PDP).
            </p>
          </div>
        </section>

        {/* Band 2: Warm Editorial Stone 2-Column Split */}
        <section className="bg-[#F3F0E8] text-[#111216] py-12 sm:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <RevealBlock>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
                {/* Left Column: Official Brand Channels & UU PDP Rights */}
                <div className="lg:col-span-5 divide-y divide-[#111216]/14 border-y border-[#111216]/14">
                  <div className="py-6 flex items-start gap-4">
                    <Mail className="w-5 h-5 text-[#B80D3B] shrink-0 mt-1" aria-hidden="true" />
                    <div>
                      <span className="font-mono text-xs uppercase tracking-wider text-[#4E5260] block">
                        Email Resmi
                      </span>
                      <a
                        href={BRAND_CONTACT.emailHref}
                        className="font-heading text-2xl font-black text-[#111216] hover:text-[#B80D3B] transition-colors mt-0.5 block break-all"
                      >
                        {BRAND_CONTACT.email}
                      </a>
                      <p className="text-sm text-[#4E5260] mt-1.5 leading-relaxed">
                        Layanan umum, verifikasi satu pintu, kemitraan turnamen EO, sponsor, dan
                        permintaan hak subjek data pribadi.
                      </p>
                    </div>
                  </div>

                  <div className="py-6 flex items-start gap-4">
                    <Phone className="w-5 h-5 text-[#157A4B] shrink-0 mt-1" aria-hidden="true" />
                    <div>
                      <span className="font-mono text-xs uppercase tracking-wider text-[#4E5260] block">
                        WhatsApp Resmi
                      </span>
                      <a
                        href={BRAND_CONTACT.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-heading text-2xl font-black text-[#111216] hover:text-[#157A4B] transition-colors mt-0.5 inline-flex items-center gap-2"
                      >
                        <span>{BRAND_CONTACT.whatsappDisplay}</span>
                        <ExternalLink className="w-4 h-4 opacity-70" aria-hidden="true" />
                      </a>
                      <p className="text-sm text-[#4E5260] mt-1.5 leading-relaxed">
                        Respon cepat untuk dukungan teknis akun, penyelenggaraan turnamen EO, dan
                        koordinasi sponsor atau mitra venue.
                      </p>
                    </div>
                  </div>

                  <div className="py-6 flex items-start gap-4">
                    <AtSign className="w-5 h-5 text-[#B80D3B] shrink-0 mt-1" aria-hidden="true" />
                    <div>
                      <span className="font-mono text-xs uppercase tracking-wider text-[#4E5260] block">
                        Instagram Resmi
                      </span>
                      <a
                        href={BRAND_CONTACT.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-heading text-2xl font-black text-[#111216] hover:text-[#B80D3B] transition-colors mt-0.5 inline-flex items-center gap-2"
                      >
                        <span>{BRAND_CONTACT.instagramHandle}</span>
                        <ExternalLink className="w-4 h-4 opacity-70" aria-hidden="true" />
                      </a>
                      <p className="text-sm text-[#4E5260] mt-1.5 leading-relaxed">
                        Informasi jadwal turnamen, sorotan komunitas, dan pengumuman resmi ekosistem
                        esport Sumatera Barat.
                      </p>
                    </div>
                  </div>

                  <div className="py-6 flex items-start gap-4">
                    <Shield className="w-5 h-5 text-[#8A6208] shrink-0 mt-1" aria-hidden="true" />
                    <div>
                      <span className="font-mono text-xs uppercase tracking-wider text-[#4E5260] block">
                        Hak Perlindungan Data Pribadi (UU PDP)
                      </span>
                      <p className="text-sm text-[#4E5260] mt-1.5 leading-relaxed">
                        Permohonan akses, koreksi, atau penghapusan data pribadi sesuai UU No. 27
                        Tahun 2022 diproses langsung melalui formulir di samping atau email{" "}
                        <strong className="text-[#111216]">{BRAND_CONTACT.email}</strong>.
                      </p>
                      <Link
                        href="/privacy"
                        className="link-editorial text-xs uppercase tracking-wider text-[#B80D3B] mt-3"
                      >
                        Baca Kebijakan Privasi
                      </Link>
                    </div>
                  </div>

                  <div className="py-6 flex items-start gap-4">
                    <MapPin className="w-5 h-5 text-[#111216] shrink-0 mt-1" aria-hidden="true" />
                    <div>
                      <span className="font-mono text-xs uppercase tracking-wider text-[#4E5260] block">
                        Cakupan Layanan
                      </span>
                      <span className="font-heading text-xl font-black uppercase text-[#111216] mt-0.5 block">
                        19 Kota &amp; Kabupaten Sumatera Barat
                      </span>
                      <p className="text-sm text-[#4E5260] mt-1.5 leading-relaxed">
                        Platform digital independen untuk seluruh ekosistem esport Ranah Minang.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Right Column: Clean Hairline Contact Form */}
                <div className="lg:col-span-7 lg:border-l lg:border-[#111216]/14 lg:pl-12">
                  {submittedNotice ? (
                    <div className="py-10 border-t-2 border-[#111216] flex flex-col items-start gap-4">
                      <CheckCircle2 className="w-8 h-8 text-[#157A4B]" aria-hidden="true" />
                      <h2 className="font-heading text-3xl font-black uppercase text-[#111216]">
                        Pesan Tercatat di Sistem
                      </h2>
                      <p className="text-sm sm:text-base text-[#4E5260] max-w-lg leading-relaxed">
                        {submittedNotice}
                      </p>
                      <button
                        type="button"
                        onClick={() => setSubmittedNotice(null)}
                        className="btn-v5-outline-light text-xs uppercase tracking-wider mt-2"
                      >
                        Kirim Pesan Lain
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                      <div className="pb-4 border-b-2 border-[#111216]">
                        <span className="font-mono text-xs uppercase tracking-widest text-[#B80D3B] font-bold">
                          Formulir Layanan Langsung
                        </span>
                        <h2 className="font-heading text-2xl sm:text-3xl font-black uppercase text-[#111216] mt-0.5">
                          Kirim Pesan ke Tim Layanan
                        </h2>
                      </div>

                      {errorMsg && (
                        <div
                          role="alert"
                          className="p-3.5 border-l-[3px] border-[#B80D3B] bg-[#FAF9F5] text-sm text-[#B80D3B] flex items-start gap-2.5"
                        >
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{errorMsg}</span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label
                            htmlFor="contact-name"
                            className="font-mono text-xs font-bold uppercase tracking-wider text-[#111216] block mb-1.5"
                          >
                            Nama Lengkap *
                          </label>
                          <input
                            id="contact-name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Nama Anda"
                            required
                            className="w-full min-h-[46px] bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#B80D3B] rounded-lg px-3.5 text-sm text-[#111216] placeholder:text-[#4E5260]/65 outline-none transition-colors"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="contact-email"
                            className="font-mono text-xs font-bold uppercase tracking-wider text-[#111216] block mb-1.5"
                          >
                            Alamat Email *
                          </label>
                          <input
                            id="contact-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="nama@email.com"
                            required
                            className="w-full min-h-[46px] bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#B80D3B] rounded-lg px-3.5 text-sm text-[#111216] placeholder:text-[#4E5260]/65 outline-none transition-colors"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="contact-category"
                          className="font-mono text-xs font-bold uppercase tracking-wider text-[#111216] block mb-1.5"
                        >
                          Kategori Layanan
                        </label>
                        <select
                          id="contact-category"
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full min-h-[46px] bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#B80D3B] rounded-lg px-3.5 text-sm text-[#111216] outline-none transition-colors"
                        >
                          <option value="bantuan_teknis">Bantuan Teknis / Akun</option>
                          <option value="verifikasi">Pertanyaan Verifikasi Lencana</option>
                          <option value="privasi">Permohonan Data Pribadi (UU PDP)</option>
                          <option value="laporan_konten">Pelaporan Konten / Profil</option>
                          <option value="kerja_sama">Kerja Sama Ekosistem &amp; EO</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="contact-subject"
                          className="font-mono text-xs font-bold uppercase tracking-wider text-[#111216] block mb-1.5"
                        >
                          Subjek Pesan
                        </label>
                        <input
                          id="contact-subject"
                          type="text"
                          value={subject}
                          onChange={(e) => setSubject(e.target.value)}
                          placeholder="Ringkasan topik Anda"
                          className="w-full min-h-[46px] bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#B80D3B] rounded-lg px-3.5 text-sm text-[#111216] placeholder:text-[#4E5260]/65 outline-none transition-colors"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="contact-message"
                          className="font-mono text-xs font-bold uppercase tracking-wider text-[#111216] block mb-1.5"
                        >
                          Isi Pesan *
                        </label>
                        <textarea
                          id="contact-message"
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          placeholder="Tuliskan detail pertanyaan atau kendala Anda (minimal 15 karakter)..."
                          rows={5}
                          required
                          minLength={15}
                          className="w-full p-3.5 bg-[#FAF9F5] border border-[#111216]/20 focus:border-[#B80D3B] rounded-lg text-sm text-[#111216] placeholder:text-[#4E5260]/65 outline-none resize-none transition-colors"
                        />
                      </div>

                      <div className="pt-1 flex flex-wrap items-center gap-3">
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="btn-v5-primary w-full sm:w-auto text-xs uppercase tracking-wider disabled:opacity-50"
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

                        <a
                          href={BRAND_CONTACT.whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-v5-outline-light w-full sm:w-auto text-xs uppercase tracking-wider"
                        >
                          <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Chat WhatsApp</span>
                        </a>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </RevealBlock>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
