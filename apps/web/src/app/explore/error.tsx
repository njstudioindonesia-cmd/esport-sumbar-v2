"use client";

import React from "react";
import { RouteErrorView } from "@/components/resilience/RouteErrorView";

export default function ExploreError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteErrorView routeName="Jelajah Direktori" error={error} reset={reset} />;
}
