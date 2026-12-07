import crypto from 'node:crypto';
import { env, isProduction } from '../../config/env.js';
import { BadRequestError, ForbiddenError } from '../../utils/errors.js';

export interface CreateOrderInput {
  amountInr: number;
  receipt: string;
  notes?: Record<string, string>;
}

export interface GatewayOrder {
  gateway: 'razorpay' | 'simulator';
  orderId: string;
  amountPaise: number;
  currency: 'INR';
  keyId?: string;
}

export interface VerifyPaymentInput {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  gatewaySignature: string;
}

export function isRazorpayConfigured(): boolean {
  return Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
}

export async function createPaymentOrder(input: CreateOrderInput): Promise<GatewayOrder> {
  const amountPaise = Math.round(input.amountInr * 100);

  if (isProduction && !isRazorpayConfigured()) {
    throw new ForbiddenError(
      'Paid subscriptions are disabled in production until Razorpay credentials are configured.',
    );
  }

  if (env.PAYMENT_PROVIDER === 'razorpay' && isRazorpayConfigured()) {
    const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: input.receipt,
        notes: input.notes ?? {},
      }),
    });

    if (!response.ok) {
      throw new BadRequestError('Unable to create Razorpay payment order');
    }

    const order = (await response.json()) as { id: string; amount: number };
    return {
      gateway: 'razorpay',
      orderId: order.id,
      amountPaise: order.amount,
      currency: 'INR',
      keyId: env.RAZORPAY_KEY_ID,
    };
  }

  if (isProduction) {
    throw new ForbiddenError('Simulated payments are strictly prohibited in production.');
  }

  // Isolated local development simulator
  return {
    gateway: 'simulator',
    orderId: `sim_order_${crypto.randomBytes(10).toString('hex')}`,
    amountPaise,
    currency: 'INR',
  };
}

export function verifyPaymentSignature(input: VerifyPaymentInput, gateway: string): boolean {
  if (gateway === 'razorpay') {
    if (!env.RAZORPAY_KEY_SECRET) return false;
    const expected = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(`${input.gatewayOrderId}|${input.gatewayPaymentId}`)
      .digest('hex');
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(input.gatewaySignature));
  }

  if (gateway === 'simulator') {
    if (isProduction) return false;
    const expected = computeSimulatorSignature(input.gatewayOrderId, input.gatewayPaymentId);
    if (input.gatewaySignature.length !== expected.length) return false;
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(input.gatewaySignature));
  }

  return false;
}

export function computeSimulatorSignature(orderId: string, paymentId: string): string {
  return crypto
    .createHmac('sha256', env.JWT_ACCESS_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
}

export function verifyWebhookSignature(rawBody: string, signatureHeader: string | undefined): boolean {
  if (!signatureHeader) return false;
  const secret = env.RAZORPAY_WEBHOOK_SECRET || (!isProduction ? env.JWT_ACCESS_SECRET : '');
  if (!secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  if (signatureHeader.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader));
}
