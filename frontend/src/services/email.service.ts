import { api } from "./api";
import type {
  EmailRecord,
  Paginated,
  ScheduleEmailPayload,
} from "../types";

export async function scheduleEmails(payload: ScheduleEmailPayload) {
  const res = await api.post("/emails/schedule", payload);
  return res.data as { scheduledCount: number };
}

export async function getScheduledEmails(page = 1, limit = 25) {
  const res = await api.get<Paginated<EmailRecord>>("/emails/scheduled", {
    params: { page, limit },
  });
  return res.data;
}

export async function getSentEmails(page = 1, limit = 25) {
  const res = await api.get<Paginated<EmailRecord>>("/emails/sent", {
    params: { page, limit },
  });
  return res.data;
}

export async function searchEmails(q: string, page = 1, limit = 25) {
  const res = await api.get<Paginated<EmailRecord>>("/emails/search", {
    params: { q, page, limit },
  });
  return res.data;
}