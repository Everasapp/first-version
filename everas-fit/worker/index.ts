/**
 * Custom Cloudflare Worker entry for OpenNext + Cron Triggers.
 * Cron runs push dispatch in-process (no HTTP hop / OpenNext boot) to stay
 * within Workers Free CPU limits.
 * @see https://opennext.js.org/cloudflare/howtos/custom-worker
 */
import { default as handler } from "../.open-next/worker.js";
import { runPushDispatch } from "../src/server/push/dispatch";

const worker = {
  fetch: handler.fetch,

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
