"use client";

import React from "react";
import { RouteErrorView } from "@/components/resilience/RouteErrorView";

export default function LeaderboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteErrorView routeName="Peringkat OVR" error={error} reset={reset} />;
}
