import { prisma } from "../config/prisma";

export async function listSendersForUser(userId: string) {
  return prisma.sender.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      smtpHost: true,
      smtpPort: true,
      createdAt: true,
      // smtpUser / smtpPassword intentionally omitted from API responses
    },
  });
}

export async function createSenderForUser(
  userId: string,
  data: {
    name: string;
    email: string;
    smtpHost: string;
    smtpPort: number;
    smtpUser: string;
    smtpPassword: string;
  }
) {
  return prisma.sender.create({
    data: { ...data, userId },
    select: {
      id: true,
      name: true,
      email: true,
      smtpHost: true,
      smtpPort: true,
      createdAt: true,
    },
  });
}

export async function getSenderOwnedByUser(senderId: string, userId: string) {
  return prisma.sender.findFirst({ where: { id: senderId, userId } });
}