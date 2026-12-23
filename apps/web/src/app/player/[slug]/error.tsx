"use client";

import React from "react";
import { RouteErrorView } from "@/components/resilience/RouteErrorView";

export default function PlayerProfileError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteErrorView routeName="Profil Atlet" error={error} reset={reset} />;
}
