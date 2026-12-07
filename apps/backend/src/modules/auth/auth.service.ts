import crypto from 'node:crypto';
import argon2 from 'argon2';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { UserRole } from '@locallink/shared';
import { prisma } from '../../config/prisma.js';
import { env } from '../../config/env.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../../utils/errors.js';
import { emailService } from '../../adapters/email/email.adapter.js';

function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    crypto.randomBytes(3).toString('hex')
  );
}

export function signAccessToken(user: { id: string; email: string; role: UserRole }): string {
  const options: SignOptions = { expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'] };
  return jwt.sign({ sub: user.id, email: user.email, role: user.role, type: 'access' }, env.JWT_ACCESS_SECRET, options);
}

export function signRefreshToken(user: { id: string; email: string; role: UserRole }): string {
  const options: SignOptions = { expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions['expiresIn'] };
  return jwt.sign({ sub: user.id, email: user.email, role: user.role, type: 'refresh' }, env.JWT_REFRESH_SECRET, options);
}

export async function registerCustomer(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  city: string;
  locality?: string;
  pincode?: string;
}) {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: input.email }, { phone: input.phone }] },
  });
  if (existing) {
    throw new ConflictError('An account with this email or phone number already exists');
  }

  const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
  const rawVerifyToken = crypto.randomBytes(32).toString('hex');

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
        passwordHash,
        role: 'CUSTOMER',
        customerProfile: {
          create: {
            preferredCity: input.city,
            preferredLocality: input.locality,
            preferredPincode: input.pincode,
          },
        },
        emailVerificationTokens: {
          create: {
            tokenHash: hashToken(rawVerifyToken),
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          },
        },
      },
      select: {
        id: true,
        email: true,
        phone: true,
        fullName: true,
        role: true,
        emailVerified: true,
        accountStatus: true,
        createdAt: true,
      },
    });
    return created;
  });

  await emailService.sendWelcome(user.email, user.fullName);
  await emailService.sendEmailVerification(user.email, user.fullName, rawVerifyToken);

  return user;
}

export async function registerProvider(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  businessName: string;
  tagline?: string;
  bio: string;
  experienceYears: number;
  city: string;
  locality: string;
  pincode: string;
  primaryCategoryId: string;
}) {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: input.email }, { phone: input.phone }] },
  });
  if (existing) {
    throw new ConflictError('An account with this email or phone number already exists');
  }

  const category = await prisma.category.findUnique({ where: { id: input.primaryCategoryId } });
  if (!category || !category.isActive) {
    throw new BadRequestError('Selected primary category is invalid');
  }

  const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
  const rawVerifyToken = crypto.randomBytes(32).toString('hex');
  const freePlan = await prisma.subscriptionPlan.findUnique({ where: { code: 'FREE' } });

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
        passwordHash,
        role: 'PROVIDER',
        providerProfile: {
          create: {
            businessName: input.businessName,
            slug: slugify(input.businessName),
            tagline: input.tagline,
            bio: input.bio,
            experienceYears: input.experienceYears,
            primaryCategoryId: input.primaryCategoryId,
            city: input.city,
            locality: input.locality,
            pincode: input.pincode,
            verificationStatus: 'UNSUBMITTED',
            isVerified: false,
            serviceAreas: {
              create: {
                city: input.city,
                locality: input.locality,
                pincode: input.pincode,
              },
            },
          },
        },
        emailVerificationTokens: {
          create: {
            tokenHash: hashToken(rawVerifyToken),
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          },
        },
      },
      include: {
        providerProfile: true,
      },
    });

    if (freePlan && created.providerProfile) {
      const sub = await tx.subscription.create({
        data: {
          providerId: created.providerProfile.id,
          planId: freePlan.id,
          status: 'ACTIVE',
          billingCycle: 'MONTHLY',
          startDate: new Date(),
          endDate: null,
          autoRenew: true,
        },
      });
      await tx.subscriptionHistory.create({
        data: {
          subscriptionId: sub.id,
          fromStatus: null,
          toStatus: 'ACTIVE',
          note: 'Initial FREE plan assigned on provider registration',
        },
      });
    }

    return created;
  });

  await emailService.sendWelcome(user.email, user.fullName);
  await emailService.sendEmailVerification(user.email, user.fullName, rawVerifyToken);

  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    fullName: user.fullName,
    role: user.role,
    emailVerified: user.emailVerified,
    providerProfile: user.providerProfile,
  };
}

export async function loginUser(
  input: { email: string; password: string },
  meta: { userAgent?: string; ipAddress?: string },
) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    include: {
      customerProfile: true,
      providerProfile: { include: { primaryCategory: true } },
    },
  });

  if (!user || user.deletedAt) {
    throw new UnauthorizedError('Invalid email or password');
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new ForbiddenError('Account temporarily locked due to multiple failed login attempts. Try again later.');
  }

  if (user.accountStatus === 'SUSPENDED' || user.accountStatus === 'DEACTIVATED') {
    throw new ForbiddenError(`Your account is ${user.accountStatus.toLowerCase()}. Please contact support.`);
  }

  const valid = await argon2.verify(user.passwordHash, input.password);
  if (!valid) {
    const attempts = user.failedLoginAttempts + 1;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: attempts,
        lockedUntil: attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null,
      },
    });
    throw new UnauthorizedError('Invalid email or password');
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: new Date(),
    },
  });

  const accessToken = signAccessToken({ id: user.id, email: user.email, role: user.role });
  const refreshToken = signRefreshToken({ id: user.id, email: user.email, role: user.role });

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      userAgent: meta.userAgent?.slice(0, 255),
      ipAddress: meta.ipAddress?.slice(0, 64),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      phone: user.phone,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl,
      role: user.role,
      accountStatus: user.accountStatus,
      emailVerified: user.emailVerified,
      customerProfile: user.customerProfile,
      providerProfile: user.providerProfile,
    },
  };
}

export async function rotateRefreshToken(rawRefreshToken: string, meta: { userAgent?: string; ipAddress?: string }) {
  let decoded: { sub: string; email: string; role: UserRole; type: string };
  try {
    decoded = jwt.verify(rawRefreshToken, env.JWT_REFRESH_SECRET) as typeof decoded;
  } catch {
    throw new UnauthorizedError('Invalid or expired refresh token');
  }

  if (decoded.type !== 'refresh') {
    throw new UnauthorizedError('Invalid token type');
  }

  const tokenHash = hashToken(rawRefreshToken);
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });
  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    throw new UnauthorizedError('Refresh session is no longer valid');
  }

  const user = await prisma.user.findUnique({ where: { id: stored.userId } });
  if (!user || user.deletedAt || user.accountStatus === 'SUSPENDED' || user.accountStatus === 'DEACTIVATED') {
    throw new ForbiddenError('Account is unavailable');
  }

  const newAccessToken = signAccessToken({ id: user.id, email: user.email, role: user.role });
  const newRefreshToken = signRefreshToken({ id: user.id, email: user.email, role: user.role });

  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    }),
    prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(newRefreshToken),
        userAgent: meta.userAgent?.slice(0, 255),
        ipAddress: meta.ipAddress?.slice(0, 64),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    }),
  ]);

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
}

export async function revokeRefreshToken(rawRefreshToken: string | undefined) {
  if (!rawRefreshToken) return;
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashToken(rawRefreshToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function verifyEmailToken(rawToken: string) {
  const tokenHash = hashToken(rawToken);
  const record = await prisma.emailVerificationToken.findUnique({ where: { tokenHash } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw new BadRequestError('Verification link is invalid or has expired');
  }

  await prisma.$transaction([
    prisma.emailVerificationToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: record.userId },
      data: { emailVerified: true, emailVerifiedAt: new Date() },
    }),
  ]);
}

export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.deletedAt) {
    return; // Do not reveal account existence
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  await emailService.sendPasswordReset(user.email, user.fullName, rawToken);
}

export async function resetPassword(rawToken: string, newPassword: string) {
  const tokenHash = hashToken(rawToken);
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw new BadRequestError('Password reset link is invalid or has expired');
  }

  const passwordHash = await argon2.hash(newPassword, { type: argon2.argon2id });

  await prisma.$transaction([
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash, failedLoginAttempts: 0, lockedUntil: null },
    }),
    prisma.refreshToken.updateMany({
      where: { userId: record.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);
}

export async function getCurrentUserProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      phone: true,
      fullName: true,
      avatarUrl: true,
      role: true,
      accountStatus: true,
      emailVerified: true,
      createdAt: true,
      customerProfile: true,
      providerProfile: {
        include: {
          primaryCategory: true,
          serviceAreas: true,
        },
      },
    },
  });
  if (!user) throw new NotFoundError('User not found');
  return user;
}
