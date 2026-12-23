import type { NextConfig } from "next";

const adminScriptSrc =
  process.env.NODE_ENV !== "production"
    ? "script-src 'self' 'unsafe-eval' 'unsafe-inline'"
    : "script-src 'self' 'unsafe-inline'";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "8mb",
    },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.supabase.co" },
      { protocol: "https", hostname: "esport-sumbar-v2.vercel.app" },
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "**.cdninstagram.com" },
      { protocol: "https", hostname: "**.fbcdn.net" },
    ],
  },
  transpilePackages: [
    "@esport-sumbar/contracts",
    "@esport-sumbar/design-tokens",
    "@esport-sumbar/domain",
    "@esport-sumbar/lib",
    "@esport-sumbar/ui",
  ],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Section 3.12: Admin tidak diindeks (noindex, robots)
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow, noarchive",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value: `default-src 'self'; img-src 'self' data: blob: https://*.supabase.co https://i.ytimg.com https://img.youtube.com https://*.cdninstagram.com https://*.fbcdn.net; frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://www.instagram.com https://instagram.com; media-src 'self' blob: https://*.supabase.co; ${adminScriptSrc}; style-src 'self' 'unsafe-inline'; connect-src 'self' https://*.supabase.co wss://*.supabase.co; frame-ancestors 'none'; object-src 'none'; base-uri 'self'`,
          },
        ],
      },
    ];
  },
  async rewrites() {
    const webPort = process.env.WEB_PORT || "3000";
    const webOrigin =
      process.env.NODE_ENV === "development"
        ? `http://localhost:${webPort}`
        : process.env.NEXT_PUBLIC_SITE_URL || "https://esport-sumbar-v2.vercel.app";

    return [
      {
        source: "/player/:path*",
        destination: `${webOrigin}/player/:path*`,
      },
      {
        source: "/coach/:path*",
        destination: `${webOrigin}/coach/:path*`,
      },
      {
        source: "/team/:path*",
        destination: `${webOrigin}/team/:path*`,
      },
      {
        source: "/community/:path*",
        destination: `${webOrigin}/community/:path*`,
      },
      {
        source: "/campus/:path*",
        destination: `${webOrigin}/campus/:path*`,
      },
      {
        source: "/school/:path*",
        destination: `${webOrigin}/school/:path*`,
      },
      {
        source: "/venue/:path*",
        destination: `${webOrigin}/venue/:path*`,
      },
      {
        source: "/organizer/:path*",
        destination: `${webOrigin}/organizer/:path*`,
      },
      {
        source: "/profile/:path*",
        destination: `${webOrigin}/profile/:path*`,
      },
      {
        source: "/undefined/:slug*",
        destination: `${webOrigin}/player/:slug*`,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
