import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, AlertTriangle } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { RevealBlock } from "@/components/motion/EditorialMotion";
import { EditorialBackdrop } from "@/components/ui/EditorialBackdrop";
import { TOURNAMENT_TIER_CONFIG } from "@esport-sumbar/domain";

export const metadata: Metadata = {
  title: "Ketentuan & Formula Sistem Rating ESBR V2",
  description:
    "Panduan resmi dan rumus matematis 4 pilar perhitungan Player Rating (Mechanic 40%, Performance 30%, Macro 20%, Mentality 10%), Team Rating, dan Coach Rating ESPORT SUMBAR.",
  alternates: {
    canonical: "/rating-rules",
  },
};

const PLAYER_SUB_ATTRIBUTES = [
  {
    code: "MEC",
    weight: "Bobot 40%",
    name: "Mechanic",
    desc: "Eksekusi mekanik individu, KDA, akurasi duel, dan efektivitas tempur di pertandingan.",
  },
  {
    code: "PRF",
    weight: "Bobot 30%",
    name: "Performance",
    desc: "Performa keseluruhan event, kontribusi kemenangan/peringkat lobby, skor 1-10, dan gelar MVP.",
  },
  {
    code: "MAC",
    weight: "Bobot 20%",
    name: "Macro",
    desc: "Kontrol objektif, rotasi peta, kontribusi assist, dan penguasaan tempo permainan tim.",
  },
  {
    code: "MNT",
    weight: "Bobot 10%",
    name: "Mentality",
    desc: "Ketenangan dalam turnamen, konsistensi lintas pertandingan, daya juang, dan pengalaman event.",
  },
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
        <section className="relative overflow-hidden w-full bg-[#0B0C10] text-[#F7F6F2] border-b border-white/12 pt-10 sm:pt-14 pb-10 sm:pb-12">
          <EditorialBackdrop variant="arena" opacityClass="opacity-[0.15]" />
          <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#D8A93A] block drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              Dokumen Resmi Analitik Esport / ESBR V2 (4 Pilar Seimbang)
            </span>
            <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight leading-[0.95] text-[#F7F6F2] mt-2 drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
              KETENTUAN &amp; FORMULA{" "}
              <span className="text-[#D8A93A]">SISTEM RATING</span>
            </h1>
            <p className="text-sm sm:text-base text-[#C4C8D4] mt-4 leading-relaxed max-w-3xl drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              Sistem <strong className="text-[#F7F6F2]">ESPORT SUMBAR Rating (ESBR V2)</strong>{" "}
              menggunakan rumus 4 pilar seimbang agar setiap angka{" "}
              <strong className="text-[#F7F6F2]">OVR (40-99)</strong> pada kartu Atlet, Tim,
              Pelatih, dan Event Organizer bersifat objektif, adil, menyesuaikan performa event,
              tidak turun karena 1 pertandingan atau selisih rating lawan, serta bebas lonjakan
              ekstrem.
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
                  OVR 58 (1200 ESBR Points, status Provisional)
                </strong>
                . Nilai OVR dihitung langsung dari 4 pilar terukur sesuai performa aktual di
                turnamen ber-rating:
              </p>

              {/* Clean Obsidian Monospace Formula Strip */}
              <div className="bg-[#0B0C10] text-[#D8A93A] px-5 py-4 rounded-lg border-l-[3px] border-[#D91147] font-mono text-xs sm:text-sm overflow-x-auto leading-relaxed">
                <div>
                  OVR = (Mechanic x 0,4) + (Performance x 0,3) + (Macro x 0,2) + (Mentality x 0,1)
                </div>
                <div className="text-[#A8ABB6] text-xs mt-1">
                  Bobot: Mechanic 40% | Performance 30% | Macro 20% | Mentality 10% (Skala 40-99)
                </div>
              </div>

              {/* Open 2-Column Editorial Breakdown (Zero Nested Boxes) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
                <div className="flex flex-col gap-1.5">
                  <h3 className="font-heading text-xl font-black uppercase text-[#111216]">
                    Anti-Drop 1 Game &amp; Bebas Penalti Rating Lawan
                  </h3>
                  <p className="text-sm text-[#4E5260] leading-relaxed">
                    Rating atlet <strong className="text-[#111216]">tidak akan turun</strong> hanya
                    karena bermain 1 pertandingan, mengalami kekalahan tunggal, atau bertemu lawan
                    dengan rating lebih rendah. Perubahan atribut menyesuaikan performa nyata atlet
                    pada event tersebut.
                  </p>
                </div>

                <div className="flex flex-col gap-1.5 md:border-l md:border-[#111216]/16 md:pl-8">
                  <h3 className="font-heading text-xl font-black uppercase text-[#111216]">
                    Progres Kemenangan Seimbang (Anti-Spike)
                  </h3>
                  <p className="text-sm text-[#4E5260] leading-relaxed">
                    Pemain yang menang tetap naik secara proporsional tanpa lonjakan ekstrem
                    (dibatasi maksimal <strong className="text-[#111216]">+1 hingga +3 OVR</strong>{" "}
                    per pertandingan sesuai plafon Tier turnamen). Konsistensi lintas event menjadi
                    kunci menuju Elite (77-87) dan Legend (88-99).
                  </p>
                </div>
              </div>

              {/* Open 4-Column Divided Metric Strip for 4 Weighted Pillars */}
              <div className="pt-2">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4E5260] block mb-3">
                  4 Pilar Atribut Resmi Kartu Marawa Monolith
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-[#111216]/16 divide-y sm:divide-y-0 lg:divide-x divide-[#111216]/14">
                  {PLAYER_SUB_ATTRIBUTES.map((stat) => (
                    <div key={stat.code} className="py-4 px-3 first:lg:pl-0 last:lg:pr-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-heading text-2xl font-black text-[#8A6208] leading-none">
                          {stat.code}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-[#B80D3B] uppercase">
                          {stat.weight}
                        </span>
                      </div>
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
