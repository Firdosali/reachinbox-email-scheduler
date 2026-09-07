import nodemailer from "nodemailer";
import { Sender } from "@prisma/client";

export interface SendMailParams {
  sender: Pick<Sender, "smtpHost" | "smtpPort" | "smtpUser" | "smtpPassword" | "email" | "name">;
  to: string;
  subject: string;
  html: string;
}

/**
 * Sending is isolated in this service (never called from controllers).
 * Transporters are built per-send from the Sender's own SMTP credentials
 * (an Ethereal test account per sender) rather than cached, since senders
 * are user-managed and can change.
 */
export async function sendMail(params: SendMailParams): Promise<{ messageId: string; previewUrl?: string }> {
  const { sender, to, subject, html } = params;

  const transporter = nodemailer.createTransport({
    host: sender.smtpHost,
    port: sender.smtpPort,
    secure: sender.smtpPort === 465,
    auth: {
      user: sender.smtpUser,
      pass: sender.smtpPassword,
    },
  });

  const info = await transporter.sendMail({
    from: `"${sender.name}" <${sender.email}>`,
    to,
    subject,
    html,
  });

  const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;

  return { messageId: info.messageId, previewUrl };
}