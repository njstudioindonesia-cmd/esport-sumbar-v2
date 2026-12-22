"use client";

import React, { ElementType, forwardRef } from "react";

export interface QuietSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  elevation?: "flat" | "raised" | "floating" | "glass" | "overlay";
  interactive?: boolean;
  parentRadius?: number;
  radius?: number | string;
  padding?: number;
  as?: ElementType;
  children?: React.ReactNode;
}

export function calcConcentricRadius(parentRadiusPx: number, paddingPx: number): number {
  return Math.max(0, parentRadiusPx - paddingPx);
}

/**
 * QuietSurface: Permukaan padat data translusen solid TANPA efek blur backdrop-filter.
 * Dikhususkan untuk tabel admin, formulir panjang, dan area baca dokumen guna menjamin
 * kontras maksimal (WCAG AAA) dan performa 60fps tanpa jank rendering GPU.
 */
export const QuietSurface = forwardRef<HTMLDivElement, QuietSurfaceProps>(
  (
    {
      elevation = "raised",
      interactive = false,
      parentRadius,
      radius,
      padding = 16,
      as: Component = "div",
      className = "",
      children,
      style,
      ...props
    },
    ref
  ) => {
    const normalizedElevation =
      elevation === "glass" ? "raised" : elevation === "overlay" ? "floating" : elevation;

    const elevationClass =
      normalizedElevation === "floating"
        ? "shadow-[0_16px_40px_rgba(0,0,0,0.45)]"
        : normalizedElevation === "raised"
        ? "shadow-none"
        : "shadow-none";

    const interactiveClass = interactive
      ? "cursor-pointer transition-colors duration-150 hover:border-white/20 hover:bg-[#191C26] active:scale-[0.99]"
      : "";

    const effectiveNumRadius = typeof radius === "number" ? radius : parentRadius;
    const calculatedRadius =
      effectiveNumRadius !== undefined ? calcConcentricRadius(effectiveNumRadius, padding) : undefined;

    const radiusClass =
      typeof radius === "string"
        ? radius === "full"
          ? "rounded-full"
          : radius === "3xl"
          ? "rounded-3xl"
          : radius === "2xl"
          ? "rounded-2xl"
          : radius === "xl"
          ? "rounded-xl"
          : radius === "lg"
          ? "rounded-lg"
          : radius === "md"
          ? "rounded-md"
          : ""
        : "rounded-xl";

    const dynamicStyle: React.CSSProperties = {
      ...(calculatedRadius !== undefined ? { borderRadius: `${calculatedRadius}px` } : {}),
      ...style,
    };

    return (
      <Component
        ref={ref}
        style={dynamicStyle}
        className={`bg-[#14161D] border border-white/[0.09] ${elevationClass} ${interactiveClass} ${radiusClass} ${className}`}
        {...props}
      >
        {children}
      </Component>
    );
  }
);

QuietSurface.displayName = "QuietSurface";
