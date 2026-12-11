import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

/**
 * SSG-only site (no ISR / on-demand revalidation / R2).
 * Static Assets incremental cache + cache interception avoid booting the full
 * Next handler on prerendered HTML — critical for Cloudflare Workers free CPU.
 *
 * Do not enable R2/KV/queues here (keep free-tier cost at zero).
 * Do not set routePreloadingBehavior other than "none" (cold-start CPU).
 */
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
  routePreloadingBehavior: "none",
});
