import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/lib/auth/admin-guard";

export async function GET() {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) {
    return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
  }

  return NextResponse.json({
    app: "ESPORT SUMBAR ADMIN",
    version: "3.0.0",
    commitHash: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || "local",
    commitBranch: process.env.VERCEL_GIT_COMMIT_REF || "main",
    buildTime: new Date().toISOString(),
    environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "production",
    nodeVersion: process.version,
    nextVersion: "16.4.5",
    authenticatedAdmin: {
      role: auth.role,
    },
  });
}
