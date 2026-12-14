/**
 * Custom Cloudflare Worker entry for OpenNext + Cron Triggers.
 * Cron runs push dispatch in-process (no HTTP hop / OpenNext boot) to stay
 * within Workers Free CPU limits.
 * @see https://opennext.js.org/cloudflare/howtos/custom-worker
 */
import { default as handler } from "../.open-next/worker.js";
import { runPushDispatch } from "../src/server/push/dispatch";

const LEGACY_HOST = "everas-fit.m-canalis.workers.dev";
const OFFICIAL_ORIGIN = "https://fit.everas.it";

const worker = {
  async fetch(
    request: Request,
    env: CloudflareEnv,
    ctx: ExecutionContext,
  ): Promise<Response> {
    const url = new URL(request.url);
    // Redirect legacy workers.dev → official domain when enabled (no loops on fit.everas.it).
    if (
      url.hostname === LEGACY_HOST &&
      env.LEGACY_REDIRECT === "1" &&
      url.hostname !== "fit.everas.it"
    ) {
      const dest = new URL(url.pathname + url.search, OFFICIAL_ORIGIN);
      return Response.redirect(dest.toString(), 308);
    }
    return handler.fetch(request, env, ctx);
  },

  async scheduled(
    _controller: { cron: string; scheduledTime: number },
    env: CloudflareEnv,
    ctx: { waitUntil: (promise: Promise<unknown>) => void },
  ) {
    ctx.waitUntil(
      runPushDispatch(env.LEADS_DB, env)
        .then((stats) => {
          console.log("push_dispatch", JSON.stringify(stats));
        })
        .catch((err) => {
          console.error("push_dispatch_failed", err);
        }),
    );
  },
};

export default worker;

export { DOQueueHandler, DOShardedTagCache } from "../.open-next/worker.js";
