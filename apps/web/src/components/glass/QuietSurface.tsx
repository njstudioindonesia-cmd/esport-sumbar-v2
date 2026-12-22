"use client";

import React, { ElementType, forwardRef } from "react";
import { calcConcentricRadius } from "./concentricRadius";

export interface QuietSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  elevation?: "flat" | "raised" | "floating" | "glass" | "overlay";
  interactive?: boolean;
  parentRadius?: number;
  radius?: number | string;
  padding?: number;
  as?: ElementType;
  children?: React.ReactNode;
}

export const QuietSurface = forwardRef<HTMLDivElement, QuietSurfaceProps>(
  (
    {
      elevation = "flat",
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
    const elevationClass =
      elevation === "floating" || elevation === "overlay" ? "shadow-panel" : "shadow-none";

    const interactiveClass = interactive
      ? "cursor-pointer transition-colors duration-200 hover:border-[#6A7396] hover:bg-[#14143A]"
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
        : "";

    const dynamicStyle: React.CSSProperties = {
      ...(calculatedRadius !== undefined ? { borderRadius: `${calculatedRadius}px` } : {}),
      ...style,
    };

    return (
      <Component
        ref={ref}
        style={dynamicStyle}
        className={`bg-[#0C0C26] border border-white/[0.08] ${elevationClass} ${interactiveClass} ${radiusClass} ${className}`}
        {...props}
      >
        {children}
      </Component>
    );
  }
);

QuietSurface.displayName = "QuietSurface";
