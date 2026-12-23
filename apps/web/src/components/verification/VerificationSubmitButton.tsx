"use client";

import React from "react";
import { useFormStatus } from "react-dom";
import { Upload, Loader2 } from "lucide-react";

interface VerificationSubmitButtonProps {
  label?: string;
  pendingLabel?: string;
  className?: string;
}

export function VerificationSubmitButton({
  label = "Kirim Berkas Verifikasi",
  pendingLabel = "Mengirim Pengajuan...",
  className = "",
}: VerificationSubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className={`min-h-[46px] px-6 py-2.5 rounded-lg bg-[#D91147] hover:bg-[#B80D3B] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${className}`}
    >
      {pending ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
          <span>{pendingLabel}</span>
        </>
      ) : (
        <>
          <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
