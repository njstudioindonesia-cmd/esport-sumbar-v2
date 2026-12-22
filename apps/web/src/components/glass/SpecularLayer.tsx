"use client";

import React from "react";

interface SpecularLayerProps {
  className?: string;
  intensity?: "soft" | "normal" | "strong";
  pointerInteractive?: boolean;
}

/**
 * Dinonaktifkan pada arah Editorial Sports Dark Matte (DESIGN.md) agar nol garis kawat berlebih.
 */
export function SpecularLayer(_props: SpecularLayerProps) {
  return null;
}
