import { z } from "zod";

export const scheduleEmailSchema = z.object({
  subject: z.string().min(1, "Subject is required").max(500),
  body: z.string().min(1, "Body is required"),
  senderId: z.string().uuid(),
  recipients: z
    .array(z.string().email())
    .min(1, "At least one recipient is required")
    .max(10000, "Too many recipients in a single batch"),
  scheduledAt: z.string().datetime({ message: "scheduledAt must be an ISO datetime" }),
  delayBetweenEmails: z.number().int().min(0).max(60 * 60 * 1000).default(2000),
  hourlyLimit: z.number().int().min(1).max(100000).default(200),
});

export const listEmailsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export const searchQuerySchema = z.object({
  q: z.string().min(1),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export const createSenderSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email(),
  smtpHost: z.string().min(1),
  smtpPort: z.number().int().min(1).max(65535),
  smtpUser: z.string().min(1),
  smtpPassword: z.string().min(1),
});