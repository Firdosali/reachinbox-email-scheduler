import { Client } from "@elastic/elasticsearch";
import { env } from "./env";

export const esClient = new Client({ node: env.ELASTICSEARCH_URL });

export const EMAIL_INDEX = "emails";

export async function ensureEmailIndex(): Promise<void> {
  try {
    const exists = await esClient.indices.exists({ index: EMAIL_INDEX });
    if (!exists) {
      await esClient.indices.create({
        index: EMAIL_INDEX,
        mappings: {
          properties: {
            id: { type: "keyword" },
            userId: { type: "keyword" },
            senderId: { type: "keyword" },
            sender: { type: "text" },
            recipient: { type: "text" },
            subject: { type: "text" },
            status: { type: "keyword" },
            scheduledAt: { type: "date" },
            sentAt: { type: "date" },
          },
        },
      });
      // eslint-disable-next-line no-console
      console.log(`[elasticsearch] created index "${EMAIL_INDEX}"`);
    }
  } catch (err) {
    // Non-fatal: search/indexing degrade gracefully elsewhere.
    // eslint-disable-next-line no-console
    console.error("[elasticsearch] failed to ensure index (continuing):", err);
  }
}