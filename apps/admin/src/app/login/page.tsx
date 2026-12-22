"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, Lock, Mail, AlertTriangle, Loader2 } from "lucide-react";
import { adminSignInAction } from "@/app/actions/auth";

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

      const nextPath = searchParams.get("redirectTo");
      const safeNext = nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";
      router.replace(safeNext);
      router.refresh();
    } catch {
      setError("Terjadi gangguan jaringan saat menghubungi server autentikasi.");
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#05051A] text-white flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-[#0C0C26] border border-white/[0.08] rounded-2xl p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex items-center gap-3 pb-5 border-b border-white/[0.08]">
          <div className="w-10 h-10 rounded-lg bg-[#D60F44] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col">
            <span className="font-heading font-extrabold text-xl tracking-wide uppercase leading-none text-white">
              ESPORT SUMBAR
            </span>
            <span className="text-xs font-mono text-[#D4AF37] mt-1">
              PORTAL ADMINISTRATOR PLATFORM
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <h1 className="text-xl font-bold text-white tracking-tight">
            Masuk ke Panel Pengurus
          </h1>
          <p className="text-sm text-[#B8B9C7]">
            Akses terbatas untuk verifikasi identitas, moderasi ekosistem, dan manajemen konten resmi.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-[#F87171]/10 border border-[#F87171]/30 text-[#F87171] text-xs flex items-start gap-2.5 leading-relaxed"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-email" className="text-xs font-semibold text-[#B8B9C7]">
              Email Administrator
            </label>
            <div className="relative">
              <Mail
                className="w-4 h-4 text-[#8E92AD] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-[#14143A] border border-white/[0.12] focus:border-white/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D7D] text-sm text-white placeholder:text-[#8E92AD]"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-password" className="text-xs font-semibold text-[#B8B9C7]">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock
                className="w-4 h-4 text-[#8E92AD] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-[#14143A] border border-white/[0.12] focus:border-white/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D7D] text-sm text-white placeholder:text-[#8E92AD]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 h-11 w-full rounded-lg bg-[#D60F44] hover:bg-[#BF0D3D] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Memverifikasi Sesi...</span>
              </>
            ) : (
              <span>Masuk Portal Admin</span>
            )}
          </button>
        </form>

        <p className="text-xs text-[#8E92AD] text-center pt-4 border-t border-white/[0.08]">
          Seluruh aktivitas pada portal ini tercatat secara permanen dalam audit log sistem.
        </p>
      </div>
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#05051A] text-white flex items-center justify-center text-sm text-[#8E92AD]">
          Memuat gerbang autentikasi...
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
