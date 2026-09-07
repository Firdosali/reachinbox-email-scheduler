import { redis } from "../config/redis";

/**
 * Hourly, per-sender rate limiting using an atomic Redis INCR + EXPIRE.
 * Key incorporates sender + the current UTC hour window, e.g.
 *   rate-limit:{senderId}:2026-09-07-14
 *
 * This is safe across many worker processes/instances: INCR is atomic in
 * Redis, so two workers racing to send the "last" allowed email in a window
 * can never both succeed past the limit.
 */
function hourWindowKey(senderId: string, date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  const h = String(date.getUTCHours()).padStart(2, "0");
  return `rate-limit:${senderId}:${y}-${m}-${d}-${h}`;
}

export function getNextHourWindowStart(from: Date = new Date()): Date {
  const next = new Date(from);
  next.setUTCMinutes(0, 0, 0);
  next.setUTCHours(next.getUTCHours() + 1);
  return next;
}

export async function tryConsumeHourlySlot(
  senderId: string,
  hourlyLimit: number
): Promise<{ allowed: boolean }> {
  const key = hourWindowKey(senderId, new Date());
  const count = await redis.incr(key);
  if (count === 1) {
    // First increment in this window — set TTL slightly over an hour so
    // the counter self-expires even if something goes wrong.
    await redis.expire(key, 3660);
  }
  if (count > hourlyLimit) {
    // Release the slot we just (over-)consumed so the counter reflects
    // actual sends, not attempted-but-rejected sends.
    await redis.decr(key);
    return { allowed: false };
  }
  return { allowed: true };
}

/**
 * Redis-backed minimum-delay coordination between sends for a given sender.
 * Uses a single atomic Lua script so concurrent workers can't both decide
 * "it's my turn" for the same sender at the same time (which a plain
 * GET-then-SET from application code would allow via a race condition).
 *
 * Returns 0 if the caller may send now (and reserves the slot), or the
 * number of milliseconds the caller must wait otherwise.
 */
const RESERVE_SLOT_LUA = `
local key = KEYS[1]
local minDelay = tonumber(ARGV[1])
local now = tonumber(ARGV[2])
local last = tonumber(redis.call('GET', key) or '0')
local nextAllowed = last + minDelay
if now >= nextAllowed then
  redis.call('SET', key, now, 'PX', 3600000)
  return 0
else
  return nextAllowed - now
end
`;

export async function reserveSendSlot(
  senderId: string,
  minDelayMs: number
): Promise<number> {
  const key = `sender-delay:${senderId}`;
  const now = Date.now();
  const wait = await redis.eval(
    RESERVE_SLOT_LUA,
    1,
    key,
    minDelayMs,
    now
  );
  return Number(wait);
}