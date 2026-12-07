import crypto from 'node:crypto';
import type { BillingCycle } from '@locallink/shared';
import { prisma } from '../../config/prisma.js';
import { env, isProduction } from '../../config/env.js';
import {
  computeSimulatorSignature,
  createPaymentOrder,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from '../../adapters/payment/payment.adapter.js';
import { emailService } from '../../adapters/email/email.adapter.js';
import { createNotification } from '../notifications/notifications.service.js';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../../utils/errors.js';

export interface ProviderEntitlements {
  planCode: string;
  planName: string;
  status: string;
  maxServices: number;
  maxServiceAreas: number;
  analyticsAccess: boolean;
  prioritySupport: boolean;
  featuredEligible: boolean;
  premiumBadge: boolean;
  visibilityBoost: number;
  endDate: Date | null;
}

const DEFAULT_FREE_ENTITLEMENTS: ProviderEntitlements = {
  planCode: 'FREE',
  planName: 'Free',
  status: 'ACTIVE',
  maxServices: 3,
  maxServiceAreas: 2,
  analyticsAccess: false,
  prioritySupport: false,
  featuredEligible: false,
  premiumBadge: false,
  visibilityBoost: 0,
  endDate: null,
};

export async function getActiveProviderEntitlements(providerId: string): Promise<ProviderEntitlements> {
  const now = new Date();

  // Auto-expire any active subscription past its endDate
  const expiredSubs = await prisma.subscription.findMany({
    where: {
      providerId,
      status: 'ACTIVE',
      endDate: { lt: now },
    },
    include: { plan: true, provider: { select: { userId: true } } },
  });

  for (const sub of expiredSubs) {
    await prisma.$transaction([
      prisma.subscription.update({
        where: { id: sub.id },
        data: { status: 'EXPIRED' },
      }),
      prisma.subscriptionHistory.create({
        data: {
          subscriptionId: sub.id,
          fromStatus: 'ACTIVE',
          toStatus: 'EXPIRED',
          note: 'Subscription expired automatically past end date',
        },
      }),
    ]);

    await createNotification({
      userId: sub.provider.userId,
      type: 'SUBSCRIPTION_EXPIRED',
      title: 'Subscription Expired',
      body: `Your ${sub.plan.name} subscription has expired. You have been moved to Free plan limits.`,
      linkUrl: '/provider/subscription',
    });
  }

  const activeSub = await prisma.subscription.findFirst({
    where: {
      providerId,
      status: 'ACTIVE',
      OR: [{ endDate: null }, { endDate: { gte: now } }],
    },
    orderBy: [{ plan: { visibilityBoost: 'desc' } }, { createdAt: 'desc' }],
    include: { plan: true },
  });

  if (!activeSub) {
    const freePlan = await prisma.subscriptionPlan.findUnique({ where: { code: 'FREE' } });
    if (!freePlan) return DEFAULT_FREE_ENTITLEMENTS;
    return {
      planCode: freePlan.code,
      planName: freePlan.name,
      status: 'EXPIRED_FALLBACK',
      maxServices: freePlan.maxServices,
      maxServiceAreas: freePlan.maxServiceAreas,
      analyticsAccess: freePlan.analyticsAccess,
      prioritySupport: freePlan.prioritySupport,
      featuredEligible: freePlan.featuredEligible,
      premiumBadge: freePlan.premiumBadge,
      visibilityBoost: freePlan.visibilityBoost,
      endDate: null,
    };
  }

  return {
    planCode: activeSub.plan.code,
    planName: activeSub.plan.name,
    status: activeSub.status,
    maxServices: activeSub.plan.maxServices,
    maxServiceAreas: activeSub.plan.maxServiceAreas,
    analyticsAccess: activeSub.plan.analyticsAccess,
    prioritySupport: activeSub.plan.prioritySupport,
    featuredEligible: activeSub.plan.featuredEligible,
    premiumBadge: activeSub.plan.premiumBadge,
    visibilityBoost: activeSub.plan.visibilityBoost,
    endDate: activeSub.endDate,
  };
}

export async function createSubscriptionOrder(input: {
  userId: string;
  providerId: string;
  planId: string;
  billingCycle: BillingCycle;
  couponCode?: string;
}) {
  const plan = await prisma.subscriptionPlan.findUnique({ where: { id: input.planId } });
  if (!plan || !plan.isActive) {
    throw new NotFoundError('Subscription plan not found or inactive');
  }

  const basePrice =
    input.billingCycle === 'YEARLY' ? Number(plan.yearlyPriceInr) : Number(plan.monthlyPriceInr);

  if (basePrice === 0) {
    // Free plan switch
    const sub = await prisma.$transaction(async (tx) => {
      await tx.subscription.updateMany({
        where: { providerId: input.providerId, status: 'ACTIVE' },
        data: { status: 'CANCELLED', cancelledAt: new Date() },
      });
      const created = await tx.subscription.create({
        data: {
          providerId: input.providerId,
          planId: plan.id,
          status: 'ACTIVE',
          billingCycle: input.billingCycle,
          startDate: new Date(),
          endDate: null,
        },
        include: { plan: true },
      });
      await tx.subscriptionHistory.create({
        data: {
          subscriptionId: created.id,
          fromStatus: null,
          toStatus: 'ACTIVE',
          note: `Switched to ${plan.name} plan`,
        },
      });
      return created;
    });
    return { freeActivated: true, subscription: sub };
  }

  let discountInr = 0;
  let couponRecord: { id: string; code: string } | null = null;

  if (input.couponCode) {
    const coupon = await prisma.coupon.findUnique({ where: { code: input.couponCode } });
    const now = new Date();
    if (!coupon || !coupon.isActive || coupon.startsAt > now || coupon.expiresAt < now) {
      throw new BadRequestError('Coupon code is invalid or expired');
    }
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      throw new BadRequestError('Coupon usage limit has been reached');
    }
    let eligibleCodes: string[] = [];
    if (coupon.eligiblePlanCodes) {
      try {
        eligibleCodes = JSON.parse(coupon.eligiblePlanCodes) as string[];
      } catch {
        eligibleCodes = [];
      }
    }
    if (eligibleCodes.length > 0 && !eligibleCodes.includes(plan.code)) {
      throw new BadRequestError(`Coupon ${coupon.code} is not valid for the ${plan.name} plan`);
    }

    if (coupon.discountType === 'PERCENTAGE') {
      discountInr = (basePrice * Number(coupon.discountValue)) / 100;
      if (coupon.maxDiscountInr) {
        discountInr = Math.min(discountInr, Number(coupon.maxDiscountInr));
      }
    } else {
      discountInr = Number(coupon.discountValue);
    }
    discountInr = Math.min(discountInr, basePrice);
    couponRecord = { id: coupon.id, code: coupon.code };
  }

  const finalAmountInr = Math.max(1, Number((basePrice - discountInr).toFixed(2)));
  const receiptNumber = `LL-SUB-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  const gatewayOrder = await createPaymentOrder({
    amountInr: finalAmountInr,
    receipt: receiptNumber,
    notes: {
      providerId: input.providerId,
      planCode: plan.code,
      billingCycle: input.billingCycle,
    },
  });

  const result = await prisma.$transaction(async (tx) => {
    const subscription = await tx.subscription.create({
      data: {
        providerId: input.providerId,
        planId: plan.id,
        status: 'PENDING',
        billingCycle: input.billingCycle,
      },
    });

    const payment = await tx.payment.create({
      data: {
        userId: input.userId,
        subscriptionId: subscription.id,
        purpose: 'SUBSCRIPTION',
        amountInr: basePrice,
        discountInr,
        finalAmountInr,
        currency: 'INR',
        gateway: gatewayOrder.gateway,
        gatewayOrderId: gatewayOrder.orderId,
        status: 'CREATED',
        receiptNumber,
        metadata: couponRecord
          ? JSON.stringify({ couponId: couponRecord.id, couponCode: couponRecord.code })
          : undefined,
      },
    });

    return { subscription, payment };
  });

  return {
    freeActivated: false,
    subscriptionId: result.subscription.id,
    paymentId: result.payment.id,
    order: gatewayOrder,
    amountInr: basePrice,
    discountInr,
    finalAmountInr,
    receiptNumber,
    planName: plan.name,
  };
}

export async function verifyAndActivateSubscription(input: {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  gatewaySignature: string;
}) {
  const payment = await prisma.payment.findUnique({
    where: { gatewayOrderId: input.gatewayOrderId },
    include: {
      subscription: { include: { plan: true, provider: { include: { user: true } } } },
    },
  });

  if (!payment || !payment.subscription) {
    throw new NotFoundError('Payment order not found');
  }

  if (payment.status === 'CAPTURED') {
    return { alreadyProcessed: true, subscription: payment.subscription, payment };
  }

  const duplicatePaymentId = await prisma.payment.findUnique({
    where: { gatewayPaymentId: input.gatewayPaymentId },
  });
  if (duplicatePaymentId && duplicatePaymentId.id !== payment.id) {
    throw new ConflictError('Duplicate payment transaction detected');
  }

  const isValid = verifyPaymentSignature(input, payment.gateway);
  if (!isValid) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'FAILED', failureReason: 'Invalid payment signature' },
    });
    throw new BadRequestError('Payment signature verification failed');
  }

  const now = new Date();
  const endDate = new Date(now);
  if (payment.subscription.billingCycle === 'YEARLY') {
    endDate.setFullYear(endDate.getFullYear() + 1);
  } else {
    endDate.setMonth(endDate.getMonth() + 1);
  }

  let meta: { couponId?: string } | null = null;
  if (payment.metadata) {
    try {
      meta = JSON.parse(payment.metadata) as { couponId?: string };
    } catch {
      meta = null;
    }
  }

  const updatedSub = await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        gatewayPaymentId: input.gatewayPaymentId,
        gatewaySignature: input.gatewaySignature,
        status: 'CAPTURED',
        paidAt: now,
      },
    });

    if (meta?.couponId) {
      await tx.coupon.update({
        where: { id: meta.couponId },
        data: { usedCount: { increment: 1 } },
      });
      await tx.couponRedemption.create({
        data: {
          couponId: meta.couponId,
          userId: payment.userId,
          paymentId: payment.id,
          discountInr: payment.discountInr,
        },
      });
    }

    // Cancel previous active subscriptions for this provider
    await tx.subscription.updateMany({
      where: {
        providerId: payment.subscription!.providerId,
        status: 'ACTIVE',
        id: { not: payment.subscription!.id },
      },
      data: { status: 'CANCELLED', cancelledAt: now },
    });

    const activated = await tx.subscription.update({
      where: { id: payment.subscription!.id },
      data: {
        status: 'ACTIVE',
        startDate: now,
        endDate,
      },
      include: { plan: true },
    });

    await tx.subscriptionHistory.create({
      data: {
        subscriptionId: activated.id,
        fromStatus: 'PENDING',
        toStatus: 'ACTIVE',
        note: `Activated via ${payment.gateway} (${payment.receiptNumber})`,
      },
    });

    return activated;
  });

  const providerUser = payment.subscription.provider.user;
  await createNotification({
    userId: providerUser.id,
    type: 'SUBSCRIPTION_ACTIVATED',
    title: `${updatedSub.plan.name} Plan Activated`,
    body: `Your ${updatedSub.plan.name} subscription is active until ${endDate.toLocaleDateString('en-IN')}.`,
    linkUrl: '/provider/subscription',
  });
  await emailService.sendSubscriptionConfirmation(
    providerUser.email,
    updatedSub.plan.name,
    payment.receiptNumber,
  );

  return { alreadyProcessed: false, subscription: updatedSub, payment };
}

export async function simulateLocalPaymentCompletion(gatewayOrderId: string, userId: string) {
  if (isProduction || env.PAYMENT_PROVIDER !== 'simulator') {
    throw new ForbiddenError('Payment simulator is only available in local development');
  }
  const payment = await prisma.payment.findUnique({ where: { gatewayOrderId } });
  if (!payment || payment.userId !== userId) {
    throw new NotFoundError('Simulated payment order not found');
  }
  const fakePaymentId = `sim_pay_${crypto.randomBytes(8).toString('hex')}`;
  const signature = computeSimulatorSignature(gatewayOrderId, fakePaymentId);

  return verifyAndActivateSubscription({
    gatewayOrderId,
    gatewayPaymentId: fakePaymentId,
    gatewaySignature: signature,
  });
}

export async function processPaymentWebhook(rawBody: string, signatureHeader: string | undefined) {
  if (!verifyWebhookSignature(rawBody, signatureHeader)) {
    throw new ForbiddenError('Invalid webhook signature');
  }

  const payload = JSON.parse(rawBody) as {
    event: string;
    payload?: {
      payment?: {
        entity?: { id: string; order_id: string; error_description?: string };
      };
    };
  };

  const entity = payload.payload?.payment?.entity;
  if (!entity?.order_id) {
    return { ignored: true };
  }

  if (payload.event === 'payment.captured') {
    const payment = await prisma.payment.findUnique({ where: { gatewayOrderId: entity.order_id } });
    if (!payment || payment.status === 'CAPTURED') {
      return { idempotent: true };
    }
    const sig =
      payment.gateway === 'simulator'
        ? computeSimulatorSignature(entity.order_id, entity.id)
        : '';
    if (payment.gateway === 'simulator') {
      await verifyAndActivateSubscription({
        gatewayOrderId: entity.order_id,
        gatewayPaymentId: entity.id,
        gatewaySignature: sig,
      });
    }
  } else if (payload.event === 'payment.failed') {
    await prisma.payment.updateMany({
      where: { gatewayOrderId: entity.order_id, status: 'CREATED' },
      data: {
        status: 'FAILED',
        failureReason: entity.error_description ?? 'Payment failed at gateway',
      },
    });
  }

  return { processed: true };
}
