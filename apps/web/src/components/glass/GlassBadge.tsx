"use client";

import React, { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { ShieldCheck, Clock, XCircle, AlertCircle } from "lucide-react";

export interface GlassBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "primary" | "secondary" | "outline" | "success" | "warning" | "danger" | "elite" | "subtle";
  size?: "sm" | "md";
}

export const GlassBadge = forwardRef<HTMLSpanElement, GlassBadgeProps>(
  ({ className, variant = "secondary", size = "md", children, ...props }, ref) => {
    const variantStyles = {
      primary: "bg-[#D91147]/16 text-white border-[#D91147]/45",
      secondary: "bg-[#14143A] text-[#B8C0D8] border-white/[0.12]",
      subtle: "bg-[#0C0C26] text-[#B8C0D8] border-white/[0.08]",
      outline: "bg-transparent text-[#B8C0D8] border-[#6A7396]",
      success: "bg-[#2BB673]/14 text-[#2BB673] border-[#2BB673]/40",
      warning: "bg-[#F2A33A]/14 text-[#F2A33A] border-[#F2A33A]/40",
      danger: "bg-[#D92D20]/16 text-[#FF6B63] border-[#FF6B63]/40",
      elite: "bg-[#18150C] text-[#D4AF37] border-[#D4AF37]",
    };

    const sizeStyles = {
      sm: "px-2.5 py-0.5 text-xs rounded-lg gap-1",
      md: "px-3 py-1 text-xs rounded-lg gap-1.5",
    };

    return (
      <span
        ref={ref}
        className={cn(
          "inline-flex items-center font-semibold border transition-colors",
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...props}
      >
        {children}
      </span>
    );
  }
);
GlassBadge.displayName = "GlassBadge";

export interface GlassStatusBadgeProps
  extends React.HTMLAttributes<HTMLSpanElement> {
  status: "verified" | "pending" | "rejected" | "unregistered";
  size?: "sm" | "md";
  showIcon?: boolean;
}

export const GlassStatusBadge = forwardRef<HTMLSpanElement, GlassStatusBadgeProps>(
  ({ className, status, size = "md", showIcon = true, ...props }, ref) => {
    const configs = {
      verified: {
        label: "Terverifikasi",
        icon: ShieldCheck,
        classes: "bg-[#18150C] text-[#D4AF37] border-[#D4AF37]",
      },
      pending: {
        label: "Proses Telaah",
        icon: Clock,
        classes: "bg-[#1E1910] text-[#F2A33A] border-[#F2A33A]/60",
      },
      rejected: {
        label: "Ditolak",
        icon: XCircle,
        classes: "bg-[#D92D20]/16 text-[#FF6B63] border-[#FF6B63]/45",
      },
      unregistered: {
        label: "Belum Mengajukan",
        icon: AlertCircle,
        classes: "bg-[#14143A] text-[#B8C0D8] border-white/[0.12]",
      },
    };

    const current = configs[status] || configs.unregistered;
    const Icon = current.icon;

    const sizeClasses = {
      sm: "px-2.5 py-0.5 text-xs rounded-full gap-1",
      md: "px-3 py-1 text-xs rounded-full gap-1.5",
    };

    return (
      <span
        ref={ref}
        aria-label={`Status verifikasi: ${current.label}`}
        className={cn(
          "inline-flex items-center font-semibold border",
          current.classes,
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {showIcon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
        <span>{current.label}</span>
      </span>
    );
  }
);
GlassStatusBadge.displayName = "GlassStatusBadge";

export interface GlassRarityBadgeProps
  extends React.HTMLAttributes<HTMLSpanElement> {
  rarity?: "rookie" | "contender" | "elite" | "legend" | string;
  tier?: string;
  size?: "sm" | "md";
}

export const GlassRarityBadge = forwardRef<HTMLSpanElement, GlassRarityBadgeProps>(
  ({ className, rarity, tier, size = "md", ...props }, ref) => {
    const configs: Record<string, { label: string; classes: string }> = {
      rookie: {
        label: "Rookie",
        classes: "bg-[#211814] text-[#E2B592] border-[#A8744F]/70",
      },
      contender: {
        label: "Contender",
        classes: "bg-[#182030] text-[#E2E8F0] border-[#98A6BD]/70",
      },
      elite: {
        label: "Elite",
        classes: "bg-[#221C0D] text-[#F3D36B] border-[#D4AF37]",
      },
      legend: {
        label: "Legend",
        classes: "bg-[#181834] text-[#F1F5FF] border-[#C4CBE0]/80",
      },
    };

    const rawRarity = (tier || rarity || "rookie").toLowerCase();
    const normalized = rawRarity === "legendary" ? "legend" : rawRarity;
    const current = configs[normalized] || configs.rookie;

    const sizeClasses = {
      sm: "px-2.5 py-0.5 text-xs rounded-lg gap-1",
      md: "px-3 py-1 text-xs rounded-lg gap-1.5",
    };

    return (
      <span
        ref={ref}
        aria-label={`Tingkat kartu: ${current.label}`}
        className={cn(
          "inline-flex items-center font-bold uppercase tracking-wider border",
          current.classes,
          sizeClasses[size],
          className
        )}
        {...props}
      >
        <span>{current.label}</span>
      </span>
    );
  }
);
GlassRarityBadge.displayName = "GlassRarityBadge";
