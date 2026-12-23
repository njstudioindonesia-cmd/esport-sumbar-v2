import React from "react";

export function RouteSkeleton({ title }: { title?: string }) {
  return (
    <div
      aria-busy="true"
      aria-label={title ? `Memuat ${title}` : "Memuat halaman"}
      className="min-h-screen bg-[#0B0C10] text-[#F7F6F2] flex flex-col"
    >
      {/* Top Navbar Placeholder */}
      <div className="h-16 border-b border-white/10 bg-[#0B0C10]/95 px-4 sm:px-8 flex items-center justify-between">
        <div className="h-5 w-36 rounded bg-white/10 animate-pulse" />
        <div className="hidden md:flex items-center gap-6">
          <div className="h-3.5 w-16 rounded bg-white/10 animate-pulse" />
          <div className="h-3.5 w-16 rounded bg-white/10 animate-pulse" />
          <div className="h-3.5 w-16 rounded bg-white/10 animate-pulse" />
          <div className="h-3.5 w-16 rounded bg-white/10 animate-pulse" />
        </div>
        <div className="h-9 w-28 rounded-lg bg-white/10 animate-pulse" />
      </div>

      {/* Hero Band Skeleton */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-8">
        <div className="flex flex-col gap-3 max-w-2xl">
          <div className="h-3 w-32 rounded bg-[#D8A93A]/25 animate-pulse" />
          <div className="h-10 w-3/4 rounded bg-white/10 animate-pulse" />
          <div className="h-4 w-full rounded bg-white/[0.07] animate-pulse" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[5/7] rounded-xl bg-[#14161D] border border-white/[0.08] animate-pulse"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
