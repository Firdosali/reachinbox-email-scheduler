import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.string().default("5000"),
  FRONTEND_URL: z.string().default("http://localhost:5173"),

  DATABASE_URL: z.string(),

  REDIS_HOST: z.string().default("localhost"),
  REDIS_PORT: z.string().default("6379"),

  ELASTICSEARCH_URL: z.string().default("http://localhost:9200"),

  GOOGLE_CLIENT_ID: z.string().optional().default(""),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(""),
  GOOGLE_CALLBACK_URL: z
    .string()
    .default("http://localhost:5000/api/auth/google/callback"),

  SLACK_CLIENT_ID: z.string().optional().default(""),
  SLACK_CLIENT_SECRET: z.string().optional().default(""),
  SLACK_REDIRECT_URI: z
    .string()
    .default("http://localhost:5000/api/slack/callback"),

  WORKER_CONCURRENCY: z.string().default("5"),
  MIN_EMAIL_DELAY_MS: z.string().default("2000"),
  MAX_EMAILS_PER_HOUR_PER_SENDER: z.string().default("200"),

  SESSION_SECRET: z.string().default("dev-only-insecure-secret-change-me"),

  NODE_ENV: z.string().default("development"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error("Invalid environment configuration:", parsed.error.format());
  process.exit(1);
}

const raw = parsed.data;

export const env = {
  PORT: Number(raw.PORT),
  FRONTEND_URL: raw.FRONTEND_URL,

  DATABASE_URL: raw.DATABASE_URL,

  REDIS_HOST: raw.REDIS_HOST,
  REDIS_PORT: Number(raw.REDIS_PORT),

  ELASTICSEARCH_URL: raw.ELASTICSEARCH_URL,

  GOOGLE_CLIENT_ID: raw.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: raw.GOOGLE_CLIENT_SECRET,
  GOOGLE_CALLBACK_URL: raw.GOOGLE_CALLBACK_URL,

  SLACK_CLIENT_ID: raw.SLACK_CLIENT_ID,
  SLACK_CLIENT_SECRET: raw.SLACK_CLIENT_SECRET,
  SLACK_REDIRECT_URI: raw.SLACK_REDIRECT_URI,

  WORKER_CONCURRENCY: Number(raw.WORKER_CONCURRENCY),
  MIN_EMAIL_DELAY_MS: Number(raw.MIN_EMAIL_DELAY_MS),
  MAX_EMAILS_PER_HOUR_PER_SENDER: Number(raw.MAX_EMAILS_PER_HOUR_PER_SENDER),

  SESSION_SECRET: raw.SESSION_SECRET,

  IS_PRODUCTION: raw.NODE_ENV === "production",
};