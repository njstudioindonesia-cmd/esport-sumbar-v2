"use client";

import React, { Suspense } from "react";
import { UnifiedCardWizard } from "@/components/wizard/DesktopCardWizard";

export default function OnboardingPage() {
  return (
    <main className="min-h-screen w-full bg-[#05051A]">
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center text-sm text-[#8E97B4]">
            Memuat formulir penerbitan kartu...
          </div>
        }
      >
        <UnifiedCardWizard />
      </Suspense>
    </main>
  );
}
