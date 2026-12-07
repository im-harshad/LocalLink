import { describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import {
  canTransitionBooking,
  createBookingSchema,
  createCouponSchema,
  registerCustomerSchema,
  registerProviderSchema,
} from '@locallink/shared';
import {
  computeSimulatorSignature,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from '../src/adapters/payment/payment.adapter.js';

describe('Booking State Machine', () => {
  it('allows valid booking transitions', () => {
    expect(canTransitionBooking('PENDING', 'ACCEPTED')).toBe(true);
    expect(canTransitionBooking('PENDING', 'REJECTED')).toBe(true);
    expect(canTransitionBooking('ACCEPTED', 'IN_PROGRESS')).toBe(true);
    expect(canTransitionBooking('IN_PROGRESS', 'COMPLETED')).toBe(true);
  });

  it('rejects invalid booking transitions', () => {
    expect(canTransitionBooking('PENDING', 'COMPLETED')).toBe(false);
    expect(canTransitionBooking('COMPLETED', 'CANCELLED')).toBe(false);
    expect(canTransitionBooking('REJECTED', 'ACCEPTED')).toBe(false);
  });
});

describe('Shared Zod Validation Schemas', () => {
  it('validates Indian 10-digit phone and 6-digit pincode on customer registration', () => {
    const valid = registerCustomerSchema.safeParse({
      fullName: 'Priya Kulkarni',
      email: 'priya@example.com',
      phone: '9876543210',
      password: 'Password1',
      city: 'Dombivli',
      pincode: '421201',
    });
    expect(valid.success).toBe(true);

    const badPhone = registerCustomerSchema.safeParse({
      fullName: 'Priya Kulkarni',
      email: 'priya@example.com',
      phone: '12345',
      password: 'Password1',
      city: 'Dombivli',
    });
    expect(badPhone.success).toBe(false);
  });

  it('requires minimum bio length on provider registration', () => {
    const res = registerProviderSchema.safeParse({
      fullName: 'Rajesh Sharma',
      email: 'rajesh@example.com',
      phone: '9876543211',
      password: 'Password1',
      businessName: 'Sharma AC Care',
      bio: 'Short',
      experienceYears: 5,
      city: 'Dombivli',
      locality: 'Dombivli East',
      pincode: '421201',
      primaryCategoryId: 'cat_1',
    });
    expect(res.success).toBe(false);
  });

  it('validates booking date and HH:mm time format', () => {
    const ok = createBookingSchema.safeParse({
      serviceId: 'svc_1',
      addressId: 'addr_1',
      scheduledDate: '2026-12-20',
      scheduledStart: '10:30',
    });
    expect(ok.success).toBe(true);

    const bad = createBookingSchema.safeParse({
      serviceId: 'svc_1',
      addressId: 'addr_1',
      scheduledDate: '20-12-2026',
      scheduledStart: '25:99',
    });
    expect(bad.success).toBe(false);
  });

  it('validates coupon schema', () => {
    const ok = createCouponSchema.safeParse({
      code: 'dombivli10',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      startsAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.code).toBe('DOMBIVLI10');
    }
  });
});

describe('Payment Signature & Webhook Verification', () => {
  it('verifies valid simulator payment signature and rejects tampered signatures', () => {
    const orderId = 'sim_order_abc123';
    const paymentId = 'sim_pay_xyz789';
    const sig = computeSimulatorSignature(orderId, paymentId);

    expect(
      verifyPaymentSignature(
        { gatewayOrderId: orderId, gatewayPaymentId: paymentId, gatewaySignature: sig },
        'simulator',
      ),
    ).toBe(true);

    expect(
      verifyPaymentSignature(
        { gatewayOrderId: orderId, gatewayPaymentId: paymentId, gatewaySignature: 'tampered_sig' },
        'simulator',
      ),
    ).toBe(false);
  });

  it('verifies webhook HMAC signature', () => {
    const rawBody = JSON.stringify({ event: 'payment.captured' });
    const secret = process.env.JWT_ACCESS_SECRET!;
    const validSig = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

    expect(verifyWebhookSignature(rawBody, validSig)).toBe(true);
    expect(verifyWebhookSignature(rawBody, 'invalid')).toBe(false);
    expect(verifyWebhookSignature(rawBody, undefined)).toBe(false);
  });
});
