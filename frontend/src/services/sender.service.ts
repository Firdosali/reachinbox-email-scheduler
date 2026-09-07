import { api } from "./api";
import type { Sender } from "../types";

export async function getSenders() {
  const res = await api.get<{ senders: Sender[] }>("/senders");
  return res.data.senders;
}

export async function createSender(payload: {
  name: string;
  email: string;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPassword: string;
}) {
  const res = await api.post<{ sender: Sender }>("/senders", payload);
  return res.data.sender;
}