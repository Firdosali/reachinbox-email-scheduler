import { prisma } from "../config/prisma";
import { redis } from "../config/redis";
import { logger } from "../utils/logger";

/**
 * Sends a Slack notification when a sender hits its hourly rate limit.
 * Deduplicated per (senderId, hour-window) so a burst of blocked emails in
 * the same rate-limit event only produces one Slack message.
 */
export async function notifyRateLimitReached(params: {
  userId: string;
  senderEmail: string;
  hourlyLimit: number;
}): Promise<void> {
  const { userId, senderEmail, hourlyLimit } = params;

  const connection = await prisma.slackConnection.findUnique({
    where: { userId },
  });

  if (!connection) {
    // Not connected — do nothing, do not crash, scheduling continues normally.
    return;
  }

  const hourBucket = new Date().toISOString().slice(0, 13); // YYYY-MM-DDTHH
  const dedupeKey = `slack-notified:${senderEmail}:${hourBucket}`;

  const firstNotification = await redis.set(dedupeKey, "1", "EX", 3600, "NX");
  if (!firstNotification) {
    // Already notified for this sender+hour.
    return;
  }

  try {
    const webhookUrl = connection.accessToken; // stores the incoming webhook URL
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text:
          `:warning: *Hourly send limit reached*\n` +
          `Sender: \`${senderEmail}\`\n` +
          `Limit: ${hourlyLimit}/hour\n` +
          `Remaining emails for this sender have been rescheduled into the next hour window.`,
      }),
    });

    if (!res.ok) {
      logger.warn("[slack] webhook responded with non-2xx", res.status);
    }
  } catch (err) {
    // Slack failures must never break email scheduling.
    logger.error("[slack] failed to send notification", err);
  }
}