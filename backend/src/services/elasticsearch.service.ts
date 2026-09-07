import { Email, Sender } from "@prisma/client";
import { esClient, EMAIL_INDEX } from "../config/elasticsearch";
import { logger } from "../utils/logger";

type EmailWithSender = Email & { sender: Pick<Sender, "email"> };

export async function indexEmail(email: EmailWithSender): Promise<void> {
  try {
    await esClient.index({
      index: EMAIL_INDEX,
      id: email.id,
      document: {
        id: email.id,
        userId: email.userId,
        senderId: email.senderId,
        sender: email.sender.email,
        recipient: email.recipient,
        subject: email.subject,
        status: email.status,
        scheduledAt: email.scheduledAt,
        sentAt: email.sentAt,
      },
    });
  } catch (err) {
    logger.error("[elasticsearch] indexEmail failed (continuing):", err);
  }
}

export async function updateEmailIndexStatus(
  id: string,
  fields: { status: string; sentAt?: Date | null; errorMessage?: string | null }
): Promise<void> {
  try {
    await esClient.update({
      index: EMAIL_INDEX,
      id,
      doc: fields,
      doc_as_upsert: true,
    });
  } catch (err) {
    logger.error("[elasticsearch] updateEmailIndexStatus failed (continuing):", err);
  }
}

export async function searchEmails(
  userId: string,
  q: string,
  page: number,
  limit: number
): Promise<{ ids: string[]; total: number } | null> {
  try {
    const result = await esClient.search({
      index: EMAIL_INDEX,
      from: (page - 1) * limit,
      size: limit,
      query: {
        bool: {
          filter: [{ term: { userId } }],
          must: [
            {
              multi_match: {
                query: q,
                fields: ["subject", "recipient", "sender"],
                fuzziness: "AUTO",
              },
            },
          ],
        },
      },
      sort: [{ scheduledAt: { order: "desc" } }],
    });

    const ids = result.hits.hits.map((h) => h._id as string);
    const total =
      typeof result.hits.total === "number"
        ? result.hits.total
        : result.hits.total?.value ?? ids.length;

    return { ids, total };
  } catch (err) {
    logger.error("[elasticsearch] search failed, caller should fall back:", err);
    return null;
  }
}