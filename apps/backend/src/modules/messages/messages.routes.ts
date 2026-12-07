import { Router } from 'express';
import { z } from 'zod';
import { sendMessageSchema } from '@locallink/shared';
import { authenticate } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { prisma } from '../../config/prisma.js';
import { getIO, isUserOnline } from '../../socket/index.js';
import { createNotification } from '../notifications/notifications.service.js';
import { ForbiddenError, NotFoundError } from '../../utils/errors.js';
import { param, sendCreated, sendSuccess } from '../../utils/response.js';

export const messagesRouter = Router();

messagesRouter.use(authenticate);

messagesRouter.get('/conversations', async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const participations = await prisma.conversationParticipant.findMany({
      where: { userId },
      include: {
        conversation: {
          include: {
            booking: { select: { id: true, bookingReference: true, status: true } },
            participants: {
              include: {
                user: {
                  select: {
                    id: true,
                    fullName: true,
                    avatarUrl: true,
                    role: true,
                    providerProfile: { select: { id: true, businessName: true } },
                  },
                },
              },
            },
            messages: {
              orderBy: { createdAt: 'desc' },
              take: 1,
            },
          },
        },
      },
      orderBy: { conversation: { updatedAt: 'desc' } },
    });

    const data = await Promise.all(
      participations.map(async (p) => {
        const unreadCount = await prisma.message.count({
          where: {
            conversationId: p.conversationId,
            senderId: { not: userId },
            readAt: null,
          },
        });
        const other = p.conversation.participants.find((part) => part.userId !== userId)?.user ?? null;
        return {
          id: p.conversation.id,
          booking: p.conversation.booking,
          otherUser: other ? { ...other, online: isUserOnline(other.id) } : null,
          lastMessage: p.conversation.messages[0] ?? null,
          unreadCount,
          updatedAt: p.conversation.updatedAt,
        };
      }),
    );

    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
});

messagesRouter.post(
  '/conversations',
  validateBody(z.object({ recipientUserId: z.string().min(1), bookingId: z.string().optional() })),
  async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const { recipientUserId, bookingId } = req.body as {
        recipientUserId: string;
        bookingId?: string;
      };

      const recipient = await prisma.user.findUnique({ where: { id: recipientUserId } });
      if (!recipient) throw new NotFoundError('Recipient user not found');

      if (bookingId) {
        const existingByBooking = await prisma.conversation.findUnique({ where: { bookingId } });
        if (existingByBooking) return sendSuccess(res, existingByBooking);
      }

      const existingDirect = await prisma.conversation.findFirst({
        where: {
          bookingId: null,
          AND: [
            { participants: { some: { userId } } },
            { participants: { some: { userId: recipientUserId } } },
          ],
        },
      });
      if (existingDirect) return sendSuccess(res, existingDirect);

      const created = await prisma.conversation.create({
        data: {
          bookingId: bookingId ?? null,
          participants: {
            create: [{ userId }, { userId: recipientUserId }],
          },
        },
      });
      return sendCreated(res, created, 'Conversation started');
    } catch (err) {
      next(err);
    }
  },
);

messagesRouter.get('/conversations/:id', async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const conversationId = param(req.params.id);
    const participant = await prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
    });
    if (!participant) throw new ForbiddenError('You are not a participant in this conversation');

    await prisma.message.updateMany({
      where: {
        conversationId,
        senderId: { not: userId },
        readAt: null,
      },
      data: { readAt: new Date() },
    });

    const messages = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
      include: {
        sender: { select: { id: true, fullName: true, avatarUrl: true, role: true } },
      },
    });

    return sendSuccess(res, messages);
  } catch (err) {
    next(err);
  }
});

messagesRouter.post('/', validateBody(sendMessageSchema), async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const { conversationId, content } = req.body as { conversationId: string; content: string };

    const participants = await prisma.conversationParticipant.findMany({
      where: { conversationId },
    });
    const isParticipant = participants.some((p) => p.userId === userId);
    if (!isParticipant) throw new ForbiddenError('Not authorized to message in this conversation');

    const message = await prisma.$transaction(async (tx) => {
      const msg = await tx.message.create({
        data: {
          conversationId,
          senderId: userId,
          content,
        },
        include: {
          sender: { select: { id: true, fullName: true, avatarUrl: true, role: true } },
        },
      });
      await tx.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      });
      return msg;
    });

    const io = getIO();
    if (io) {
      io.to(`conv:${conversationId}`).emit('message:new', message);
    }

    const others = participants.filter((p) => p.userId !== userId);
    await Promise.all(
      others.map(async (other) => {
        if (io) {
          io.to(`user:${other.userId}`).emit('message:new', message);
        }
        await createNotification({
          userId: other.userId,
          type: 'NEW_MESSAGE',
          title: `New message from ${req.user!.fullName}`,
          body: content.slice(0, 120),
          linkUrl: req.user!.role === 'CUSTOMER' ? '/provider/messages' : '/customer/messages',
        });
      }),
    );

    return sendCreated(res, message, 'Message sent');
  } catch (err) {
    next(err);
  }
});
