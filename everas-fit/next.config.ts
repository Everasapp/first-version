import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const appRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  // Hide the Next.js route/devtools badge during design review.
  devIndicators: false,
  // Allow local IP variants during Cursor browser / device testing.
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  // Keep Turbopack rooted on this nested app, not the monorepo lockfile above.
  turbopack: {
    root: appRoot,
  },
};

export default nextConfig;

// Bindings helper only for local Next dev — avoid invoking Wrangler during `next build`.
if (process.env.NODE_ENV === "development") {
  void import("@opennextjs/cloudflare")
    .then(({ initOpenNextCloudflareForDev }) => {
      initOpenNextCloudflareForDev();
    })
    .catch(() => {
      // Optional until Cloudflare tooling is needed.
    });
}
