import { emailWorker } from "./queues/email.worker";
import { env } from "./config/env";
import { logger } from "./utils/logger";

logger.info(`[worker] starting with concurrency=${env.WORKER_CONCURRENCY}`);

async function shutdown() {
  logger.info("[worker] shutting down gracefully...");
  await emailWorker.close();
  process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);