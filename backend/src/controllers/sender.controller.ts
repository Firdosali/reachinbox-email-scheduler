import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { createSenderForUser, listSendersForUser } from "../services/sender.service";

export const listSenders = asyncHandler(async (req: Request, res: Response) => {
  const senders = await listSendersForUser(req.user!.id);
  res.json({ senders });
});

export const createSender = asyncHandler(async (req: Request, res: Response) => {
  const sender = await createSenderForUser(req.user!.id, req.body);
  res.status(201).json({ sender });
});