import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import {
  getEmailById,
  listScheduledEmails,
  listSentEmails,
  scheduleEmails,
} from "../services/email.service";
import { prisma } from "../config/prisma";
import { searchEmails } from "../services/elasticsearch.service";

export const schedule = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const result = await scheduleEmails({ userId, ...req.body });
  res.status(201).json(result);
});

export const getScheduled = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit } = req.query as unknown as { page: number; limit: number };
  const result = await listScheduledEmails(req.user!.id, page, limit);
  res.json(result);
});

export const getSent = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit } = req.query as unknown as { page: number; limit: number };
  const result = await listSentEmails(req.user!.id, page, limit);
  res.json(result);
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const email = await getEmailById(req.user!.id, req.params.id);
  res.json({ email });
});

export const search = asyncHandler(async (req: Request, res: Response) => {
  const { q, page, limit } = req.query as unknown as {
    q: string;
    page: number;
    limit: number;
  };
  const userId = req.user!.id;

  const esResult = await searchEmails(userId, q, page, limit);

  if (esResult) {
    const emails = await prisma.email.findMany({
      where: { id: { in: esResult.ids }, userId },
      include: { sender: { select: { email: true, name: true } } },
    });
    // Preserve ES relevance ordering.
    const order = new Map(esResult.ids.map((id, idx) => [id, idx]));
    emails.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    return res.json({ items: emails, total: esResult.total, page, limit, source: "elasticsearch" });
  }

  // Fallback if Elasticsearch is unavailable.
  const where = {
    userId,
    OR: [
      { subject: { contains: q, mode: "insensitive" as const } },
      { recipient: { contains: q, mode: "insensitive" as const } },
    ],
  };
  const [items, total] = await Promise.all([
    prisma.email.findMany({
      where,
      orderBy: { scheduledAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: { sender: { select: { email: true, name: true } } },
    }),
    prisma.email.count({ where }),
  ]);
  res.json({ items, total, page, limit, source: "postgres-fallback" });
});