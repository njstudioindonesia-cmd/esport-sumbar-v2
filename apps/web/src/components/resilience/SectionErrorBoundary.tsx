"use client";

import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface SectionErrorBoundaryProps {
  children: React.ReactNode;
  sectionName?: string;
  tone?: "dark" | "light";
  silent?: boolean;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
}

/**
 * Component-level Fault Isolation Boundary.
 * Ensures a runtime error inside any individual section (Ads, Social, Tournaments,
 * Leaderboard, News) NEVER crashes the rest of the page.
 */
export class SectionErrorBoundary extends React.Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  constructor(props: SectionErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.warn(
      `[SectionErrorBoundary] Isolated UI error in ${this.props.sectionName || "section"}:`,
      error.message
    );
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.silent) return null;
      const isLight = this.props.tone === "light";
      return (
        <div
          role="alert"
          className={`w-full rounded-xl border px-4 py-4 flex flex-wrap items-center justify-between gap-3 text-xs ${
            isLight
              ? "bg-[#FAF9F5] border-[#111216]/15 text-[#111216]"
              : "bg-[#14161D] border-white/12 text-[#F7F6F2]"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#D8A93A] shrink-0" aria-hidden="true" />
            <span>
              Bagian {this.props.sectionName || "ini"} sedang mengalami gangguan sementara. Fitur lain tetap dapat digunakan normal.
            </span>
          </div>
          <button
            type="button"
            onClick={this.handleRetry}
            className={`px-3 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              isLight
                ? "border-[#111216]/20 hover:bg-[#111216]/5 text-[#111216]"
                : "border-white/15 hover:bg-white/10 text-white"
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Coba Lagi</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
