"use client";

import React from "react";

interface StatNumberProps {
  value: number;
  label: string;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}

export function StatNumber({
  value,
  label,
  prefix = "",
  suffix = "",
  className = "",
}: StatNumberProps) {
  const safeValue = Number.isFinite(value) ? value : 0;

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <span className="text-3xl sm:text-4xl lg:text-5xl font-heading font-black text-white tracking-tight tabular-nums">
        {prefix}
        {safeValue.toLocaleString("id-ID")}
        {suffix}
      </span>
      <span className="text-xs sm:text-sm font-heading font-bold uppercase tracking-wider text-[#B8B9C7] mt-1">
        {label}
      </span>
    </div>
  );
}
