"use client";

import React, { useState, useEffect } from "react";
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
  Users,
  CreditCard,
  X,
} from "lucide-react";
import { signInAction, signUpAction, resetPasswordAction } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/client";
import { EsportCard } from "@/components/card/EsportCard";
import { BrandLogo } from "@/components/brand";

interface UnifiedAuthViewProps {
  initialMode?: "login" | "register";
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getSafeRedirectPath(fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("redirectTo") || params.get("redirect") || "";
  if (raw.startsWith("/") && !raw.startsWith("//")) {
    return raw;
  }
  return fallback;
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
    const redirectTarget = getSafeRedirectPath("/me/ecosystem");

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        window.location.href = redirectTarget;
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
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

    const formData = new FormData();
    formData.append("email", email.trim());
    formData.append("password", password);

    try {
      if (mode === "register") {
        const res = await signUpAction(formData);
        if (res.success) {
          if (res.needsConfirmation) {
            setNeedsEmailConfirmation(true);
            setAuthSuccess(res.message || "Tautan aktivasi telah dikirim ke email Anda.");
          } else {
            setAuthSuccess("Pendaftaran berhasil! Mengalihkan ke pembuatan kartu...");
            window.location.href = "/onboarding";
          }
        } else {
          setAuthError(res.error || "Pendaftaran gagal. Silakan coba kembali.");
        }
      } else {
        const res = await signInAction(formData);
        if (res.success) {
          setAuthSuccess("Berhasil masuk! Mengalihkan...");
          window.location.href = getSafeRedirectPath("/me/ecosystem");
        } else {
          setAuthError(res.error || "Email atau kata sandi tidak cocok.");
        }
      }
    } catch {
      setAuthError("Terjadi kesalahan jaringan. Periksa koneksi internet Anda.");
    } finally {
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
    <div className="min-h-screen w-full bg-[#05051A] text-[#F5F7FF] flex items-center justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md lg:max-w-5xl mx-auto flex flex-col lg:flex-row items-stretch gap-6 lg:gap-8">
        {/* Desktop Editorial Showcase Panel */}
        <div className="hidden lg:flex flex-1 flex-col justify-between p-8 rounded-2xl bg-[#0C0C26] border border-[#242456]">
          <div className="flex items-center justify-between">
            <BrandLogo variant="lockup" size="md" withLink={true} />
            <span className="px-2.5 py-1 rounded-lg bg-[#14143A] border border-[#242456] text-xs font-mono text-[#D4AF37]">
              Edisi 2026
            </span>
          </div>

          <div className="my-auto py-8 flex flex-col items-center justify-center">
            <EsportCard
              type={showcaseCard.type}
              rarity={showcaseCard.rarity}
              verification={showcaseCard.verification}
              data={showcaseCard.data}
              size="md"
              interactive={true}
            />
            <p className="text-xs font-mono text-[#8E97B4] mt-4 uppercase tracking-wider">
              Contoh Format Kartu Digital 5:7
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-5 border-t border-[#242456]">
            <div className="p-3 rounded-xl bg-[#14143A] border border-[#242456] text-center">
              <CreditCard className="w-4 h-4 text-[#FF4D79] mx-auto mb-1.5" />
              <span className="text-xs font-bold text-white block">1 Akun Fleksibel</span>
              <span className="text-xs text-[#8E97B4] block">Pribadi + Co-Manager</span>
            </div>
            <div className="p-3 rounded-xl bg-[#14143A] border border-[#242456] text-center">
              <ShieldCheck className="w-4 h-4 text-[#D4AF37] mx-auto mb-1.5" />
              <span className="text-xs font-bold text-white block">Verifikasi Resmi</span>
              <span className="text-xs text-[#8E97B4] block">1 Pintu Independen</span>
            </div>
            <div className="p-3 rounded-xl bg-[#14143A] border border-[#242456] text-center">
              <Users className="w-4 h-4 text-[#2BB673] mx-auto mb-1.5" />
              <span className="text-xs font-bold text-white block">8 Entitas</span>
              <span className="text-xs text-[#8E97B4] block">Koneksi 2 Arah</span>
            </div>
          </div>
        </div>

        {/* Auth Form Card */}
        <div className="flex-1 w-full flex flex-col justify-center">
          <div className="p-6 sm:p-8 rounded-2xl bg-[#0C0C26] border border-[#242456] flex flex-col gap-5">
            {/* Mobile Brand Header */}
            <div className="flex lg:hidden items-center justify-between pb-4 border-b border-[#242456]">
              <BrandLogo variant="lockup" size="sm" withLink={true} />
              <span className="px-2.5 py-1 rounded-lg bg-[#14143A] border border-[#242456] text-xs font-mono text-[#C8CEEA]">
                ESPORT ID
              </span>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 p-1 rounded-xl bg-[#05051A] border border-[#242456] text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setAuthError(null);
                  setAuthSuccess(null);
                }}
                className={`min-h-[40px] rounded-lg transition-colors cursor-pointer ${
                  mode === "login"
                    ? "bg-[#D91147] text-white"
                    : "text-[#8E97B4] hover:text-white"
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setAuthError(null);
                  setAuthSuccess(null);
                }}
                className={`min-h-[40px] rounded-lg transition-colors cursor-pointer ${
                  mode === "register"
                    ? "bg-[#D91147] text-white"
                    : "text-[#8E97B4] hover:text-white"
                }`}
              >
                Daftar Akun
              </button>
            </div>

            <div>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold text-white uppercase tracking-tight">
                {mode === "login" ? "Masuk ke Akun Anda" : "Daftar Akun ESPORT ID"}
              </h1>
              <p className="text-xs text-[#8E97B4] mt-1 leading-relaxed">
                {mode === "login"
                  ? "Kelola kartu identitas digital, verifikasi, dan koneksi 8 entitas Anda."
                  : "Satu akun untuk kartu pribadi (Atlet/Pelatih) sekaligus pengelolaan profil organisasi."}
              </p>
            </div>

            {needsEmailConfirmation && (
              <div className="p-4 rounded-xl bg-[#1D1A12] border border-[#D4AF37]/40 text-xs flex flex-col gap-1.5">
                <div className="flex items-center gap-2 font-bold text-[#D4AF37]">
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>Periksa Kotak Masuk Email Anda</span>
                </div>
                <p className="text-[#C8CEEA] leading-relaxed">
                  Tautan aktivasi telah dikirim ke <strong className="text-white">{email}</strong>.
                  Klik tautan tersebut untuk melanjutkan pembuatan profil.
                </p>
              </div>
            )}

            {authError && (
              <div className="p-3.5 rounded-xl bg-[#F04438]/10 border border-[#F04438]/40 text-[#F87171] text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            {authSuccess && !needsEmailConfirmation && (
              <div className="p-3.5 rounded-xl bg-[#2BB673]/10 border border-[#2BB673]/40 text-[#2BB673] text-xs flex items-start gap-2.5">
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label className="text-xs font-semibold text-[#C8CEEA] block mb-1.5">
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#8E97B4] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    required
                    className={`w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#14143A] border text-sm text-white placeholder:text-[#8E97B4] focus:outline-none ${
                      isEmailTouched && !isEmailValid
                        ? "border-[#F04438]"
                        : "border-[#242456] focus:border-[#D91147]"
                    }`}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#C8CEEA]">Kata Sandi</label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsResetPasswordOpen(true);
                        setResetSuccessMessage(null);
                        setAuthError(null);
                      }}
                      className="text-xs font-semibold text-[#FF4D79] hover:text-white cursor-pointer"
                    >
                      Lupa Sandi?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#8E97B4] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 8 karakter"
                    required
                    className={`w-full min-h-[44px] pl-10 pr-11 rounded-xl bg-[#14143A] border text-sm text-white placeholder:text-[#8E97B4] focus:outline-none ${
                      isPasswordTouched && !isPasswordValid && mode === "register"
                        ? "border-[#F04438]"
                        : "border-[#242456] focus:border-[#D91147]"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#8E97B4] hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {mode === "register" && (
                  <div className="flex flex-wrap gap-3 pt-2 text-xs text-[#8E97B4]">
                    <span className={hasMinLength ? "text-[#2BB673]" : ""}>• Min. 8 karakter</span>
                    <span className={hasUpperCase ? "text-[#2BB673]" : ""}>• Huruf kapital</span>
                    <span className={hasNumber ? "text-[#2BB673]" : ""}>• Angka</span>
                  </div>
                )}
              </div>

              {mode === "register" && (
                <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="mt-1 w-4 h-4 rounded accent-[#D91147] cursor-pointer"
                  />
                  <span className="text-xs text-[#C8CEEA] leading-relaxed">
                    Saya menyetujui{" "}
                    <Link href="/terms" className="text-[#FF4D79] underline" target="_blank">
                      Syarat &amp; Ketentuan
                    </Link>{" "}
                    serta{" "}
                    <Link href="/privacy" className="text-[#FF4D79] underline" target="_blank">
                      Kebijakan Privasi (UU PDP No. 27/2022)
                    </Link>{" "}
                    ESPORT SUMBAR.
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full min-h-[46px] mt-1 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memproses...</span>
                  </>
                ) : mode === "login" ? (
                  "Masuk"
                ) : (
                  "Daftar Akun Sekarang"
                )}
              </button>
            </form>

            <div className="pt-3 text-center text-xs text-[#8E97B4] border-t border-[#242456]">
              {mode === "login" ? (
                <span>
                  Belum punya akun?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setAuthError(null);
                    }}
                    className="text-[#FF4D79] font-bold hover:underline cursor-pointer"
                  >
                    Daftar Sekarang
                  </button>
                </span>
              ) : (
                <span>
                  Sudah punya akun?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setAuthError(null);
                    }}
                    className="text-[#FF4D79] font-bold hover:underline cursor-pointer"
                  >
                    Masuk ke Akun
                  </button>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Reset Password Modal */}
      {isResetPasswordOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#05051A]/85"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0C0C26] border border-[#242456] p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold uppercase text-white">
                Pemulihan Kata Sandi
              </h3>
              <button
                type="button"
                onClick={() => setIsResetPasswordOpen(false)}
                aria-label="Tutup dialog"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#8E97B4] hover:text-white hover:bg-[#14143A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#8E97B4] leading-relaxed">
              Masukkan email terdaftar Anda untuk menerima tautan pemulihan kata sandi.
            </p>

            {resetSuccessMessage ? (
              <div className="p-4 rounded-xl bg-[#2BB673]/10 border border-[#2BB673]/30 text-[#2BB673] text-xs">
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
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#14143A] border border-[#242456] text-sm text-white placeholder:text-[#8E97B4] focus:outline-none focus:border-[#D91147]"
                />
                <div className="flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsResetPasswordOpen(false)}
                    className="min-h-[42px] px-4 rounded-xl bg-[#14143A] border border-[#242456] text-xs font-semibold text-[#C8CEEA] cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="min-h-[42px] px-5 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-50 text-xs font-bold text-white cursor-pointer"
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
