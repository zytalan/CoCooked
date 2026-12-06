import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Embedded Postgres ships WASM + data files; keep it out of the bundler.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Pull-request previews run on the embedded database (lib/db.ts), so ship
  // its files and the SQL migrations with every server function.
  outputFileTracingIncludes: {
    "/**": [
      "./supabase/migrations/**",
      "./node_modules/@electric-sql/pglite/dist/*.{wasm,data,js,cjs}",
    ],
  },
  experimental: {
    // Photo uploads (lib/storage.ts). The browser shrinks photos first; this is the ceiling.
    serverActions: { bodySizeLimit: "9mb" },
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
