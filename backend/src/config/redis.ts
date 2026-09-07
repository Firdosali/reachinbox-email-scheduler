import IORedis, { Redis } from "ioredis";
import { env } from "./env";

/**
 * BullMQ requires maxRetriesPerRequest: null on connections it manages.
 * We create a dedicated factory so Queue/Worker/QueueEvents each get their
 * own connection (BullMQ's recommendation), plus one shared "general purpose"
 * client for rate limiting / dedup / session store use.
 */
export function createRedisConnection(): Redis {
  return new IORedis({
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    maxRetriesPerRequest: null,
  });
}

export const redis = createRedisConnection();