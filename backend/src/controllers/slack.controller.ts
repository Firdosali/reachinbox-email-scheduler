import { Request, Response } from "express";
import crypto from "crypto";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../middleware/error.middleware";

export function connect(req: Request, res: Response) {
  if (!env.SLACK_CLIENT_ID) {
    throw new AppError("Slack is not configured on this server", 500);
  }
  const state = crypto.randomBytes(16).toString("hex");
  req.session.slackOAuthState = state;

  const params = new URLSearchParams({
    client_id: env.SLACK_CLIENT_ID,
    scope: "incoming-webhook",
    redirect_uri: env.SLACK_REDIRECT_URI,
    state,
  });

  res.redirect(`https://slack.com/oauth/v2/authorize?${params.toString()}`);
}

export const callback = asyncHandler(async (req: Request, res: Response) => {
  const { code, state } = req.query as { code?: string; state?: string };

  if (!state || state !== req.session.slackOAuthState) {
    throw new AppError("Invalid Slack OAuth state", 400);
  }
  req.session.slackOAuthState = undefined;

  if (!code) {
    throw new AppError("Missing Slack authorization code", 400);
  }

  const tokenRes = await fetch("https://slack.com/api/oauth.v2.access", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.SLACK_CLIENT_ID,
      client_secret: env.SLACK_CLIENT_SECRET,
      code,
      redirect_uri: env.SLACK_REDIRECT_URI,
    }),
  });

  const data = (await tokenRes.json()) as any;

  if (!data.ok) {
    throw new AppError(`Slack OAuth failed: ${data.error}`, 400);
  }

  await prisma.slackConnection.upsert({
    where: { userId: req.user!.id },
    update: {
      teamId: data.team?.id ?? null,
      channelId: data.incoming_webhook?.channel_id ?? null,
      accessToken: data.incoming_webhook?.url ?? data.access_token,
    },
    create: {
      userId: req.user!.id,
      teamId: data.team?.id ?? null,
      channelId: data.incoming_webhook?.channel_id ?? null,
      accessToken: data.incoming_webhook?.url ?? data.access_token,
    },
  });

  res.redirect(`${env.FRONTEND_URL}/?slack=connected`);
});

export const status = asyncHandler(async (req: Request, res: Response) => {
  const connection = await prisma.slackConnection.findUnique({
    where: { userId: req.user!.id },
  });
  res.json({
    connected: !!connection,
    teamId: connection?.teamId ?? null,
    channelId: connection?.channelId ?? null,
  });
});

export const disconnect = asyncHandler(async (req: Request, res: Response) => {
  await prisma.slackConnection.deleteMany({ where: { userId: req.user!.id } });
  res.json({ ok: true });
});