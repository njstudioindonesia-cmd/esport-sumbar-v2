"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Pause, Play } from "lucide-react";

const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface RevealBlockProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

/**
 * Lightweight GPU-composited viewport reveal (transform + opacity only).
 * Respects prefers-reduced-motion automatically and triggers once.
 */
export function RevealBlock({
  children,
  className = "",
  delay = 0,
  y = 18,
}: RevealBlockProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.48, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface MarawaTopRuleProps {
  className?: string;
}

/**
 * Razor-thin 3-color Marawa Ranah Minang architectural heritage accent line.
 */
export function MarawaTopRule({ className = "" }: MarawaTopRuleProps) {
  return (
    <div
      aria-hidden="true"
      className={`w-full h-[3px] marawa-top-stripe shrink-0 ${className}`}
    />
  );
}

interface RegionalMarqueeTickerProps {
  items: string[];
  tone?: "dark" | "light";
}

/**
 * Featherweight CSS-only kinetic ticker listing real Sumbar regions and games.
 * Includes an accessible pause/play control (WCAG 2.2.2) and halts on reduced motion.
 */
export function RegionalMarqueeTicker({
  items,
  tone = "dark",
}: RegionalMarqueeTickerProps) {
  const [paused, setPaused] = useState(false);

  const isLight = tone === "light";
  const trackItems = [...items, ...items];

  return (
    <div
      className={`relative w-full border-y overflow-hidden select-none group ${
        isLight
          ? "bg-[#EAE6DC] border-[#111216]/12 text-[#111216]"
          : "bg-[#11131A] border-white/10 text-[#A8ABB6]"
      }`}
      aria-label="Jangkauan 19 Kota dan Kabupaten Sumatera Barat"
    >
      <div className="max-w-7xl mx-auto flex items-center">
        <div className="flex-1 overflow-hidden py-3">
          <div
            className={`animate-marawa-marquee items-center gap-7 pr-7 ${
              paused ? "marawa-marquee-paused" : ""
            }`}
          >
            {trackItems.map((label, idx) => (
              <span
                key={`${label}-${idx}`}
                className="inline-flex items-center gap-3 font-heading text-sm sm:text-base font-bold uppercase tracking-wider whitespace-nowrap"
              >
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 bg-[#D91147] inline-block rotate-45 shrink-0"
                />
                <span>{label}</span>
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPaused((prev) => !prev)}
          aria-label={paused ? "Lanjutkan teks berjalan" : "Jeda teks berjalan"}
          aria-pressed={paused}
          className={`shrink-0 min-h-[40px] min-w-[40px] px-3 flex items-center justify-center border-l transition-colors cursor-pointer ${
            isLight
              ? "border-[#111216]/12 text-[#4E5260] hover:text-[#111216] bg-[#EAE6DC]"
              : "border-white/10 text-[#A8ABB6] hover:text-white bg-[#11131A]"
          }`}
        >
          {paused ? (
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Pause className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}
