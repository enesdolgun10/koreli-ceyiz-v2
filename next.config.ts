import type { NextConfig } from "next";
import { withWorkflow } from "workflow/next";

const supabase = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://ohuwogkwjboisgxislbr.supabase.co");
const isLocalMock = supabase.hostname === "127.0.0.1";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Testler gerçek derlemenin üstüne yazmasın.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: supabase.protocol.replace(":", "") as "http" | "https",
        hostname: supabase.hostname,
        port: supabase.port,
        pathname: "/storage/v1/object/public/catalog/**",
      },
    ],
    dangerouslyAllowLocalIP: isLocalMock,
    // Az sayıda boyut: Vercel'in ücretsiz dönüştürme kotasını korur.
    deviceSizes: [480, 828, 1200, 1600],
    imageSizes: [96, 256],
    // Dosya adları değişmez; bir kez küçültülen görsel bir yıl saklanır.
    minimumCacheTTL: 31536000,
  },
  async redirects() {
    return [{ source: "/categories/:slug", destination: "/kategori/:slug", statusCode: 301 }];
  },
  async headers() {
    return [
      {
        // Geçici Vercel adresi Google'a çıkmasın, asıl adresle yarışmasın.
        source: "/:path*",
        has: [{ type: "host", value: "(?<sub>.*)\\.vercel\\.app" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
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

export default withWorkflow(nextConfig);
