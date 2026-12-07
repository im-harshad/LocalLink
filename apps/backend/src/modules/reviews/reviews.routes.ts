import { Router } from 'express';
import { z } from 'zod';
import { createReviewSchema } from '@locallink/shared';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { prisma } from '../../config/prisma.js';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../../utils/errors.js';
import { param, sendCreated, sendSuccess } from '../../utils/response.js';

export const reviewsRouter = Router();

reviewsRouter.use(authenticate);

reviewsRouter.get('/mine', authorize('CUSTOMER'), async (req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { customerId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      include: {
        provider: { select: { id: true, businessName: true, slug: true } },
        booking: { select: { id: true, bookingReference: true, service: { select: { title: true } } } },
      },
    });
    return sendSuccess(res, reviews);
  } catch (err) {
    next(err);
  }
});

reviewsRouter.get('/provider', authorize('PROVIDER'), async (req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { providerId: req.user!.providerId!, isRemoved: false },
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { id: true, fullName: true, avatarUrl: true } },
        booking: { select: { id: true, bookingReference: true, service: { select: { title: true } } } },
      },
    });
    return sendSuccess(res, reviews);
  } catch (err) {
    next(err);
  }
});

reviewsRouter.post(
  '/',
  authorize('CUSTOMER'),
  validateBody(createReviewSchema),
  async (req, res, next) => {
    try {
      const booking = await prisma.booking.findUnique({
        where: { id: req.body.bookingId },
        include: { review: true },
      });

      if (!booking) throw new NotFoundError('Booking not found');
      if (booking.customerId !== req.user!.id) {
        throw new ForbiddenError('You can only review your own bookings');
      }
      if (booking.status !== 'COMPLETED') {
        throw new BadRequestError('Only completed bookings can be reviewed');
      }
      if (booking.review) {
        throw new ConflictError('A review has already been submitted for this booking');
      }

      const review = await prisma.$transaction(async (tx) => {
        const created = await tx.review.create({
          data: {
            bookingId: booking.id,
            customerId: req.user!.id,
            providerId: booking.providerId,
            rating: req.body.rating,
            comment: req.body.comment,
          },
        });

        const agg = await tx.review.aggregate({
          where: { providerId: booking.providerId, isRemoved: false },
          _avg: { rating: true },
          _count: { id: true },
        });

        await tx.providerProfile.update({
          where: { id: booking.providerId },
          data: {
            averageRating: Number((agg._avg.rating ?? 0).toFixed(2)),
            totalReviews: agg._count.id,
          },
        });

        return created;
      });

      return sendCreated(res, review, 'Thank you for your review');
    } catch (err) {
      next(err);
    }
  },
);

reviewsRouter.post(
  '/:id/report',
  validateBody(z.object({ reason: z.string().trim().min(5).max(500) })),
  async (req, res, next) => {
    try {
      const review = await prisma.review.findUnique({ where: { id: param(req.params.id) } });
      if (!review) throw new NotFoundError('Review not found');

      const report = await prisma.reviewReport.create({
        data: {
          reviewId: review.id,
          reporterId: req.user!.id,
          reason: req.body.reason,
        },
      });
      return sendCreated(res, report, 'Review reported for moderation');
    } catch (err) {
      next(err);
    }
  },
);
