import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Award,
  ShieldCheck,
  Users,
  GraduationCap,
  Gamepad2,
  Scale,
  AlertTriangle,
  Trophy,
  ArrowRight,
  Clock,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { TOURNAMENT_TIER_CONFIG } from "@esport-sumbar/domain";

export const metadata: Metadata = {
  title: "Ketentuan & Formula Sistem Rating ESBR V1 | ESPORT SUMBAR",
  description:
    "Panduan resmi dan rumus matematis perhitungan Player Rating, Team Rating, Coach Rating, bobot tier turnamen, serta regulasi anti-manipulasi ESPORT SUMBAR.",
};

export default function RatingRulesPage() {
  return (
    <div className="min-h-screen bg-[#060814] text-[#F5F7FF] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-28 lg:pb-16 flex flex-col gap-8">
        {/* HERO */}
        <section className="relative rounded-3xl overflow-hidden border border-white/10 bg-gradient-to-br from-[#161936] via-[#0B0F22] to-[#070916] p-6 sm:p-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#F7D774] text-xs font-mono font-bold uppercase tracking-wider">
            <Scale className="w-3.5 h-3.5" />
            Dokumen Resmi Analitik Esport • ESBR V1
          </span>
          <h1 className="font-heading text-3xl sm:text-5xl font-extrabold uppercase text-white mt-3 leading-[1.03]">
            Ketentuan &amp; Formula <span className="text-[#F7D774]">Sistem Rating</span>
          </h1>
          <p className="text-sm text-[#CBD5E1] mt-3 leading-relaxed max-w-3xl">
            Sistem Rating <strong>ESPORT SUMBAR Rating (ESBR V1)</strong> dirancang dengan kaidah
            analitik kompetitif modern agar setiap angka <strong>OVR (40-99)</strong> pada kartu
            Atlet, Tim, Pelatih, dan Event Organizer bersifat objektif, adil, saling terhubung, dan
            kebal terhadap manipulasi atau boosting.
          </p>
        </section>

        {/* 1. PLAYER RATING */}
        <section className="p-6 sm:p-8 rounded-3xl bg-[#0D1124] border border-white/10 flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <Gamepad2 className="w-5 h-5 text-[#FF4D79]" />
            <h2 className="font-heading text-2xl font-extrabold uppercase text-white">
              1. Formula Player Rating (Atlet OVR 40-99)
            </h2>
          </div>
          <p className="text-sm text-[#CBD5E1] leading-relaxed">
            Setiap atlet memulai dari titik awal <strong>1200 ESBR Points (OVR 58, status Provisional)</strong>.
            Setiap pertandingan resmi di turnamen ber-rating menghitung probabilitas menang berdasarkan
            selisih kekuatan lawan (kurva logistik Elo/Glicko-2):
          </p>
          <div className="p-4 rounded-2xl bg-[#070A16] border border-white/10 font-mono text-xs text-[#F7D774] overflow-x-auto">
            E_expected = 1 / (1 + 10 ^ ((R_lawan - R_pemain) / 400))
            <br />
            Delta_Match = K_tier × MOV_mult × (S_actual - E_expected) + IPI_bonus
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[#CBD5E1]">
            <li className="p-4 rounded-2xl bg-[#070A16] border border-white/10">
              <strong className="text-white block mb-1">Skor Hibrida Realistis (Match + IPI)</strong>
              Jika EO hanya memasukkan hasil skor pertandingan (menang/kalah atau peringkat lobby
              Battle Royale), rating tetap terhitung akurat dari kekuatan lawan &amp; bobot tier. Jika
              EO mengisi statistik K/D/A, objektif, skor 1-10, atau MVP, sistem menambahkan
              kalibrasi <strong>Individual Performance Index (IPI)</strong> hingga +10 / -8 poin.
            </li>
            <li className="p-4 rounded-2xl bg-[#070A16] border border-white/10">
              <strong className="text-white block mb-1">Bayesian Confidence Shrinkage (Anti-Smurf)</strong>
              Pemain baru tidak dapat melonjak ke OVR 90 hanya dari 1 kemenangan. Faktor keyakinan
              sampel <code>1 - e^(-match/6)</code> membuat kenaikan OVR stabil dan menuntut
              konsistensi minimal 3 match untuk melepas status Provisional dan 15 match untuk syarat
              Legend.
            </li>
          </ul>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2">
            {[
              { code: "MEC", name: "Mechanics", desc: "Keterampilan individu & akurasi" },
              { code: "IMP", name: "Impact", desc: "KDA, kontribusi kill & MVP" },
              { code: "OBJ", name: "Objective", desc: "Kontrol objektif & clutch" },
              { code: "CON", name: "Consistency", desc: "Stabilitas rasio kemenangan" },
              { code: "EXP", name: "Experience", desc: "Volume pertandingan resmi" },
              { code: "TWR", name: "Teamwork", desc: "Assist & sinergi tim" },
            ].map((s) => (
              <div
                key={s.code}
                className="p-3 rounded-xl bg-[#070A16] border border-white/10 text-center"
              >
                <span className="font-heading text-lg font-extrabold text-[#F7D774] block">
                  {s.code}
                </span>
                <span className="text-xs font-bold text-white block">{s.name}</span>
                <span className="text-[10px] text-[#94A3B8] block mt-0.5">{s.desc}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 2. TOURNAMENT TIER MULTIPLIERS */}
        <section className="p-6 sm:p-8 rounded-3xl bg-[#0D1124] border border-white/10 flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-[#F7D774]" />
            <h2 className="font-heading text-2xl font-extrabold uppercase text-white">
              2. Klasifikasi Bobot Tier Turnamen &amp; Gerbang EO
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[11px] font-mono uppercase text-[#94A3B8]">
                  <th className="py-3 pr-4">Kelas Turnamen</th>
                  <th className="py-3 px-3 text-center">K-Factor</th>
                  <th className="py-3 px-3 text-center">Bobot</th>
                  <th className="py-3 px-3 text-center">Bonus Juara 1</th>
                  <th className="py-3 pl-3">Syarat Pengesahan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-[#CBD5E1]">
                {Object.values(TOURNAMENT_TIER_CONFIG).map((spec) => (
                  <tr key={spec.id}>
                    <td className="py-3 pr-4">
                      <strong className="text-white block">{spec.label}</strong>
                      <span className="text-[11px] text-[#94A3B8]">{spec.description}</span>
                    </td>
                    <td className="py-3 px-3 text-center font-mono font-bold text-white">
                      {spec.kFactor}
                    </td>
                    <td className="py-3 px-3 text-center font-mono font-bold text-[#F7D774]">
                      {spec.tierWeight}x
                    </td>
                    <td className="py-3 px-3 text-center font-mono text-[#34D399]">
                      +{spec.podiumBonus.first} pts
                    </td>
                    <td className="py-3 pl-3">
                      {spec.requiresAdminApproval
                        ? "EO Terverifikasi + Persetujuan Admin"
                        : spec.requiresVerifiedEo
                        ? "Otomatis untuk EO Terverifikasi"
                        : "Terbuka (0 Poin Rating Resmi)"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 3. CONNECTED TEAM & COACH RATING */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="p-6 rounded-3xl bg-[#0D1124] border border-white/10 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#38BDF8]" />
              <h2 className="font-heading text-xl font-extrabold uppercase text-white">
                3. Rating Tim (Terhubung ke Pemain)
              </h2>
            </div>
            <p className="text-xs text-[#CBD5E1] leading-relaxed">
              Rating Tim dihitung ulang otomatis setiap kali pemain bertanding atau roster tim
              berubah:
            </p>
            <ul className="space-y-2 text-xs text-[#CBD5E1]">
              <li className="p-3 rounded-xl bg-[#070A16] border border-white/10">
                <strong className="text-[#F7D774]">65% Roster Core Power (POW):</strong> Rata-rata
                berbobot Top-5 Player OVR roster aktif (dengan penalti kelengkapan jika kurang dari
                3 pemain agar tim solo tidak memanipulasi klasemen).
              </li>
              <li className="p-3 rounded-xl bg-[#070A16] border border-white/10">
                <strong className="text-[#F7D774]">20% Rekor Kompetitif (WIN):</strong> Akumulasi
                ESBR poin pertandingan tim dan podium turnamen resmi.
              </li>
              <li className="p-3 rounded-xl bg-[#070A16] border border-white/10">
                <strong className="text-[#F7D774]">15% Sinergi &amp; Pelatih (SYN + COA):</strong>{" "}
                Jumlah pertandingan bersama roster aktif ditambah kontribusi OVR Pelatih aktif tim.
              </li>
            </ul>
          </div>

          <div className="p-6 rounded-3xl bg-[#0D1124] border border-white/10 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[#F7D774]" />
              <h2 className="font-heading text-xl font-extrabold uppercase text-white">
                4. Rating Pelatih (Terhubung ke Tim &amp; ΔOVR)
              </h2>
            </div>
            <p className="text-xs text-[#CBD5E1] leading-relaxed">
              Rating Pelatih mencerminkan dampak nyata kepemimpinan taktis terhadap tim yang
              diasuhnya:
            </p>
            <ul className="space-y-2 text-xs text-[#CBD5E1]">
              <li className="p-3 rounded-xl bg-[#070A16] border border-white/10">
                <strong className="text-[#F7D774]">40% Performa Tim Asuhan (WIN/TAC):</strong> Rasio
                kemenangan dan level OVR tim selama masa kepelatihan aktif.
              </li>
              <li className="p-3 rounded-xl bg-[#070A16] border border-white/10">
                <strong className="text-[#F7D774]">35% Pengembangan Pemain (DEV):</strong> Rata-rata
                kenaikan ΔOVR pemain pada roster tim yang ia latih.
              </li>
              <li className="p-3 rounded-xl bg-[#070A16] border border-white/10">
                <strong className="text-[#F7D774]">25% Podium &amp; Jam Terbang (LDR/EXP):</strong>{" "}
                Jumlah podium kejuaraan yang dipimpin, sertifikasi, dan total match resmi.
              </li>
            </ul>
          </div>
        </section>

        {/* 5. CARD TIER GATE & INACTIVITY DECAY */}
        <section className="p-6 sm:p-8 rounded-3xl bg-[#0D1124] border border-white/10 flex flex-col gap-5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#2BB673]" />
            <h2 className="font-heading text-2xl font-extrabold uppercase text-white">
              5. Kenaikan Tier Kartu, Decay &amp; Integritas Anti-Boosting
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-4 rounded-2xl bg-[#2A1910]/60 border border-[#D4956A]/50">
              <span className="font-heading text-lg font-extrabold text-[#E8B692] block">
                ROOKIE (40-64)
              </span>
              <p className="text-[#CBD5E1] mt-1">
                Burnished Bronze. Termasuk seluruh pemain Provisional (&lt; 3 match resmi).
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#192232]/70 border border-[#CBD5E1]/45">
              <span className="font-heading text-lg font-extrabold text-[#E2E8F0] block">
                CONTENDER (65-76)
              </span>
              <p className="text-[#CBD5E1] mt-1">
                Platinum Silver. Batas maksimal bagi akun yang belum Terverifikasi Emas.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#281E09]/70 border border-[#D4AF37]/60">
              <span className="font-heading text-lg font-extrabold text-[#F7D774] block">
                ELITE (77-87)
              </span>
              <p className="text-[#CBD5E1] mt-1">
                24K Championship Gold. <strong>Wajib Verifikasi Emas ESPORT SUMBAR.</strong>
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#220B1B]/75 border border-[#FF2E63]/55">
              <span className="font-heading text-lg font-extrabold text-[#FBE082] block">
                LEGEND (88-99)
              </span>
              <p className="text-[#CBD5E1] mt-1">
                Crowned Obsidian Prism. <strong>Wajib Verifikasi Emas + min. 15 match resmi.</strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-[#070A16] border border-white/10 flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#F7D774] shrink-0 mt-0.5" />
              <div>
                <strong className="text-white block">Aturan Inactivity Decay (90 Hari)</strong>
                <p className="text-[#94A3B8] mt-1 leading-relaxed">
                  Pemain yang tidak mengikuti pertandingan resmi selama lebih dari 90 hari akan
                  mengalami penyesuaian bertahap -15 ESBR poin per 30 hari hingga batas lantai 1050
                  poin agar papan peringkat selalu mencerminkan kompetitor aktif.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#070A16] border border-white/10 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#FF4D79] shrink-0 mt-0.5" />
              <div>
                <strong className="text-white block">Sanksi Manipulasi &amp; Match-Fixing</strong>
                <p className="text-[#94A3B8] mt-1 leading-relaxed">
                  Seluruh perubahan rating tercatat permanen di audit ledger. Turnamen fiktif, joki
                  akun, atau pengaturan skor oleh EO maupun peserta berakibat pencabutan status
                  verifikasi, pembatalan poin, dan penangguhan akun.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link
              href="/leaderboard"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white text-xs font-bold inline-flex items-center gap-2"
            >
              <span>Lihat Papan Peringkat Live</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/tournaments"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white text-xs font-bold inline-flex items-center gap-2"
            >
              <span>Jelajahi Turnamen Aktif</span>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
