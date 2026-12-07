import { Router } from 'express';
import { z } from 'zod';
import { createSubscriptionOrderSchema } from '@locallink/shared';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { prisma } from '../../config/prisma.js';
import { NotFoundError } from '../../utils/errors.js';
import { sendCreated, sendSuccess } from '../../utils/response.js';
import {
  createSubscriptionOrder,
  getActiveProviderEntitlements,
  processPaymentWebhook,
  simulateLocalPaymentCompletion,
  verifyAndActivateSubscription,
} from './subscriptions.service.js';

export const subscriptionsRouter = Router();

subscriptionsRouter.get('/plans', async (_req, res, next) => {
  try {
    const plans = await prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { monthlyPriceInr: 'asc' },
    });
    const formatted = plans.map((p) => {
      let features: string[] = [];
      if (Array.isArray(p.features)) {
        features = p.features as string[];
      } else if (typeof p.features === 'string') {
        try {
          features = JSON.parse(p.features) as string[];
        } catch {
          features = [];
        }
      }
      return { ...p, features };
    });
    return sendSuccess(res, formatted);
  } catch (err) {
    next(err);
  }
});

subscriptionsRouter.get('/me', authenticate, authorize('PROVIDER'), async (req, res, next) => {
  try {
    const providerId = req.user!.providerId!;
    const [entitlements, current, history, payments] = await Promise.all([
      getActiveProviderEntitlements(providerId),
      prisma.subscription.findFirst({
        where: { providerId, status: 'ACTIVE' },
        orderBy: { createdAt: 'desc' },
        include: { plan: true },
      }),
      prisma.subscription.findMany({
        where: { providerId },
        orderBy: { createdAt: 'desc' },
        include: { plan: true, history: { orderBy: { createdAt: 'desc' } } },
      }),
      prisma.payment.findMany({
        where: { userId: req.user!.id },
        orderBy: { createdAt: 'desc' },
        include: { refunds: true },
      }),
    ]);

    return sendSuccess(res, { entitlements, current, history, payments });
  } catch (err) {
    next(err);
  }
});

subscriptionsRouter.post(
  '/order',
  authenticate,
  authorize('PROVIDER'),
  validateBody(createSubscriptionOrderSchema),
  async (req, res, next) => {
    try {
      const result = await createSubscriptionOrder({
        userId: req.user!.id,
        providerId: req.user!.providerId!,
        planId: req.body.planId,
        billingCycle: req.body.billingCycle,
        couponCode: req.body.couponCode,
      });
      return sendCreated(res, result, 'Subscription order created');
    } catch (err) {
      next(err);
    }
  },
);

subscriptionsRouter.post(
  '/verify',
  authenticate,
  authorize('PROVIDER'),
  validateBody(
    z.object({
      gatewayOrderId: z.string().min(1),
      gatewayPaymentId: z.string().min(1),
      gatewaySignature: z.string().min(1),
    }),
  ),
  async (req, res, next) => {
    try {
      const result = await verifyAndActivateSubscription(req.body);
      return sendSuccess(res, result, 'Subscription verified and activated');
    } catch (err) {
      next(err);
    }
  },
);

subscriptionsRouter.post(
  '/simulate-complete',
  authenticate,
  authorize('PROVIDER'),
  validateBody(z.object({ gatewayOrderId: z.string().min(1) })),
  async (req, res, next) => {
    try {
      const result = await simulateLocalPaymentCompletion(req.body.gatewayOrderId, req.user!.id);
      return sendSuccess(res, result, 'Development payment simulated and subscription activated');
    } catch (err) {
      next(err);
    }
  },
);

subscriptionsRouter.post('/cancel', authenticate, authorize('PROVIDER'), async (req, res, next) => {
  try {
    const active = await prisma.subscription.findFirst({
      where: { providerId: req.user!.providerId!, status: 'ACTIVE' },
      include: { plan: true },
    });
    if (!active) throw new NotFoundError('No active subscription found');

    const updated = await prisma.$transaction(async (tx) => {
      const sub = await tx.subscription.update({
        where: { id: active.id },
        data: { status: 'CANCELLED', cancelledAt: new Date(), autoRenew: false },
      });
      await tx.subscriptionHistory.create({
        data: {
          subscriptionId: active.id,
          fromStatus: 'ACTIVE',
          toStatus: 'CANCELLED',
          note: 'Cancelled by provider',
        },
      });
      return sub;
    });

    return sendSuccess(res, updated, 'Subscription cancelled');
  } catch (err) {
    next(err);
  }
});

subscriptionsRouter.post('/webhook', async (req, res, next) => {
  try {
    const signature = req.headers['x-razorpay-signature'] as string | undefined;
    const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    const result = await processPaymentWebhook(rawBody, signature);
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});
