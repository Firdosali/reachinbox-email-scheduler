import { Queue } from "bullmq";
import { createRedisConnection } from "../config/redis";

export const EMAIL_QUEUE_NAME = "email-queue";

export const emailQueue = new Queue(EMAIL_QUEUE_NAME, {
  connection: createRedisConnection(),
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 },
    removeOnComplete: { age: 3600 * 24 * 7, count: 5000 },
    removeOnFail: { age: 3600 * 24 * 30 },
  },
});

export interface EmailJobData {
  emailId: string;
  hourlyLimit: number;
}

/**
 * jobId = emailId gives us BullMQ-level dedup too: adding the same emailId
 * twice is a no-op if a job with that id already exists (waiting/delayed/
 * active), on top of the DB-level idempotency key.
 */
export async function enqueueEmailJob(params: {
  emailId: string;
  delayMs: number;
  hourlyLimit: number;
}) {
  const { emailId, delayMs, hourlyLimit } = params;
  return emailQueue.add(
    "send-email",
    { emailId, hourlyLimit } as EmailJobData,
    {
      jobId: emailId,
      delay: delayMs,
    }
  );
}