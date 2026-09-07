import crypto from "crypto";

export function buildIdempotencyKey(params: {
  userId: string;
  senderId: string;
  recipient: string;
  scheduledAtIso: string;
}): string {
  const raw = `${params.userId}:${params.senderId}:${params.recipient.toLowerCase()}:${params.scheduledAtIso}`;
  return crypto.createHash("sha256").update(raw).digest("hex");
}