import { prisma } from "../config/prisma";
import { AppError } from "../middleware/error.middleware";
import { buildIdempotencyKey } from "../utils/idempotency";
import { enqueueEmailJob } from "../queues/email.queue";
import { indexEmail } from "./elasticsearch.service";
import { getSenderOwnedByUser } from "./sender.service";
import { EmailStatus } from "@prisma/client";

export interface ScheduleEmailsInput {
  userId: string;
  subject: string;
  body: string;
  senderId: string;
  recipients: string[];
  scheduledAt: string; // ISO
  delayBetweenEmails: number;
  hourlyLimit: number;
}

export async function scheduleEmails(input: ScheduleEmailsInput) {
  const sender = await getSenderOwnedByUser(input.senderId, input.userId);
  if (!sender) {
    throw new AppError("Sender not found or not owned by user", 404);
  }

  const uniqueRecipients = Array.from(
    new Set(input.recipients.map((r) => r.trim().toLowerCase()))
  ).filter(Boolean);

  const baseTime = new Date(input.scheduledAt).getTime();
  if (Number.isNaN(baseTime)) {
    throw new AppError("Invalid scheduledAt", 422);
  }

  const created: { id: string; recipient: string; scheduledAt: Date }[] = [];

  for (let i = 0; i < uniqueRecipients.length; i++) {
    const recipient = uniqueRecipients[i];
    const scheduledAt = new Date(baseTime + i * input.delayBetweenEmails);
    const idempotencyKey = buildIdempotencyKey({
      userId: input.userId,
      senderId: input.senderId,
      recipient,
      scheduledAtIso: scheduledAt.toISOString(),
    });

    // Idempotent create: re-submitting the exact same schedule request
    // (same user/sender/recipient/time) will not create duplicate rows.
    const email = await prisma.email.upsert({
      where: { idempotencyKey },
      update: {},
      create: {
        idempotencyKey,
        userId: input.userId,
        senderId: input.senderId,
        recipient,
        subject: input.subject,
        body: input.body,
        scheduledAt,
        status: EmailStatus.SCHEDULED,
      },
      include: { sender: { select: { email: true } } },
    });

    const delayMs = Math.max(0, scheduledAt.getTime() - Date.now());

    await enqueueEmailJob({
      emailId: email.id,
      delayMs,
      hourlyLimit: input.hourlyLimit,
    });

    // Best-effort search indexing — never blocks scheduling.
    void indexEmail(email);

    created.push({ id: email.id, recipient, scheduledAt });
  }

  return {
    scheduledCount: created.length,
    emails: created,
  };
}

export async function listScheduledEmails(userId: string, page: number, limit: number) {
  const where = {
    userId,
    status: { in: [EmailStatus.SCHEDULED, EmailStatus.PROCESSING] as EmailStatus[] },
  };
  const [items, total] = await Promise.all([
    prisma.email.findMany({
      where,
      orderBy: { scheduledAt: "asc" },
      skip: (page - 1) * limit,
      take: limit,
      include: { sender: { select: { email: true, name: true } } },
    }),
    prisma.email.count({ where }),
  ]);
  return { items, total, page, limit };
}

export async function listSentEmails(userId: string, page: number, limit: number) {
  const where = {
    userId,
    status: { in: [EmailStatus.SENT, EmailStatus.FAILED] as EmailStatus[] },
  };
  const [items, total] = await Promise.all([
    prisma.email.findMany({
      where,
      orderBy: [{ sentAt: "desc" }, { updatedAt: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
      include: { sender: { select: { email: true, name: true } } },
    }),
    prisma.email.count({ where }),
  ]);
  return { items, total, page, limit };
}

export async function getEmailById(userId: string, id: string) {
  const email = await prisma.email.findFirst({
    where: { id, userId },
    include: { sender: { select: { email: true, name: true } } },
  });
  if (!email) throw new AppError("Email not found", 404);
  return email;
}