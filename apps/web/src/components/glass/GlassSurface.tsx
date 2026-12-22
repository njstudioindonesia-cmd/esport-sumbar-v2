"use client";

import React, { ElementType, forwardRef } from "react";
import { calcConcentricRadius } from "./concentricRadius";

export type GlassVariant =
  | "regular"
  | "thin"
  | "thick"
  | "tinted"
  | "standard"
  | "elevated"
  | "subtle"
  | "prominent";

export type GlassElevation = "flat" | "raised" | "floating" | "glass" | "overlay";

export interface GlassSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: GlassVariant;
  elevation?: GlassElevation;
  interactive?: boolean;
  specular?: boolean;
  scrim?: boolean;
  parentRadius?: number;
  radius?: number | string;
  padding?: number;
  overflow?: "hidden" | "visible";
  as?: ElementType;
  children?: React.ReactNode;
}

/**
 * Permukaan Solid Matte Bertingkat sesuai DESIGN.md (menggantikan kaca kabur Era 2).
 */
export const GlassSurface = forwardRef<HTMLDivElement, GlassSurfaceProps>(
  (
    {
      variant = "regular",
      elevation = "flat",
      interactive = false,
      specular: _specular = false,
      scrim = false,
      parentRadius,
      radius,
      padding = 16,
      overflow = "hidden",
      as: Component = "div",
      className = "",
      children,
      style,
      ...props
    },
    ref
  ) => {
    const normalizedVariant =
      variant === "standard"
        ? "regular"
        : variant === "subtle"
        ? "thin"
        : variant === "elevated"
        ? "thick"
        : variant === "prominent"
        ? "tinted"
        : variant;

    const variantClass =
      normalizedVariant === "thin"
        ? "bg-[#0C0C26] border border-white/[0.08]"
        : normalizedVariant === "thick" || normalizedVariant === "tinted"
        ? "bg-[#14143A] border border-white/[0.12]"
        : "bg-[#0C0C26] border border-white/[0.08]";

    const normalizedElevation =
      elevation === "overlay" ? "floating" : elevation === "glass" ? "flat" : elevation;

    const elevationClass =
      normalizedElevation === "floating" ? "shadow-panel" : "shadow-none";

    const interactiveClass = interactive
      ? "cursor-pointer transition-colors duration-200 hover:bg-[#14143A] hover:border-[#6A7396]"
      : "";

    const effectiveNumRadius = typeof radius === "number" ? radius : parentRadius;
    const calculatedRadius =
      effectiveNumRadius !== undefined
        ? calcConcentricRadius(effectiveNumRadius, padding)
        : undefined;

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
        : "";

    const dynamicStyle: React.CSSProperties = {
      ...(calculatedRadius !== undefined ? { borderRadius: `${calculatedRadius}px` } : {}),
      ...style,
    };

    return (
      <Component
        ref={ref}
        style={dynamicStyle}
        className={`relative ${overflow === "visible" ? "overflow-visible" : "overflow-hidden"} ${variantClass} ${elevationClass} ${interactiveClass} ${radiusClass} ${className}`}
        {...props}
      >
        {scrim && <div className="absolute inset-0 bg-black/20 pointer-events-none" />}
        <div className="relative z-10 w-full h-full">{children}</div>
      </Component>
    );
  }
);

GlassSurface.displayName = "GlassSurface";
