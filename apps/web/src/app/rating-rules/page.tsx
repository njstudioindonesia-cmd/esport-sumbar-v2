import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, AlertTriangle } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import { TOURNAMENT_TIER_CONFIG } from "@esport-sumbar/domain";

export const metadata: Metadata = {
  title: "Ketentuan & Formula Sistem Rating ESBR V1",
  description:
    "Panduan resmi dan rumus matematis perhitungan Player Rating, Team Rating, Coach Rating, bobot tier turnamen, serta regulasi anti-manipulasi ESPORT SUMBAR.",
};

const PLAYER_SUB_ATTRIBUTES = [
  { code: "MEC", name: "Mechanics", desc: "Keterampilan individu & akurasi" },
  { code: "IMP", name: "Impact", desc: "KDA, kontribusi kill & MVP" },
  { code: "OBJ", name: "Objective", desc: "Kontrol objektif & clutch" },
  { code: "CON", name: "Consistency", desc: "Stabilitas rasio kemenangan" },
  { code: "EXP", name: "Experience", desc: "Volume pertandingan resmi" },
  { code: "TWR", name: "Teamwork", desc: "Assist & sinergi tim" },
] as const;

const CARD_TIER_GATES = [
  {
    tier: "ROOKIE (40-64)",
    material: "Burnished Copper-Bronze",
    accentClass: "text-[#9A3412]",
    rule: "Level awal seluruh profil, termasuk pemain berstatus Provisional (kurang dari 3 match resmi).",
  },
  {
    tier: "CONTENDER (65-76)",
    material: "Brushed Titanium-Silver",
    accentClass: "text-[#4E5260]",
    rule: "Batas maksimal kenaikan tier bagi akun yang belum menyelesaikan Verifikasi Emas.",
  },
  {
    tier: "ELITE (77-87)",
    material: "24K Songket Gold",
    accentClass: "text-[#8A6208]",
    rule: "Wajib Verifikasi Emas ESPORT SUMBAR dengan rekam pertandingan resmi yang konsisten.",
  },
  {
    tier: "LEGEND (88-99)",
    material: "Forged Carbon Marawa",
    accentClass: "text-[#B80D3B]",
    rule: "Wajib Verifikasi Emas serta minimal 15 pertandingan resmi ber-rating ESBR.",
  },
] as const;

export default function RatingRulesPage() {
  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col font-sans overflow-x-clip">
      <Navbar />

      <main className="flex-1 w-full pb-16 lg:pb-0">
        {/* ============================================================== */}
        {/* BAND 1: FULL-BLEED ARENA OBSIDIAN (#0B0C10) EDITORIAL MASTHEAD */}
        {/* ============================================================== */}
        <section className="w-full bg-[#0B0C10] text-[#F7F6F2] border-b border-white/12 pt-10 sm:pt-14 pb-10 sm:pb-12">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A] block">
              Dokumen Resmi Analitik Esport / ESBR V1
            </span>
            <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight leading-[0.95] text-[#F7F6F2] mt-2">
              KETENTUAN &amp; FORMULA{" "}
              <span className="text-[#D8A93A]">SISTEM RATING</span>
            </h1>
            <p className="text-sm sm:text-base text-[#A8ABB6] mt-4 leading-relaxed max-w-3xl">
              Sistem <strong className="text-[#F7F6F2]">ESPORT SUMBAR Rating (ESBR V1)</strong>{" "}
              dirancang dengan kaidah analitik kompetitif modern agar setiap angka{" "}
              <strong className="text-[#F7F6F2]">OVR (40-99)</strong> pada kartu Atlet, Tim,
              Pelatih, dan Event Organizer bersifat objektif, adil, saling terhubung, serta kebal
              terhadap manipulasi atau boosting.
            </p>
          </div>
        </section>

        {/* ============================================================== */}
        {/* BAND 2: WARM EDITORIAL STONE (#F3F0E8) HAIRLINE DOCUMENT       */}
        {/* ============================================================== */}
        <article className="w-full bg-[#F3F0E8] text-[#111216] py-12 sm:py-16 pb-24 lg:pb-20">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col">
            {/* SECTION 01: PLAYER RATING & 6 SUB-ATTRIBUTES */}
            <RevealBlock className="pb-12 border-b border-[#111216]/16 flex flex-col gap-6">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#B80D3B]">
                  01 / Rating Individu Atlet
                </span>
                <h2 className="font-heading text-3xl sm:text-4xl font-black uppercase tracking-tight text-[#111216] mt-1">
                  Formula Player Rating (Atlet OVR 40-99)
                </h2>
              </div>

              <p className="text-sm sm:text-base text-[#4E5260] leading-relaxed">
                Setiap atlet memulai dari titik awal{" "}
                <strong className="text-[#111216]">
                  1200 ESBR Points (OVR 58, status Provisional)
                </strong>
                . Setiap pertandingan resmi di turnamen ber-rating menghitung probabilitas menang
                berdasarkan selisih kekuatan lawan melalui kurva logistik Elo/Glicko-2:
              </p>

              {/* Clean Obsidian Monospace Formula Strip */}
              <div className="bg-[#0B0C10] text-[#D8A93A] px-5 py-4 rounded-lg border-l-[3px] border-[#D91147] font-mono text-xs sm:text-sm overflow-x-auto leading-relaxed">
                <div>E_expected = 1 / (1 + 10 ^ ((R_lawan - R_pemain) / 400))</div>
                <div>Delta_Match = K_tier * MOV_mult * (S_actual - E_expected) + IPI_bonus</div>
              </div>

              {/* Open 2-Column Editorial Breakdown (Zero Nested Boxes) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
                <div className="flex flex-col gap-1.5">
                  <h3 className="font-heading text-xl font-black uppercase text-[#111216]">
                    Skor Hibrida Realistis (Match + IPI)
                  </h3>
                  <p className="text-sm text-[#4E5260] leading-relaxed">
                    Jika EO hanya memasukkan hasil skor pertandingan (menang/kalah atau peringkat
                    lobby Battle Royale), rating tetap terhitung akurat dari kekuatan lawan dan
                    bobot tier. Jika EO mengisi statistik K/D/A, objektif, skor 1-10, atau MVP,
                    sistem menambahkan kalibrasi{" "}
                    <strong className="text-[#111216]">Individual Performance Index (IPI)</strong>{" "}
                    hingga +10 / -8 poin.
                  </p>
                </div>

                <div className="flex flex-col gap-1.5 md:border-l md:border-[#111216]/16 md:pl-8">
                  <h3 className="font-heading text-xl font-black uppercase text-[#111216]">
                    Bayesian Confidence Shrinkage (Anti-Smurf)
                  </h3>
                  <p className="text-sm text-[#4E5260] leading-relaxed">
                    Pemain baru tidak dapat melonjak ke OVR 90 hanya dari 1 kemenangan. Faktor
                    keyakinan sampel{" "}
                    <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#111216]/10 text-[#111216]">
                      1 - e^(-match/6)
                    </code>{" "}
                    membuat kenaikan OVR stabil dan menuntut konsistensi minimal 3 match untuk
                    melepas status Provisional serta 15 match untuk syarat Legend.
                  </p>
                </div>
              </div>

              {/* Open 6-Column Divided Metric Strip for 6 Sub-Attributes */}
              <div className="pt-2">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4E5260] block mb-3">
                  6 Atribut Statistik Kartu Marawa Monolith
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-y border-[#111216]/16 divide-y sm:divide-y-0 lg:divide-x divide-[#111216]/14">
                  {PLAYER_SUB_ATTRIBUTES.map((stat) => (
                    <div key={stat.code} className="py-4 px-3 first:lg:pl-0 last:lg:pr-0">
                      <span className="font-heading text-2xl font-black text-[#8A6208] block leading-none">
                        {stat.code}
                      </span>
                      <span className="text-xs font-extrabold text-[#111216] block mt-1.5">
                        {stat.name}
                      </span>
                      <span className="text-[11px] text-[#4E5260] block mt-0.5 leading-snug">
                        {stat.desc}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </RevealBlock>

            {/* SECTION 02: K-FACTOR TIER TABLE */}
            <RevealBlock className="py-12 border-b border-[#111216]/16 flex flex-col gap-6">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#8A6208]">
                  02 / Bobot Sirkuit Kompetisi
                </span>
                <h2 className="font-heading text-3xl sm:text-4xl font-black uppercase tracking-tight text-[#111216] mt-1">
                  Klasifikasi Bobot Tier Turnamen &amp; Gerbang EO
                </h2>
              </div>

              <div className="overflow-x-auto border-t-2 border-b border-[#111216]">
                <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[640px]">
                  <thead>
                    <tr className="border-b border-[#111216]/20 text-[11px] font-mono uppercase tracking-wider text-[#4E5260]">
                      <th className="py-3.5 pr-4">Kelas Turnamen</th>
                      <th className="py-3.5 px-3 text-center">K-Factor</th>
                      <th className="py-3.5 px-3 text-center">Bobot</th>
                      <th className="py-3.5 px-3 text-center">Bonus Juara 1</th>
                      <th className="py-3.5 pl-3">Syarat Pengesahan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#111216]/14">
                    {Object.values(TOURNAMENT_TIER_CONFIG).map((spec) => (
                      <tr key={spec.id} className="hover:bg-[#111216]/[0.025] transition-colors">
                        <td className="py-4 pr-4">
                          <strong className="text-[#111216] font-bold block">{spec.label}</strong>
                          <span className="text-xs text-[#4E5260]">{spec.description}</span>
                        </td>
                        <td className="py-4 px-3 text-center font-mono font-bold text-[#111216] tabular-nums">
                          {spec.kFactor}
                        </td>
                        <td className="py-4 px-3 text-center font-mono font-bold text-[#8A6208] tabular-nums">
                          {spec.tierWeight}x
                        </td>
                        <td className="py-4 px-3 text-center font-mono font-bold text-[#0E5E3B] tabular-nums">
                          +{spec.podiumBonus.first} pts
                        </td>
                        <td className="py-4 pl-3 text-xs text-[#4E5260] font-medium">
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
            </RevealBlock>

            {/* SECTION 03: CONNECTED TEAM & COACH RATING FORMULAS */}
            <RevealBlock className="py-12 border-b border-[#111216]/16 flex flex-col gap-6">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#B80D3B]">
                  03 / Ekosistem Terhubung
                </span>
                <h2 className="font-heading text-3xl sm:text-4xl font-black uppercase tracking-tight text-[#111216] mt-1">
                  Formula Rating Tim &amp; Rating Pelatih Terhubung
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-0 pt-2">
                {/* Connected Team Rating */}
                <div className="lg:pr-10 flex flex-col gap-4">
                  <h3 className="font-heading text-2xl font-black uppercase text-[#111216]">
                    Rating Tim (Terhubung ke Pemain)
                  </h3>
                  <p className="text-sm text-[#4E5260] leading-relaxed">
                    Rating Tim dihitung ulang otomatis setiap kali pemain bertanding atau komposisi
                    roster tim berubah:
                  </p>
                  <div className="bg-[#0B0C10] text-[#D8A93A] px-4 py-3.5 rounded-lg border-l-[3px] border-[#D91147] font-mono text-xs overflow-x-auto">
                    Team_OVR = 0.65 * POW_roster + 0.20 * WIN_record + 0.15 * (SYN + COA)
                  </div>
                  <ul className="divide-y divide-[#111216]/14 border-y border-[#111216]/16 text-sm text-[#4E5260]">
                    <li className="py-3.5">
                      <strong className="text-[#8A6208] font-mono text-xs uppercase block mb-0.5">
                        65% Roster Core Power (POW)
                      </strong>
                      Rata-rata berbobot Top-5 Player OVR roster aktif dengan penalti kelengkapan
                      jika kurang dari 3 pemain agar tim solo tidak memanipulasi klasemen.
                    </li>
                    <li className="py-3.5">
                      <strong className="text-[#8A6208] font-mono text-xs uppercase block mb-0.5">
                        20% Rekor Kompetitif (WIN)
                      </strong>
                      Akumulasi ESBR poin pertandingan tim dan catatan podium turnamen resmi.
                    </li>
                    <li className="py-3.5">
                      <strong className="text-[#8A6208] font-mono text-xs uppercase block mb-0.5">
                        15% Sinergi &amp; Pelatih (SYN + COA)
                      </strong>
                      Jumlah pertandingan bersama roster aktif ditambah kontribusi OVR Pelatih
                      aktif tim.
                    </li>
                  </ul>
                </div>

                {/* Connected Coach Rating */}
                <div className="lg:pl-10 lg:border-l lg:border-[#111216]/16 flex flex-col gap-4">
                  <h3 className="font-heading text-2xl font-black uppercase text-[#111216]">
                    Rating Pelatih (Terhubung ke Tim &amp; Delta OVR)
                  </h3>
                  <p className="text-sm text-[#4E5260] leading-relaxed">
                    Rating Pelatih mencerminkan dampak nyata kepemimpinan taktis terhadap tim dan
                    pertumbuhan atlet yang diasuhnya:
                  </p>
                  <div className="bg-[#0B0C10] text-[#D8A93A] px-4 py-3.5 rounded-lg border-l-[3px] border-[#D8A93A] font-mono text-xs overflow-x-auto">
                    Coach_OVR = 0.40 * WIN_TAC + 0.35 * DEV_deltaOVR + 0.25 * LDR_EXP
                  </div>
                  <ul className="divide-y divide-[#111216]/14 border-y border-[#111216]/16 text-sm text-[#4E5260]">
                    <li className="py-3.5">
                      <strong className="text-[#8A6208] font-mono text-xs uppercase block mb-0.5">
                        40% Performa Tim Asuhan (WIN/TAC)
                      </strong>
                      Rasio kemenangan dan level OVR tim selama masa kepelatihan aktif.
                    </li>
                    <li className="py-3.5">
                      <strong className="text-[#8A6208] font-mono text-xs uppercase block mb-0.5">
                        35% Pengembangan Pemain (DEV)
                      </strong>
                      Rata-rata kenaikan Delta OVR pemain pada roster tim yang dilatih.
                    </li>
                    <li className="py-3.5">
                      <strong className="text-[#8A6208] font-mono text-xs uppercase block mb-0.5">
                        25% Podium &amp; Jam Terbang (LDR/EXP)
                      </strong>
                      Jumlah podium kejuaraan yang dipimpin, sertifikasi, dan total match resmi.
                    </li>
                  </ul>
                </div>
              </div>
            </RevealBlock>

            {/* SECTION 04: ANTI-SMURF, TIER GATE, DECAY & GOVERNANCE */}
            <RevealBlock className="pt-12 flex flex-col gap-8">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#0E5E3B]">
                  04 / Integritas &amp; Tata Kelola
                </span>
                <h2 className="font-heading text-3xl sm:text-4xl font-black uppercase tracking-tight text-[#111216] mt-1">
                  Kenaikan Tier Kartu, Decay &amp; Integritas Anti-Boosting
                </h2>
              </div>

              {/* Open 4-Column Divided Card Tier Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-[#111216]/16 divide-y sm:divide-y-0 lg:divide-x divide-[#111216]/14">
                {CARD_TIER_GATES.map((item) => (
                  <div key={item.tier} className="py-5 lg:px-5 first:lg:pl-0 last:lg:pr-0">
                    <span
                      className={`font-heading text-2xl font-black block leading-tight ${item.accentClass}`}
                    >
                      {item.tier}
                    </span>
                    <span className="font-mono text-[11px] font-bold uppercase text-[#111216] block mt-1">
                      {item.material}
                    </span>
                    <p className="text-xs text-[#4E5260] mt-2 leading-relaxed">{item.rule}</p>
                  </div>
                ))}
              </div>

              {/* 2-Column Open Governance Clauses */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pb-8 border-b border-[#111216]/16">
                <div className="flex items-start gap-3.5">
                  <Clock className="w-5 h-5 text-[#8A6208] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h3 className="font-heading text-xl font-black uppercase text-[#111216]">
                      Aturan Inactivity Decay (90 Hari)
                    </h3>
                    <p className="text-sm text-[#4E5260] mt-1.5 leading-relaxed">
                      Pemain yang tidak mengikuti pertandingan resmi selama lebih dari 90 hari akan
                      mengalami penyesuaian bertahap -15 ESBR poin per 30 hari hingga batas lantai
                      1050 poin agar papan peringkat selalu mencerminkan kompetitor aktif.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 md:border-l md:border-[#111216]/16 md:pl-8">
                  <AlertTriangle
                    className="w-5 h-5 text-[#B80D3B] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="font-heading text-xl font-black uppercase text-[#111216]">
                      Sanksi Manipulasi &amp; Match-Fixing
                    </h3>
                    <p className="text-sm text-[#4E5260] mt-1.5 leading-relaxed">
                      Seluruh perubahan rating tercatat permanen di audit ledger. Turnamen fiktif,
                      joki akun, atau pengaturan skor oleh EO maupun peserta berakibat pencabutan
                      status verifikasi, pembatalan poin, dan penangguhan akun.
                    </p>
                  </div>
                </div>
              </div>

              {/* Closing Architectural Action Row */}
              <div className="flex flex-wrap items-center gap-4">
                <Link href="/leaderboard" className="btn-v5-primary text-xs sm:text-sm">
                  <span>Lihat Papan Peringkat Live</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link href="/tournaments" className="btn-v5-outline-light text-xs sm:text-sm">
                  <span>Jelajahi Turnamen Aktif</span>
                </Link>
              </div>
            </RevealBlock>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
