import app from "./app";
import { env } from "./config/env";
import { ensureEmailIndex } from "./config/elasticsearch";

// IMPORTANT: importing the worker starts the BullMQ worker
import "./queues/email.worker";

async function main() {
  await ensureEmailIndex();

  app.listen(env.PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`[server] listening on http://localhost:${env.PORT}`);
    console.log(
      `[server] Bull Board at http://localhost:${env.PORT}/admin/queues (auth required)`
    );
    console.log("[server] Email worker started");
  });
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error("[server] fatal startup error", err);
  process.exit(1);
});