import { prisma } from '../../config/prisma.js';
import { getIO } from '../../socket/index.js';

export interface CreateNotificationInput {
  userId: string;
  type: string;
  title: string;
  body: string;
  linkUrl?: string;
}

export async function createNotification(input: CreateNotificationInput) {
  const notification = await prisma.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      linkUrl: input.linkUrl,
    },
  });

  const io = getIO();
  if (io) {
    io.to(`user:${input.userId}`).emit('notification:new', notification);
  }

  return notification;
}
