"use client";

import React from "react";
import { RouteErrorView } from "@/components/resilience/RouteErrorView";

export default function TournamentsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteErrorView routeName="Turnamen" error={error} reset={reset} />;
}
