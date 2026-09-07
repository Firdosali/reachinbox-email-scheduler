import { DelayedError, Job, Worker } from "bullmq";
import { createRedisConnection } from "../config/redis";
import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { EMAIL_QUEUE_NAME, EmailJobData } from "./email.queue";
import { sendMail } from "../services/mail.service";
import {
  getNextHourWindowStart,
  reserveSendSlot,
  tryConsumeHourlySlot,
} from "../services/rateLimit.service";
import { notifyRateLimitReached } from "../services/slack.service";
import { updateEmailIndexStatus } from "../services/elasticsearch.service";
import { EmailStatus } from "@prisma/client";
import { logger } from "../utils/logger";

async function revertToScheduled(emailId: string) {
  await prisma.email.updateMany({
    where: { id: emailId, status: EmailStatus.PROCESSING },
    data: { status: EmailStatus.SCHEDULED },
  });
}

async function processEmailJob(job: Job<EmailJobData>, token?: string) {
  const { emailId, hourlyLimit } = job.data;

  const email = await prisma.email.findUnique({
    where: { id: emailId },
    include: { sender: true },
  });

  if (!email) {
    logger.warn(`[worker] email ${emailId} no longer exists, skipping`);
    return;
  }

  // Idempotency guard: never send an already-sent email, even on job retry.
  if (email.status === EmailStatus.SENT) {
    return;
  }

  // Atomic claim: only one worker can move this email into PROCESSING.
  const claim = await prisma.email.updateMany({
    where: {
      id: emailId,
      status: { in: [EmailStatus.SCHEDULED, EmailStatus.FAILED] },
    },
    data: { status: EmailStatus.PROCESSING, attempts: { increment: 1 } },
  });

  if (claim.count === 0) {
    // Another worker already claimed it (or it's already SENT/PROCESSING).
    return;
  }

  // --- Minimum delay between sends (per sender), Redis-coordinated ---
  const waitMs = await reserveSendSlot(email.senderId, env.MIN_EMAIL_DELAY_MS);
  if (waitMs > 0) {
    await revertToScheduled(emailId);
    await job.moveToDelayed(Date.now() + waitMs, token);
    throw new DelayedError();
  }

  // --- Hourly rate limit (per sender), Redis-coordinated ---
  const { allowed } = await tryConsumeHourlySlot(email.senderId, hourlyLimit);
  if (!allowed) {
    await revertToScheduled(emailId);
    await notifyRateLimitReached({
      userId: email.userId,
      senderEmail: email.sender.email,
      hourlyLimit,
    });
    const nextWindow = getNextHourWindowStart();
    await job.moveToDelayed(nextWindow.getTime(), token);
    throw new DelayedError();
  }

  // --- Actually send ---
  try {
    await sendMail({
      sender: email.sender,
      to: email.recipient,
      subject: email.subject,
      html: email.body,
    });

    const sentAt = new Date();
    await prisma.email.update({
      where: { id: emailId },
      data: { status: EmailStatus.SENT, sentAt, errorMessage: null },
    });
    await updateEmailIndexStatus(emailId, { status: EmailStatus.SENT, sentAt });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown send error";
    await prisma.email.update({
      where: { id: emailId },
      data: { status: EmailStatus.FAILED, errorMessage: message },
    });
    await updateEmailIndexStatus(emailId, {
      status: EmailStatus.FAILED,
      errorMessage: message,
    });
    // Rethrow so BullMQ applies its configured retry/backoff policy.
    throw err;
  }
}

export const emailWorker = new Worker<EmailJobData>(
  EMAIL_QUEUE_NAME,
  processEmailJob,
  {
    connection: createRedisConnection(),
    concurrency: env.WORKER_CONCURRENCY,
  }
);

emailWorker.on("completed", (job) => {
  logger.info(`[worker] job ${job.id} completed`);
});

emailWorker.on("failed", (job, err) => {
  if (err instanceof DelayedError) return; // expected control-flow, not a real failure
  logger.error(`[worker] job ${job?.id} failed:`, err.message);
});