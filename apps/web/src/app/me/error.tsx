"use client";

import React from "react";
import { RouteErrorView } from "@/components/resilience/RouteErrorView";

export default function WorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteErrorView routeName="Ruang Kerja Akun" error={error} reset={reset} />;
}
