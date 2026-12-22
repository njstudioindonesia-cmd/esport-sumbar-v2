"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
  ShieldCheck,
  Loader2,
  X,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { signInAction, signUpAction, resetPasswordAction } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/client";
import { EsportCard } from "@/components/card/EsportCard";
import { BrandLogo } from "@/components/brand";
import { MarawaTopRule } from "@/components/motion/EditorialMotion";
import { sanitizeInternalPath } from "@/lib/security/hardening";

interface UnifiedAuthViewProps {
  initialMode?: "login" | "register";
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const JOURNEY_OVERVIEW = [
  {
    step: "01",
    title: "Daftar & Pilih Peran",
    detail: "1 Akun Fleksibel untuk profil pribadi Atlet/Pelatih sekaligus Co-Manager organisasi.",
  },
  {
    step: "02",
    title: "Kartu & Verifikasi",
    detail: "Terbitkan ESPORT ID 5:7 Marawa Monolith lalu buka Segel Emas lewat Verifikasi 1 Pintu.",
  },
  {
    step: "03",
    title: "Ekosistem 8 Entitas",
    detail: "Bangun roster Tim, koneksi Pelatih, Komunitas, Venue, Kampus, dan Sekolah secara dua arah.",
  },
  {
    step: "04",
    title: "Turnamen & Rating OVR",
    detail: "Bertanding di turnamen Event Organizer resmi untuk menaikkan ESBR Points dan peringkat Sumbar.",
  },
];

function getSafeRedirectPath(fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("redirectTo") || params.get("redirect") || params.get("next") || "";
  if (!raw) return fallback;
  return sanitizeInternalPath(raw, fallback);
}

export function UnifiedAuthView({ initialMode = "login" }: UnifiedAuthViewProps) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  // UU PDP Compliance: Consent checkbox MUST be unchecked by default!
  const [agreeTerms, setAgreeTerms] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [needsEmailConfirmation, setNeedsEmailConfirmation] = useState(false);
  const [isResetPasswordOpen, setIsResetPasswordOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSuccessMessage, setResetSuccessMessage] = useState<string | null>(null);
  const isHandlingAuthRef = useRef(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash.startsWith("#") ? window.location.hash.substring(1) : "";
      const hashParams = new URLSearchParams(hash);
      const errorDesc = hashParams.get("error_description");
      const searchParams = new URLSearchParams(window.location.search);
      const queryError = searchParams.get("error");

      if (errorDesc) {
        setAuthError(decodeURIComponent(errorDesc.replace(/\+/g, " ")));
      } else if (queryError === "auth_callback_failed") {
        setAuthError("Gagal menyelesaikan otentikasi. Silakan periksa kredensial atau coba lagi.");
      }
    }

    const supabase = createClient();
    const redirectTarget = getSafeRedirectPath("/me/card");

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (isHandlingAuthRef.current) return;
      if (session?.user) {
        window.location.href = redirectTarget;
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (isHandlingAuthRef.current) return;
      if (session?.user && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) {
        window.location.href = redirectTarget;
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const isEmailValid = EMAIL_REGEX.test(email.trim());
  const hasUpperCase = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasMinLength = password.length >= 8;
  const isPasswordValid = hasMinLength && (mode === "login" || (hasUpperCase && hasNumber));
  const isEmailTouched = email.length > 0;
  const isPasswordTouched = password.length > 0;

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!EMAIL_REGEX.test(resetEmail.trim())) {
      setAuthError("Masukkan alamat email yang valid.");
      return;
    }
    setIsLoading(true);
    setAuthError(null);
    const formData = new FormData();
    formData.append("email", resetEmail.trim());
    const res = await resetPasswordAction(formData);
    setIsLoading(false);
    if (res.success) {
      setResetSuccessMessage(
        res.message || "Jika email terdaftar, tautan pemulihan kata sandi telah dikirim."
      );
    } else {
      setAuthError(res.error || "Gagal memproses permintaan reset kata sandi.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isEmailValid) {
      setAuthError("Format alamat email tidak valid.");
      return;
    }

    if (!isPasswordValid) {
      setAuthError(
        mode === "register"
          ? "Kata sandi minimal 8 karakter, mengandung huruf kapital dan angka."
          : "Kata sandi wajib diisi minimal 8 karakter."
      );
      return;
    }

    if (mode === "register" && !agreeTerms) {
      setAuthError("Anda wajib mencentang persetujuan Ketentuan Layanan dan Kebijakan Privasi UU PDP.");
      return;
    }

    setIsLoading(true);
    setAuthError(null);
    isHandlingAuthRef.current = true;

    const formData = new FormData();
    formData.append("email", email.trim());
    formData.append("password", password);

    let navigating = false;

    try {
      if (mode === "register") {
        const res = await signUpAction(formData);
        if (res.success) {
          if (res.needsConfirmation) {
            setNeedsEmailConfirmation(true);
            setAuthSuccess(res.message || "Tautan aktivasi telah dikirim ke email Anda.");
          } else {
            navigating = true;
            setAuthSuccess("Pendaftaran berhasil! Mengalihkan ke pembuatan kartu...");
            window.location.href = "/onboarding";
          }
        } else {
          setAuthError(res.error || "Pendaftaran gagal. Silakan coba kembali.");
        }
      } else {
        const res = await signInAction(formData);
        if (res.success) {
          navigating = true;
          setAuthSuccess("Berhasil masuk! Mengalihkan...");
          window.location.href = getSafeRedirectPath("/me/card");
        } else {
          setAuthError(res.error || "Email atau kata sandi tidak cocok.");
        }
      }
    } catch {
      setAuthError("Terjadi kesalahan jaringan. Periksa koneksi internet Anda.");
    } finally {
      if (!navigating) {
        isHandlingAuthRef.current = false;
      }
      setIsLoading(false);
    }
  };

  const showcaseCard = {
    type: "player" as const,
    rarity: "elite" as const,
    verification: "verified" as const,
    data: {
      slug: "contoh-kartu",
      displayName: "Format Resmi ESPORT ID",
      ign: "CONTOH KARTU",
      role: "Atlet Terdaftar",
      game: "Mobile Legends: Bang Bang",
      region: { name: "Sumatera Barat", code: "SB" },
      esportId: "ESB-SB-PL-000001",
      badgeNumber: "ESP-SB-VER-2026-0001",
      avatarUrl: undefined,
    },
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#0B0C10]">
      {/* ================================================================= */}
      {/* LEFT COLUMN: WARM EDITORIAL STONE FORM SURFACE (#F3F0E8)          */}
      {/* ================================================================= */}
      <section className="lg:col-span-6 bg-[#F3F0E8] text-[#111216] flex flex-col justify-between min-h-screen">
        <div className="lg:hidden">
          <MarawaTopRule />
        </div>

        {/* Top Editorial Masthead Bar */}
        <div className="px-6 sm:px-10 lg:px-14 pt-6 pb-4 border-b border-[#111216]/14 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 group focus-visible:outline-none"
          >
            <BrandLogo variant="mark" size="sm" withLink={false} />
            <div className="flex flex-col leading-none">
              <span className="font-heading text-base font-black uppercase tracking-wider text-[#111216]">
                ESPORT <span className="text-[#B80D3B]">SUMBAR</span>
              </span>
              <span className="font-mono text-[10px] uppercase tracking-widest text-[#4E5260]">
                Ranah Minang Registry
              </span>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4E5260] hover:text-[#111216] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Beranda</span>
          </Link>
        </div>

        {/* Center Auth Form */}
        <div className="flex-1 flex flex-col justify-center px-6 sm:px-10 lg:px-14 py-10 max-w-xl w-full mx-auto">
          {/* Architectural Mode Switcher Tabs (Zero Box-in-Box) */}
          <div
            role="tablist"
            aria-label="Pilih mode autentikasi"
            className="flex items-center gap-6 border-b border-[#111216]/16 mb-8"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              onClick={() => {
                setMode("login");
                setAuthError(null);
                setAuthSuccess(null);
              }}
              className={`min-h-[44px] pb-3 text-sm font-bold tracking-wide transition-colors border-b-2 -mb-[1px] cursor-pointer ${
                mode === "login"
                  ? "border-[#D91147] text-[#111216]"
                  : "border-transparent text-[#4E5260] hover:text-[#111216]"
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              onClick={() => {
                setMode("register");
                setAuthError(null);
                setAuthSuccess(null);
              }}
              className={`min-h-[44px] pb-3 text-sm font-bold tracking-wide transition-colors border-b-2 -mb-[1px] cursor-pointer ${
                mode === "register"
                  ? "border-[#D91147] text-[#111216]"
                  : "border-transparent text-[#4E5260] hover:text-[#111216]"
              }`}
            >
              Daftar Akun
            </button>
          </div>

          <div className="mb-7">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#B80D3B]">
              {mode === "login" ? "Akses Akun Terdaftar" : "Tahap 01 / Registrasi Akun"}
            </span>
            <h1 className="font-heading text-3xl sm:text-4xl font-black text-[#111216] uppercase tracking-tight mt-1">
              {mode === "login" ? "Masuk ke Akun Anda" : "Daftar Akun ESPORT ID"}
            </h1>
            <p className="text-sm text-[#4E5260] mt-2 leading-relaxed">
              {mode === "login"
                ? "Kelola kartu identitas digital, verifikasi 1 pintu, dan koneksi 8 entitas Anda."
                : "Satu akun untuk kartu pribadi (Atlet/Pelatih) sekaligus pengelolaan profil organisasi."}
            </p>
          </div>

          {needsEmailConfirmation && (
            <div className="mb-5 p-4 border-l-4 border-[#8A6208] bg-[#FAF9F5] text-xs flex flex-col gap-1.5">
              <div className="flex items-center gap-2 font-bold text-[#8A6208]">
                <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Periksa Kotak Masuk Email Anda</span>
              </div>
              <p className="text-[#4E5260] leading-relaxed">
                Tautan aktivasi telah dikirim ke <strong className="text-[#111216]">{email}</strong>.
                Klik tautan tersebut untuk melanjutkan pembuatan profil.
              </p>
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="mb-5 p-3.5 border-l-4 border-[#D92D20] bg-[#FAF9F5] text-[#B42318] text-xs flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="font-medium">{authError}</span>
            </div>
          )}

          {authSuccess && !needsEmailConfirmation && (
            <div
              role="status"
              className="mb-5 p-3.5 border-l-4 border-[#116B42] bg-[#FAF9F5] text-[#116B42] text-xs flex items-start gap-2.5"
            >
              <Check className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="font-medium">{authSuccess}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div>
              <label
                htmlFor="auth-email"
                className="text-xs font-bold uppercase tracking-wider text-[#111216] block mb-2"
              >
                Alamat Email
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-[#4E5260] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  required
                  className={`w-full min-h-[46px] pl-10 pr-4 rounded-lg bg-[#FAF9F5] border text-sm text-[#111216] placeholder:text-[#666A78] focus:outline-none transition-colors ${
                    isEmailTouched && !isEmailValid
                      ? "border-[#D92D20]"
                      : "border-[#111216]/20 focus:border-[#D91147]"
                  }`}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="auth-password"
                  className="text-xs font-bold uppercase tracking-wider text-[#111216]"
                >
                  Kata Sandi
                </label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsResetPasswordOpen(true);
                      setResetSuccessMessage(null);
                      setAuthError(null);
                    }}
                    className="text-xs font-bold text-[#B80D3B] hover:text-[#111216] transition-colors cursor-pointer"
                  >
                    Lupa Sandi?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-[#4E5260] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  required
                  className={`w-full min-h-[46px] pl-10 pr-12 rounded-lg bg-[#FAF9F5] border text-sm text-[#111216] placeholder:text-[#666A78] focus:outline-none transition-colors ${
                    isPasswordTouched && !isPasswordValid && mode === "register"
                      ? "border-[#D92D20]"
                      : "border-[#111216]/20 focus:border-[#D91147]"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-[#4E5260] hover:text-[#111216] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {mode === "register" && (
                <div className="flex flex-wrap gap-4 pt-2.5 text-xs font-mono text-[#4E5260]">
                  <span className={hasMinLength ? "text-[#116B42] font-bold" : ""}>
                    {hasMinLength ? "[OK]" : "[ ]"} Min. 8 karakter
                  </span>
                  <span className={hasUpperCase ? "text-[#116B42] font-bold" : ""}>
                    {hasUpperCase ? "[OK]" : "[ ]"} Huruf kapital
                  </span>
                  <span className={hasNumber ? "text-[#116B42] font-bold" : ""}>
                    {hasNumber ? "[OK]" : "[ ]"} Angka
                  </span>
                </div>
              )}
            </div>

            {mode === "register" && (
              <label className="flex items-start gap-3 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded accent-[#D91147] cursor-pointer shrink-0"
                />
                <span className="text-xs text-[#4E5260] leading-relaxed">
                  Saya menyetujui{" "}
                  <Link href="/terms" className="text-[#B80D3B] font-semibold underline" target="_blank">
                    Syarat &amp; Ketentuan
                  </Link>{" "}
                  serta{" "}
                  <Link href="/privacy" className="text-[#B80D3B] font-semibold underline" target="_blank">
                    Kebijakan Privasi (UU PDP No. 27/2022)
                  </Link>{" "}
                  ESPORT SUMBAR.
                </span>
              </label>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full min-h-[46px] mt-1 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] active:scale-[0.985] disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Memproses...</span>
                </>
              ) : (
                <>
                  <span>{mode === "login" ? "Masuk" : "Daftar Akun Sekarang"}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <div className="mt-7 pt-5 border-t border-[#111216]/14 text-xs text-[#4E5260] flex items-center justify-between gap-2">
            {mode === "login" ? (
              <>
                <span>Belum punya akun ESPORT SUMBAR?</span>
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setAuthError(null);
                  }}
                  className="text-[#B80D3B] font-bold hover:underline cursor-pointer"
                >
                  Daftar Sekarang
                </button>
              </>
            ) : (
              <>
                <span>Sudah memiliki akun terdaftar?</span>
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setAuthError(null);
                  }}
                  className="text-[#B80D3B] font-bold hover:underline cursor-pointer"
                >
                  Masuk ke Akun
                </button>
              </>
            )}
          </div>
        </div>

        {/* Footer Legal Strip on Stone */}
        <div className="px-6 sm:px-10 lg:px-14 py-4 border-t border-[#111216]/14 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#4E5260]">
          <span>Perlindungan Data UU PDP No. 27/2022</span>
          <span>Tanpa KTP / NIK di Publik</span>
        </div>
      </section>

      {/* ================================================================= */}
      {/* RIGHT COLUMN (DESKTOP): ARENA OBSIDIAN SHOWCASE (#0B0C10)         */}
      {/* ================================================================= */}
      <aside className="hidden lg:flex lg:col-span-6 bg-[#0B0C10] text-[#F7F6F2] flex-col justify-between min-h-screen border-l border-white/10">
        <MarawaTopRule />

        <div className="px-10 xl:px-14 pt-6 pb-4 border-b border-white/10 flex items-center justify-between">
          <BrandLogo variant="lockup" size="md" withLink={true} />
          <div className="flex items-center gap-2 text-xs font-mono text-[#D8A93A]">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>EDISI RESMI 2026</span>
          </div>
        </div>

        {/* Center Live Collector Card Stage */}
        <div className="px-10 xl:px-14 py-8 flex flex-col items-center justify-center">
          <EsportCard
            type={showcaseCard.type}
            rarity={showcaseCard.rarity}
            verification={showcaseCard.verification}
            data={showcaseCard.data}
            size="md"
            interactive={true}
          />
          <p className="text-[11px] font-mono text-[#A8ABB6] mt-4 uppercase tracking-widest">
            Format Resmi Kartu Kolektor 5:7 Marawa Monolith
          </p>
        </div>

        {/* 4-Stage Structured Journey Rail (Hairline Rules, Zero Boxes) */}
        <div className="px-10 xl:px-14 pb-8 pt-6 border-t border-white/12 bg-[#13151C]/60">
          <div className="flex items-center justify-between mb-4">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#D8A93A]">
              Alur 4 Tahap Ekosistem
            </span>
            <span className="font-mono text-[11px] text-[#A8ABB6]">
              01 Daftar -&gt; 04 Turnamen &amp; OVR
            </span>
          </div>

          <ol className="divide-y divide-white/10 border-t border-white/10">
            {JOURNEY_OVERVIEW.map((item) => (
              <li key={item.step} className="py-3 flex items-start gap-3.5">
                <span className="font-mono text-xs font-bold text-[#D91147] pt-0.5 shrink-0">
                  {item.step}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#F7F6F2] uppercase tracking-wide">
                    {item.title}
                  </div>
                  <p className="text-xs text-[#A8ABB6] mt-0.5 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </aside>

      {/* Reset Password Modal */}
      {isResetPasswordOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0C10]/85 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-password-title"
        >
          <div className="w-full max-w-md rounded-xl bg-[#FAF9F5] border border-[#111216]/16 text-[#111216] p-6 sm:p-7 flex flex-col gap-4 shadow-panel">
            <div className="flex items-center justify-between pb-3 border-b border-[#111216]/12">
              <h3
                id="reset-password-title"
                className="font-heading text-xl font-black uppercase text-[#111216]"
              >
                Pemulihan Kata Sandi
              </h3>
              <button
                type="button"
                onClick={() => setIsResetPasswordOpen(false)}
                aria-label="Tutup dialog"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#4E5260] hover:text-[#111216] hover:bg-[#F3F0E8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#4E5260] leading-relaxed">
              Masukkan email terdaftar Anda untuk menerima tautan pemulihan kata sandi.
            </p>

            {resetSuccessMessage ? (
              <div className="p-4 border-l-4 border-[#116B42] bg-[#F3F0E8] text-[#116B42] text-xs font-medium">
                {resetSuccessMessage}
              </div>
            ) : (
              <form onSubmit={handleResetPassword} className="flex flex-col gap-4">
                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="nama@email.com"
                  required
                  className="w-full min-h-[46px] px-3.5 rounded-lg bg-white border border-[#111216]/20 text-sm text-[#111216] placeholder:text-[#666A78] focus:outline-none focus:border-[#D91147]"
                />
                <div className="flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsResetPasswordOpen(false)}
                    className="min-h-[44px] px-4 rounded-lg border border-[#111216]/20 text-xs font-bold text-[#111216] hover:bg-[#F3F0E8] cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="min-h-[44px] px-5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 text-xs font-bold text-white cursor-pointer"
                  >
                    {isLoading ? "Mengirim..." : "Kirim Tautan"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
