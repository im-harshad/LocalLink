import { Router } from 'express';
import {
  createBookingSchema,
  rescheduleBookingSchema,
  updateBookingStatusSchema,
} from '@locallink/shared';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { prisma } from '../../config/prisma.js';
import { ForbiddenError, NotFoundError } from '../../utils/errors.js';
import { param, parsePagination, sendCreated, sendPaginated, sendSuccess } from '../../utils/response.js';
import { createBooking, rescheduleBooking, transitionBookingStatus } from './bookings.service.js';

export const bookingsRouter = Router();

bookingsRouter.use(authenticate);

bookingsRouter.get('/', async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;

    const where: Record<string, unknown> = {};
    if (req.user!.role === 'CUSTOMER') {
      where.customerId = req.user!.id;
    } else if (req.user!.role === 'PROVIDER') {
      where.providerId = req.user!.providerId;
    }
    if (status) {
      where.status = status;
    }

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          service: { select: { id: true, title: true, priceType: true, durationMinutes: true } },
          address: true,
          customer: { select: { id: true, fullName: true, phone: true, avatarUrl: true } },
          provider: {
            select: {
              id: true,
              businessName: true,
              slug: true,
              city: true,
              locality: true,
              isVerified: true,
              user: { select: { id: true, fullName: true, phone: true } },
            },
          },
          review: { select: { id: true, rating: true } },
          conversation: { select: { id: true } },
        },
      }),
      prisma.booking.count({ where }),
    ]);

    return sendPaginated(res, bookings, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
});

bookingsRouter.get('/:id', async (req, res, next) => {
  try {
    const booking = await prisma.booking.findUnique({
      where: { id: param(req.params.id) },
      include: {
        service: { include: { category: true } },
        address: true,
        customer: { select: { id: true, fullName: true, phone: true, email: true, avatarUrl: true } },
        provider: {
          include: {
            user: { select: { id: true, fullName: true, phone: true, avatarUrl: true } },
          },
        },
        statusHistory: { orderBy: { createdAt: 'asc' } },
        review: true,
        conversation: { select: { id: true } },
      },
    });
    if (!booking) throw new NotFoundError('Booking not found');

    const isAllowed =
      req.user!.role === 'ADMIN' ||
      booking.customerId === req.user!.id ||
      booking.providerId === req.user!.providerId;

    if (!isAllowed) throw new ForbiddenError('Access denied');
    return sendSuccess(res, booking);
  } catch (err) {
    next(err);
  }
});

bookingsRouter.post(
  '/',
  authorize('CUSTOMER'),
  validateBody(createBookingSchema),
  async (req, res, next) => {
    try {
      const booking = await createBooking({
        customerId: req.user!.id,
        ...req.body,
      });
      return sendCreated(res, booking, 'Booking request created');
    } catch (err) {
      next(err);
    }
  },
);

bookingsRouter.patch(
  '/:id/status',
  validateBody(updateBookingStatusSchema),
  async (req, res, next) => {
    try {
      const updated = await transitionBookingStatus({
        bookingId: param(req.params.id),
        actorUserId: req.user!.id,
        actorRole: req.user!.role,
        actorProviderId: req.user!.providerId,
        toStatus: req.body.status,
        reason: req.body.reason,
      });
      return sendSuccess(res, updated, `Booking status updated to ${req.body.status}`);
    } catch (err) {
      next(err);
    }
  },
);

bookingsRouter.patch(
  '/:id/reschedule',
  validateBody(rescheduleBookingSchema),
  async (req, res, next) => {
    try {
      const updated = await rescheduleBooking({
        bookingId: param(req.params.id),
        actorUserId: req.user!.id,
        ...req.body,
      });
      return sendSuccess(res, updated, 'Booking rescheduled');
    } catch (err) {
      next(err);
    }
  },
);
