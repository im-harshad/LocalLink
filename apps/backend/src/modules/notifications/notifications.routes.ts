import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { prisma } from '../../config/prisma.js';
import { param, parsePagination, sendSuccess } from '../../utils/response.js';

export const notificationsRouter = Router();

notificationsRouter.use(authenticate);

notificationsRouter.get('/', async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const [items, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: req.user!.id },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.notification.count({ where: { userId: req.user!.id } }),
      prisma.notification.count({ where: { userId: req.user!.id, isRead: false } }),
    ]);

    return res.status(200).json({
      success: true,
      data: items,
      unreadCount,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
});

notificationsRouter.patch('/:id/read', async (req, res, next) => {
  try {
    const updated = await prisma.notification.updateMany({
      where: { id: param(req.params.id), userId: req.user!.id },
      data: { isRead: true, readAt: new Date() },
    });
    return sendSuccess(res, { updated: updated.count }, 'Notification marked as read');
  } catch (err) {
    next(err);
  }
});

notificationsRouter.patch('/read-all', async (req, res, next) => {
  try {
    const updated = await prisma.notification.updateMany({
      where: { userId: req.user!.id, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
    return sendSuccess(res, { updated: updated.count }, 'All notifications marked as read');
  } catch (err) {
    next(err);
  }
});
