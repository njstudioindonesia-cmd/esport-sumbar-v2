"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, Lock, Mail, AlertTriangle, Loader2, ArrowRight, CheckCircle2 } from "lucide-react";
import { adminSignInAction } from "@/app/actions/auth";
import { sanitizeInternalPath } from "@/lib/security/hardening";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialError =
    searchParams.get("error") === "forbidden"
      ? "Akses ditolak. Hanya akun Administrator Platform aktif yang dapat membuka portal ini."
      : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(initialError);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const res = await adminSignInAction(email, password);
      if (!res.success) {
        setError(res.error || "Gagal masuk ke portal pengurus.");
        setIsSubmitting(false);
        return;
      }

      const safeNext = sanitizeInternalPath(searchParams.get("redirectTo"), "/");
      router.replace(safeNext);
      router.refresh();
    } catch {
      setError("Terjadi gangguan jaringan saat menghubungi server autentikasi.");
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col">
      <div className="h-[3px] w-full marawa-top-stripe shrink-0" />

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Editorial Brand Column */}
        <section className="hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between p-12 xl:p-16 border-r border-white/[0.08] bg-[#0F1117]">
          <div className="flex items-center gap-3.5">
            <div className="relative w-10 h-10 rounded-lg bg-[#181B24] border border-white/[0.12] flex items-center justify-center overflow-hidden shrink-0">
              <span aria-hidden="true" className="absolute left-0 top-0 bottom-0 w-[3px] flex flex-col">
                <span className="flex-1 bg-[#252936]" />
                <span className="flex-1 bg-[#D91147]" />
                <span className="flex-1 bg-[#D8A93A]" />
              </span>
              <span className="font-display font-extrabold text-lg tracking-wider text-[#F7F6F2] pl-0.5">
                ES
              </span>
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-display font-extrabold text-2xl tracking-wide uppercase text-[#F7F6F2]">
                ESPORT SUMBAR
              </span>
              <span className="text-[11px] font-mono font-bold tracking-[0.18em] text-[#D8A93A] mt-1">
                MARAWA COMMAND CENTER
              </span>
            </div>
          </div>

          <div className="max-w-lg flex flex-col gap-6">
            <span className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-[#D8A93A]">
              PENGELOLAAN EKOSISTEM 8 ENTITAS
            </span>
            <h1 className="font-display text-5xl xl:text-6xl font-extrabold uppercase leading-[0.98] tracking-tight text-[#F7F6F2]">
              GERBANG PENGURUS RESMI SUMATERA BARAT
            </h1>
            <p className="text-sm text-[#A8ABB6] leading-relaxed">
              Kendali terpusat untuk kurasi verifikasi atlet &amp; organisasi, pengesahan rating ESBR,
              redaksi warta, serta manajemen iklan 3 tier dan logo sponsor resmi.
            </p>

            <div className="pt-4 border-t border-white/[0.09] flex flex-col gap-3">
              {[
                "Otorisasi ketat peran platform_admin dengan sesi cookie HttpOnly terenkripsi",
                "Seluruh tindakan administratif tercatat permanen di Audit Log (append-only)",
                "Sinkronisasi instan ke direktori publik dan kartu identitas Marawa Monolith",
              ].map((line) => (
                <div key={line} className="flex items-start gap-2.5 text-xs text-[#A8ABB6]">
                  <CheckCircle2 className="w-4 h-4 text-[#2BB673] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{line}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs font-mono text-[#6E7385]">
            HOST-ONLY ADMIN GATE · NOINDEX PROTECTED · REGION SIN1
          </p>
        </section>

        {/* Right Authentication Form Column */}
        <section className="lg:col-span-6 xl:col-span-5 flex items-center justify-center p-6 sm:p-10 lg:p-14">
          <div className="w-full max-w-md flex flex-col gap-7">
            <div className="flex lg:hidden items-center gap-3 pb-5 border-b border-white/[0.09]">
              <div className="relative w-9 h-9 rounded-lg bg-[#181B24] border border-white/[0.12] flex items-center justify-center overflow-hidden shrink-0">
                <span aria-hidden="true" className="absolute left-0 top-0 bottom-0 w-[3px] flex flex-col">
                  <span className="flex-1 bg-[#252936]" />
                  <span className="flex-1 bg-[#D91147]" />
                  <span className="flex-1 bg-[#D8A93A]" />
                </span>
                <span className="font-display font-extrabold text-base text-[#F7F6F2] pl-0.5">
                  ES
                </span>
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-display font-extrabold text-xl tracking-wide uppercase text-[#F7F6F2]">
                  ESPORT SUMBAR
                </span>
                <span className="text-[10px] font-mono tracking-[0.16em] text-[#D8A93A] mt-1">
                  PORTAL ADMINISTRATOR PLATFORM
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-[#D91147]">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>AUTENTIKASI PENGURUS</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#F7F6F2]">
                Masuk ke Panel Pengurus
              </h2>
              <p className="text-sm text-[#A8ABB6]">
                Akses terbatas untuk verifikasi identitas, moderasi ekosistem, dan manajemen konten resmi.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-[#D92D20]/15 border border-[#D92D20]/35 text-[#FF6B63] text-xs flex items-start gap-2.5 leading-relaxed"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="admin-email" className="text-xs font-semibold text-[#C9CCD6]">
                  Email Administrator
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-[#7A7F91] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@esportsumbar.id"
                    className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-[#14161D] border border-white/[0.12] hover:border-white/25 focus:border-[#D91147] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D91147]/40 text-sm text-[#F7F6F2] placeholder:text-[#6E7385] transition-colors"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="admin-password" className="text-xs font-semibold text-[#C9CCD6]">
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-[#7A7F91] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="admin-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-[#14161D] border border-white/[0.12] hover:border-white/25 focus:border-[#D91147] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D91147]/40 text-sm text-[#F7F6F2] placeholder:text-[#6E7385] transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-2 h-11 w-full rounded-lg bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed active:scale-[0.99]"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Memverifikasi Sesi...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk Portal Admin</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            <p className="text-xs text-[#7A7F91] pt-4 border-t border-white/[0.08]">
              Seluruh aktivitas pada portal ini tercatat secara permanen dalam audit log sistem.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex items-center justify-center text-sm text-[#8B8F9C]">
          Memuat gerbang autentikasi...
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
