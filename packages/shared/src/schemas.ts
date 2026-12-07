import { z } from 'zod';
import {
  BILLING_CYCLES,
  BOOKING_STATUSES,
  COMPLAINT_STATUSES,
  DISCOUNT_TYPES,
  VERIFICATION_STATUSES,
} from './constants.js';

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(100, 'Password is too long')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter')
  .regex(/[0-9]/, 'Password must include at least one number');

export const phoneSchema = z
  .string()
  .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number');

export const pincodeSchema = z
  .string()
  .regex(/^[1-9][0-9]{5}$/, 'Enter a valid 6-digit Indian pincode');

export const registerCustomerSchema = z.object({
  fullName: z.string().trim().min(2, 'Name is required').max(100),
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  phone: phoneSchema,
  password: passwordSchema,
  city: z.string().trim().min(2).max(60).default('Dombivli'),
  locality: z.string().trim().min(2).max(100).optional(),
  pincode: pincodeSchema.optional(),
});

export const registerProviderSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  phone: phoneSchema,
  password: passwordSchema,
  businessName: z.string().trim().min(2, 'Business name is required').max(120),
  tagline: z.string().trim().max(160).optional(),
  bio: z.string().trim().min(20, 'Please describe your experience (min 20 chars)').max(2000),
  experienceYears: z.coerce.number().int().min(0).max(60),
  city: z.string().trim().min(2).max(60),
  locality: z.string().trim().min(2).max(100),
  pincode: pincodeSchema,
  primaryCategoryId: z.string().min(1, 'Primary category is required'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Invalid email address').toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Invalid reset token'),
  password: passwordSchema,
});

export const addressSchema = z.object({
  label: z.string().trim().min(2, 'Label is required (e.g. Home, Office)').max(40),
  line1: z.string().trim().min(5, 'Address line 1 is required').max(200),
  line2: z.string().trim().max(200).optional(),
  locality: z.string().trim().min(2, 'Locality is required').max(100),
  city: z.string().trim().min(2, 'City is required').max(60),
  state: z.string().trim().min(2).max(60).default('Maharashtra'),
  pincode: pincodeSchema,
  isDefault: z.boolean().optional().default(false),
});

export const createServiceSchema = z.object({
  categoryId: z.string().min(1, 'Category is required'),
  title: z.string().trim().min(3, 'Service title must be at least 3 characters').max(120),
  description: z.string().trim().min(20, 'Description must be at least 20 characters').max(3000),
  priceInr: z.coerce.number().positive('Price must be positive').max(1000000),
  priceType: z.enum(['FIXED', 'HOURLY', 'STARTING_AT']).default('FIXED'),
  durationMinutes: z.coerce.number().int().min(15).max(1440).default(60),
  isActive: z.boolean().optional().default(true),
});

export const updateServiceSchema = createServiceSchema.partial();

export const availabilitySlotSchema = z.object({
  dayOfWeek: z.coerce.number().int().min(0).max(6),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm format'),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm format'),
  isAvailable: z.boolean().default(true),
});

export const createBookingSchema = z.object({
  serviceId: z.string().min(1, 'Service is required'),
  addressId: z.string().min(1, 'Service address is required'),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  scheduledStart: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm format'),
  notes: z.string().trim().max(1000).optional(),
});

export const rescheduleBookingSchema = z.object({
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  scheduledStart: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm format'),
  reason: z.string().trim().min(3).max(500).optional(),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(BOOKING_STATUSES),
  reason: z.string().trim().max(500).optional(),
});

export const createReviewSchema = z.object({
  bookingId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(10, 'Please share at least 10 characters').max(1500),
});

export const createComplaintSchema = z.object({
  subject: z.string().trim().min(5).max(160),
  description: z.string().trim().min(20).max(3000),
  bookingId: z.string().optional(),
  reportedUserId: z.string().optional(),
  category: z.enum(['SERVICE_QUALITY', 'BEHAVIOR', 'PAYMENT', 'SAFETY', 'SPAM', 'OTHER']),
});

export const updateComplaintAdminSchema = z.object({
  status: z.enum(COMPLAINT_STATUSES),
  note: z.string().trim().min(3).max(1500),
  resolutionSummary: z.string().trim().max(1500).optional(),
});

export const verifyProviderDecisionSchema = z.object({
  status: z.enum(VERIFICATION_STATUSES),
  feedback: z.string().trim().max(1500).optional(),
});

export const subscriptionPlanSchema = z.object({
  code: z.string().trim().min(2).max(30).toUpperCase(),
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().min(5).max(500),
  monthlyPriceInr: z.coerce.number().min(0).max(500000),
  yearlyPriceInr: z.coerce.number().min(0).max(5000000),
  maxServices: z.coerce.number().int().min(1).max(1000),
  maxServiceAreas: z.coerce.number().int().min(1).max(100),
  analyticsAccess: z.boolean().default(false),
  prioritySupport: z.boolean().default(false),
  featuredEligible: z.boolean().default(false),
  premiumBadge: z.boolean().default(false),
  visibilityBoost: z.coerce.number().int().min(0).max(100).default(0),
  features: z.array(z.string().trim().min(2)).min(1),
  isActive: z.boolean().default(true),
});

export const createSubscriptionOrderSchema = z.object({
  planId: z.string().min(1),
  billingCycle: z.enum(BILLING_CYCLES),
  couponCode: z.string().trim().toUpperCase().optional(),
});

export const createCouponSchema = z.object({
  code: z.string().trim().min(3).max(32).toUpperCase(),
  description: z.string().trim().max(300).optional(),
  discountType: z.enum(DISCOUNT_TYPES),
  discountValue: z.coerce.number().positive(),
  maxDiscountInr: z.coerce.number().positive().optional().nullable(),
  usageLimit: z.coerce.number().int().positive().optional().nullable(),
  startsAt: z.string().datetime(),
  expiresAt: z.string().datetime(),
  eligiblePlanCodes: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
});

export const suspendAccountSchema = z.object({
  userId: z.string().min(1),
  action: z.enum(['RESTRICT', 'SUSPEND', 'DEACTIVATE', 'RESTORE']),
  reason: z.string().trim().min(5, 'Reason is mandatory').max(1000),
  expiresAt: z.string().datetime().optional().nullable(),
});

export const sendMessageSchema = z.object({
  conversationId: z.string().min(1),
  content: z.string().trim().min(1, 'Message cannot be empty').max(2000),
});
