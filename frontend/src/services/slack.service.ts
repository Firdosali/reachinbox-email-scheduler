import { api } from "./api";

export interface SlackStatus {
  connected: boolean;
  teamId: string | null;
  channelId: string | null;
}

export async function getSlackStatus() {
  const res = await api.get<SlackStatus>("/slack/status");
  return res.data;
}

export function slackConnectUrl(): string {
  const base = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api";
  return `${base}/slack/connect`;
}

export async function disconnectSlack() {
  await api.post("/slack/disconnect");
}