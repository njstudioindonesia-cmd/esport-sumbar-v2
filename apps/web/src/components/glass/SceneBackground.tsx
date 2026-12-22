"use client";

import React from "react";

interface SceneBackgroundProps {
  className?: string;
  intensity?: "subtle" | "normal" | "vibrant";
  interactive?: boolean;
}

/**
 * Editorial Sports Dark Matte canvas (DESIGN.md).
 * Nol radial orbs berdenyut dan nol grid dekoratif.
 */
export function SceneBackground({ className = "" }: SceneBackgroundProps) {
  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none -z-50 bg-[#05051A] ${className}`}
    />
  );
}
