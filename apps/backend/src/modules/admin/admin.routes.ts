import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import {
  createCouponSchema,
  subscriptionPlanSchema,
  suspendAccountSchema,
  updateComplaintAdminSchema,
  verifyProviderDecisionSchema,
} from '@locallink/shared';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { prisma } from '../../config/prisma.js';
import { readPrivateDocument } from '../../adapters/storage/storage.adapter.js';
import { emailService } from '../../adapters/email/email.adapter.js';
import { createNotification } from '../notifications/notifications.service.js';
import { BadRequestError, NotFoundError } from '../../utils/errors.js';
import { param, parsePagination, sendCreated, sendPaginated, sendSuccess } from '../../utils/response.js';

export const adminRouter = Router();

adminRouter.use(authenticate, authorize('ADMIN'));

async function logAdminAction(
  adminId: string,
  action: string,
  entityType: string,
  entityId: string,
  details?: Record<string, unknown>,
  ipAddress?: string,
) {
  await prisma.adminAuditLog.create({
    data: {
      adminId,
      action,
      entityType,
      entityId,
      details: details ? JSON.stringify(details) : undefined,
      ipAddress: ipAddress?.slice(0, 64),
    },
  });
}

// A. Admin Dashboard
adminRouter.get('/dashboard', async (_req, res, next) => {
  try {
    const [
      totalCustomers,
      totalProviders,
      verifiedProviders,
      pendingVerifications,
      activeSubscriptions,
      expiredSubscriptions,
      totalBookings,
      pendingComplaints,
      reportedReviews,
      suspendedAccounts,
      subRevenueAgg,
      featuredRevenueAgg,
      recentApplications,
      recentComplaints,
      planGroups,
      recentUsers,
      recentPayments,
      recentBookings,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'CUSTOMER', deletedAt: null } }),
      prisma.providerProfile.count({ where: { deletedAt: null } }),
      prisma.providerProfile.count({ where: { isVerified: true, deletedAt: null } }),
      prisma.providerVerification.count({ where: { status: { in: ['PENDING', 'INFO_REQUESTED'] } } }),
      prisma.subscription.count({ where: { status: 'ACTIVE' } }),
      prisma.subscription.count({ where: { status: 'EXPIRED' } }),
      prisma.booking.count(),
      prisma.complaint.count({ where: { status: { in: ['OPEN', 'UNDER_REVIEW'] } } }),
      prisma.reviewReport.count({ where: { status: 'OPEN' } }),
      prisma.user.count({ where: { accountStatus: { in: ['RESTRICTED', 'SUSPENDED', 'DEACTIVATED'] } } }),
      prisma.payment.aggregate({
        where: { purpose: 'SUBSCRIPTION', status: 'CAPTURED' },
        _sum: { finalAmountInr: true },
      }),
      prisma.payment.aggregate({
        where: { purpose: 'FEATURED_LISTING', status: 'CAPTURED' },
        _sum: { finalAmountInr: true },
      }),
      prisma.providerVerification.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          provider: {
            select: { id: true, businessName: true, city: true, locality: true, primaryCategory: true },
          },
        },
      }),
      prisma.complaint.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { filedBy: { select: { fullName: true, role: true } } },
      }),
      prisma.subscription.groupBy({
        by: ['planId'],
        where: { status: 'ACTIVE' },
        _count: { id: true },
      }),
      prisma.user.findMany({
        where: { deletedAt: null },
        select: { role: true, createdAt: true },
      }),
      prisma.payment.findMany({
        where: { status: 'CAPTURED' },
        select: { finalAmountInr: true, createdAt: true },
      }),
      prisma.booking.findMany({
        select: { createdAt: true, status: true },
      }),
    ]);

    const plans = await prisma.subscriptionPlan.findMany();
    const planMap = new Map(plans.map((p) => [p.id, p.name]));
    const planDistribution = planGroups.map((g) => ({
      name: planMap.get(g.planId) ?? 'Unknown',
      count: g._count.id,
    }));

    // Group last 6 months trends from real records
    const months: Array<{
      month: string;
      customers: number;
      providers: number;
      bookings: number;
      revenue: number;
    }> = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = d.toLocaleString('en-IN', { month: 'short', year: '2-digit' });
      const y = d.getFullYear();
      const m = d.getMonth();

      months.push({
        month: label,
        customers: recentUsers.filter(
          (u) => u.role === 'CUSTOMER' && u.createdAt.getFullYear() === y && u.createdAt.getMonth() === m,
        ).length,
        providers: recentUsers.filter(
          (u) => u.role === 'PROVIDER' && u.createdAt.getFullYear() === y && u.createdAt.getMonth() === m,
        ).length,
        bookings: recentBookings.filter(
          (b) => b.createdAt.getFullYear() === y && b.createdAt.getMonth() === m,
        ).length,
        revenue: recentPayments
          .filter((p) => p.createdAt.getFullYear() === y && p.createdAt.getMonth() === m)
          .reduce((acc, p) => acc + Number(p.finalAmountInr), 0),
      });
    }

    return sendSuccess(res, {
      stats: {
        totalCustomers,
        totalProviders,
        verifiedProviders,
        pendingVerifications,
        activeSubscriptions,
        expiredSubscriptions,
        totalBookings,
        subscriptionRevenueInr: Number(subRevenueAgg._sum.finalAmountInr ?? 0),
        featuredRevenueInr: Number(featuredRevenueAgg._sum.finalAmountInr ?? 0),
        pendingComplaints,
        reportedReviews,
        suspendedAccounts,
      },
      charts: {
        monthlyTrends: months,
        planDistribution,
      },
      recentApplications,
      recentComplaints,
    });
  } catch (err) {
    next(err);
  }
});

// Providers directory for Admin
adminRouter.get('/providers', async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const where: Record<string, unknown> = { deletedAt: null };
    if (q) {
      where.OR = [{ businessName: { contains: q } }, { city: { contains: q } }];
    }

    const [providers, total] = await Promise.all([
      prisma.providerProfile.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          primaryCategory: true,
          user: { select: { id: true, fullName: true, email: true, phone: true, accountStatus: true } },
          subscriptions: {
            where: { status: 'ACTIVE' },
            take: 1,
            include: { plan: { select: { name: true, code: true } } },
          },
        },
      }),
      prisma.providerProfile.count({ where }),
    ]);

    return sendPaginated(res, providers, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
});

// B. Provider Verification
adminRouter.get('/verifications', async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const verifications = await prisma.providerVerification.findMany({
      where: status ? { status: status as never } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        documents: true,
        provider: {
          include: {
            primaryCategory: true,
            user: { select: { id: true, fullName: true, email: true, phone: true } },
          },
        },
      },
    });
    return sendSuccess(res, verifications);
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/verifications/:id/documents/:docId', async (req, res, next) => {
  try {
    const doc = await prisma.verificationDocument.findFirst({
      where: { id: param(req.params.docId), verificationId: param(req.params.id) },
    });
    if (!doc) throw new NotFoundError('Verification document not found');

    const buffer = await readPrivateDocument(doc.storageKey);
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${doc.originalName}"`);
    return res.send(buffer);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch(
  '/verifications/:id/decision',
  validateBody(verifyProviderDecisionSchema),
  async (req, res, next) => {
    try {
      const { status, feedback } = req.body as {
        status: 'APPROVED' | 'REJECTED' | 'INFO_REQUESTED' | 'PENDING' | 'UNSUBMITTED';
        feedback?: string;
      };
      if ((status === 'REJECTED' || status === 'INFO_REQUESTED') && !feedback?.trim()) {
        throw new BadRequestError('Feedback reason is mandatory when rejecting or requesting info');
      }

      const verification = await prisma.providerVerification.findUnique({
        where: { id: param(req.params.id) },
        include: { provider: { include: { user: true } } },
      });
      if (!verification) throw new NotFoundError('Verification application not found');

      const now = new Date();
      const updated = await prisma.$transaction(async (tx) => {
        const ver = await tx.providerVerification.update({
          where: { id: verification.id },
          data: {
            status,
            feedback,
            adminId: req.user!.id,
            reviewedAt: now,
          },
        });

        await tx.providerProfile.update({
          where: { id: verification.providerId },
          data: {
            verificationStatus: status,
            isVerified: status === 'APPROVED',
            verifiedAt: status === 'APPROVED' ? now : null,
          },
        });

        return ver;
      });

      await logAdminAction(
        req.user!.id,
        `VERIFICATION_${status}`,
        'ProviderVerification',
        verification.id,
        { providerId: verification.providerId, feedback },
        req.ip,
      );

      const providerUser = verification.provider.user;
      await createNotification({
        userId: providerUser.id,
        type: `VERIFICATION_${status}`,
        title: `Verification ${status}`,
        body:
          status === 'APPROVED'
            ? 'Congratulations! Your provider profile is now verified.'
            : `Verification status updated to ${status}: ${feedback ?? ''}`,
        linkUrl: '/provider/verification',
      });

      if (status === 'APPROVED') {
        await emailService.sendProviderVerificationApproved(
          providerUser.email,
          verification.provider.businessName,
        );
      } else if (status === 'REJECTED' || status === 'INFO_REQUESTED') {
        await emailService.sendProviderVerificationRejected(
          providerUser.email,
          verification.provider.businessName,
          feedback ?? '',
        );
      }

      return sendSuccess(res, updated, `Verification updated to ${status}`);
    } catch (err) {
      next(err);
    }
  },
);

// C. Subscription & Plan Management
adminRouter.get('/plans', async (_req, res, next) => {
  try {
    const plans = await prisma.subscriptionPlan.findMany({ orderBy: { monthlyPriceInr: 'asc' } });
    return sendSuccess(res, plans);
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/plans', validateBody(subscriptionPlanSchema), async (req, res, next) => {
  try {
    const plan = await prisma.subscriptionPlan.create({
      data: { ...req.body, features: JSON.stringify(req.body.features) },
    });
    await logAdminAction(req.user!.id, 'CREATE_PLAN', 'SubscriptionPlan', plan.id, { code: plan.code }, req.ip);
    return sendCreated(res, plan, 'Subscription plan created');
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/plans/:id', validateBody(subscriptionPlanSchema.partial()), async (req, res, next) => {
  try {
    const plan = await prisma.subscriptionPlan.update({
      where: { id: param(req.params.id) },
      data: {
        ...req.body,
        ...(req.body.features ? { features: JSON.stringify(req.body.features) } : {}),
      },
    });
    await logAdminAction(req.user!.id, 'UPDATE_PLAN', 'SubscriptionPlan', plan.id, { code: plan.code }, req.ip);
    return sendSuccess(res, plan, 'Subscription plan updated');
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/subscriptions', async (_req, res, next) => {
  try {
    const subscriptions = await prisma.subscription.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        plan: true,
        provider: {
          select: {
            id: true,
            businessName: true,
            city: true,
            user: { select: { email: true, fullName: true } },
          },
        },
        payments: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });
    return sendSuccess(res, subscriptions);
  } catch (err) {
    next(err);
  }
});

adminRouter.post(
  '/payments/:id/refund',
  validateBody(z.object({ reason: z.string().trim().min(5).max(500) })),
  async (req, res, next) => {
    try {
      const payment = await prisma.payment.findUnique({ where: { id: param(req.params.id) } });
      if (!payment || payment.status !== 'CAPTURED') {
        throw new BadRequestError('Only captured payments can be refunded');
      }

      const refund = await prisma.$transaction(async (tx) => {
        const r = await tx.refund.create({
          data: {
            paymentId: payment.id,
            amountInr: payment.finalAmountInr,
            reason: req.body.reason,
            gatewayRefundId: `rfnd_${crypto.randomBytes(8).toString('hex')}`,
            processedBy: req.user!.id,
          },
        });
        await tx.payment.update({
          where: { id: payment.id },
          data: { status: 'REFUNDED' },
        });
        return r;
      });

      await logAdminAction(req.user!.id, 'PROCESS_REFUND', 'Payment', payment.id, { reason: req.body.reason }, req.ip);
      return sendCreated(res, refund, 'Refund recorded');
    } catch (err) {
      next(err);
    }
  },
);

// D. Complaints & Reports
adminRouter.get('/complaints', async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const complaints = await prisma.complaint.findMany({
      where: status ? { status: status as never } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        filedBy: { select: { id: true, fullName: true, email: true, role: true } },
        reportedUser: { select: { id: true, fullName: true, email: true, role: true } },
        booking: { select: { id: true, bookingReference: true, status: true } },
        notes: {
          orderBy: { createdAt: 'asc' },
          include: { author: { select: { fullName: true } } },
        },
      },
    });
    return sendSuccess(res, complaints);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch(
  '/complaints/:id',
  validateBody(updateComplaintAdminSchema),
  async (req, res, next) => {
    try {
      const complaint = await prisma.complaint.findUnique({ where: { id: param(req.params.id) } });
      if (!complaint) throw new NotFoundError('Complaint not found');

      const updated = await prisma.$transaction(async (tx) => {
        const c = await tx.complaint.update({
          where: { id: complaint.id },
          data: {
            status: req.body.status,
            ...(req.body.resolutionSummary ? { resolutionSummary: req.body.resolutionSummary } : {}),
          },
        });
        await tx.complaintNote.create({
          data: {
            complaintId: complaint.id,
            authorId: req.user!.id,
            note: req.body.note,
            isInternal: true,
          },
        });
        return c;
      });

      await logAdminAction(
        req.user!.id,
        `COMPLAINT_${req.body.status}`,
        'Complaint',
        complaint.id,
        { note: req.body.note },
        req.ip,
      );

      await createNotification({
        userId: complaint.filedById,
        type: 'COMPLAINT_UPDATE',
        title: `Complaint ${complaint.complaintNumber} Updated`,
        body: `Your complaint status is now ${req.body.status}.`,
      });

      return sendSuccess(res, updated, 'Complaint updated');
    } catch (err) {
      next(err);
    }
  },
);

// E. Review Moderation
adminRouter.get('/reviews', async (_req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { id: true, fullName: true, email: true } },
        provider: { select: { id: true, businessName: true } },
        reports: { include: { reporter: { select: { fullName: true } } } },
      },
    });
    return sendSuccess(res, reviews);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch(
  '/reviews/:id/moderate',
  validateBody(
    z.object({
      isRemoved: z.boolean(),
      reason: z.string().trim().min(5, 'Moderation reason is mandatory').max(500),
    }),
  ),
  async (req, res, next) => {
    try {
      const review = await prisma.review.findUnique({ where: { id: param(req.params.id) } });
      if (!review) throw new NotFoundError('Review not found');

      const updated = await prisma.$transaction(async (tx) => {
        const r = await tx.review.update({
          where: { id: review.id },
          data: {
            isRemoved: req.body.isRemoved,
            moderationReason: req.body.reason,
            moderatedBy: req.user!.id,
            moderatedAt: new Date(),
          },
        });

        await tx.reviewReport.updateMany({
          where: { reviewId: review.id, status: 'OPEN' },
          data: { status: 'RESOLVED' },
        });

        const agg = await tx.review.aggregate({
          where: { providerId: review.providerId, isRemoved: false },
          _avg: { rating: true },
          _count: { id: true },
        });

        await tx.providerProfile.update({
          where: { id: review.providerId },
          data: {
            averageRating: Number((agg._avg.rating ?? 0).toFixed(2)),
            totalReviews: agg._count.id,
          },
        });

        return r;
      });

      await logAdminAction(
        req.user!.id,
        req.body.isRemoved ? 'REMOVE_REVIEW' : 'RESTORE_REVIEW',
        'Review',
        review.id,
        { reason: req.body.reason },
        req.ip,
      );

      return sendSuccess(res, updated, req.body.isRemoved ? 'Review removed' : 'Review restored');
    } catch (err) {
      next(err);
    }
  },
);

// F. Suspended Accounts
adminRouter.get('/suspensions', async (_req, res, next) => {
  try {
    const [suspensions, users] = await Promise.all([
      prisma.accountSuspension.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, fullName: true, email: true, role: true, accountStatus: true } },
          admin: { select: { fullName: true } },
        },
      }),
      prisma.user.findMany({
        where: { role: { not: 'ADMIN' }, deletedAt: null },
        select: { id: true, fullName: true, email: true, role: true, accountStatus: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ]);
    return sendSuccess(res, { suspensions, users });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/suspensions', validateBody(suspendAccountSchema), async (req, res, next) => {
  try {
    const { userId, action, reason, expiresAt } = req.body as {
      userId: string;
      action: 'RESTRICT' | 'SUSPEND' | 'DEACTIVATE' | 'RESTORE';
      reason: string;
      expiresAt?: string | null;
    };

    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) throw new NotFoundError('User not found');
    if (target.role === 'ADMIN') throw new BadRequestError('Cannot suspend an administrator account');

    const newStatus =
      action === 'RESTORE'
        ? 'ACTIVE'
        : action === 'RESTRICT'
          ? 'RESTRICTED'
          : action === 'SUSPEND'
            ? 'SUSPENDED'
            : 'DEACTIVATED';

    const record = await prisma.$transaction(async (tx) => {
      await tx.accountSuspension.updateMany({
        where: { userId, isActive: true },
        data: { isActive: false },
      });

      const created = await tx.accountSuspension.create({
        data: {
          userId,
          adminId: req.user!.id,
          action: newStatus,
          reason,
          expiresAt: expiresAt ? new Date(expiresAt) : null,
          isActive: action !== 'RESTORE',
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: { accountStatus: newStatus },
      });

      if (newStatus === 'SUSPENDED' || newStatus === 'DEACTIVATED') {
        await tx.refreshToken.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      return created;
    });

    await logAdminAction(req.user!.id, `ACCOUNT_${action}`, 'User', userId, { reason }, req.ip);
    return sendCreated(res, record, `Account status updated to ${newStatus}`);
  } catch (err) {
    next(err);
  }
});

// G. Promotions & Coupons
adminRouter.get('/coupons', async (_req, res, next) => {
  try {
    const coupons = await prisma.coupon.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { redemptions: true } } },
    });
    return sendSuccess(res, coupons);
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/coupons', validateBody(createCouponSchema), async (req, res, next) => {
  try {
    const coupon = await prisma.coupon.create({
      data: {
        ...req.body,
        eligiblePlanCodes: JSON.stringify(req.body.eligiblePlanCodes ?? []),
        startsAt: new Date(req.body.startsAt),
        expiresAt: new Date(req.body.expiresAt),
      },
    });
    await logAdminAction(req.user!.id, 'CREATE_COUPON', 'Coupon', coupon.id, { code: coupon.code }, req.ip);
    return sendCreated(res, coupon, 'Coupon created');
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/coupons/:id', async (req, res, next) => {
  try {
    const coupon = await prisma.coupon.update({
      where: { id: param(req.params.id) },
      data: { isActive: Boolean(req.body.isActive) },
    });
    return sendSuccess(res, coupon, 'Coupon updated');
  } catch (err) {
    next(err);
  }
});

// H. Featured Listings
adminRouter.get('/featured-listings', async (_req, res, next) => {
  try {
    const listings = await prisma.featuredListing.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        provider: { select: { id: true, businessName: true, city: true, locality: true } },
      },
    });
    return sendSuccess(res, listings);
  } catch (err) {
    next(err);
  }
});

adminRouter.post(
  '/featured-listings',
  validateBody(
    z.object({
      providerId: z.string().min(1),
      title: z.string().trim().min(3).max(120),
      slotName: z.string().default('HOMEPAGE_SPOTLIGHT'),
      priceInr: z.coerce.number().min(0),
      startsAt: z.string().datetime(),
      endsAt: z.string().datetime(),
      isApproved: z.boolean().default(true),
    }),
  ),
  async (req, res, next) => {
    try {
      const listing = await prisma.$transaction(async (tx) => {
        const created = await tx.featuredListing.create({
          data: {
            ...req.body,
            startsAt: new Date(req.body.startsAt),
            endsAt: new Date(req.body.endsAt),
            isActive: true,
          },
        });
        if (req.body.isApproved) {
          await tx.providerProfile.update({
            where: { id: req.body.providerId },
            data: { isFeatured: true },
          });
        }
        return created;
      });
      await logAdminAction(req.user!.id, 'CREATE_FEATURED_LISTING', 'FeaturedListing', listing.id, undefined, req.ip);
      return sendCreated(res, listing, 'Featured listing created');
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.patch('/featured-listings/:id', async (req, res, next) => {
  try {
    const listing = await prisma.featuredListing.update({
      where: { id: param(req.params.id) },
      data: {
        ...(req.body.isApproved !== undefined ? { isApproved: Boolean(req.body.isApproved) } : {}),
        ...(req.body.isActive !== undefined ? { isActive: Boolean(req.body.isActive) } : {}),
      },
    });
    await prisma.providerProfile.update({
      where: { id: listing.providerId },
      data: { isFeatured: listing.isActive && listing.isApproved },
    });
    return sendSuccess(res, listing, 'Featured listing updated');
  } catch (err) {
    next(err);
  }
});

// I. Revenue Analytics
adminRouter.get('/revenue', async (_req, res, next) => {
  try {
    const [payments, refunds, activeSubscribers, totalProviders] = await Promise.all([
      prisma.payment.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { fullName: true, email: true } },
          subscription: { include: { plan: { select: { name: true, code: true } } } },
        },
      }),
      prisma.refund.findMany(),
      prisma.subscription.count({
        where: { status: 'ACTIVE', plan: { monthlyPriceInr: { gt: 0 } } },
      }),
      prisma.providerProfile.count({ where: { deletedAt: null } }),
    ]);

    const captured = payments.filter((p) => p.status === 'CAPTURED' || p.status === 'REFUNDED');
    const grossRevenueInr = captured.reduce((sum, p) => sum + Number(p.finalAmountInr), 0);
    const totalRefundsInr = refunds.reduce((sum, r) => sum + Number(r.amountInr), 0);
    const netRevenueInr = Math.max(0, grossRevenueInr - totalRefundsInr);
    const subscriptionRevenueInr = captured
      .filter((p) => p.purpose === 'SUBSCRIPTION')
      .reduce((sum, p) => sum + Number(p.finalAmountInr), 0);
    const featuredRevenueInr = captured
      .filter((p) => p.purpose === 'FEATURED_LISTING')
      .reduce((sum, p) => sum + Number(p.finalAmountInr), 0);

    const planMap = new Map<string, number>();
    for (const p of captured) {
      const planName = p.subscription?.plan?.name ?? 'Featured Listing';
      planMap.set(planName, (planMap.get(planName) ?? 0) + Number(p.finalAmountInr));
    }

    return sendSuccess(res, {
      summary: {
        grossRevenueInr,
        totalRefundsInr,
        netRevenueInr,
        subscriptionRevenueInr,
        featuredRevenueInr,
        successfulPayments: payments.filter((p) => p.status === 'CAPTURED').length,
        failedPayments: payments.filter((p) => p.status === 'FAILED').length,
        activePaidSubscribers: activeSubscribers,
        conversionRatePct: totalProviders > 0 ? Number(((activeSubscribers / totalProviders) * 100).toFixed(1)) : 0,
      },
      planWiseRevenue: Array.from(planMap.entries()).map(([plan, revenue]) => ({ plan, revenue })),
      recentPayments: payments.slice(0, 25),
    });
  } catch (err) {
    next(err);
  }
});

// Audit Logs
adminRouter.get('/audit-logs', async (_req, res, next) => {
  try {
    const logs = await prisma.adminAuditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { admin: { select: { fullName: true, email: true } } },
    });
    return sendSuccess(res, logs);
  } catch (err) {
    next(err);
  }
});
