import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { availabilitySlotSchema, pincodeSchema } from '@locallink/shared';
import { authenticate, authorize, optionalAuth } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { prisma } from '../../config/prisma.js';
import { saveUploadedFile } from '../../adapters/storage/storage.adapter.js';
import { emailService } from '../../adapters/email/email.adapter.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../../utils/errors.js';
import { param, parsePagination, sendCreated, sendPaginated, sendSuccess } from '../../utils/response.js';
import { getActiveProviderEntitlements } from '../subscriptions/subscriptions.service.js';

export const providersRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// Public provider search & directory
providersRouter.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
    const locality = typeof req.query.locality === 'string' ? req.query.locality.trim() : '';
    const pincode = typeof req.query.pincode === 'string' ? req.query.pincode.trim() : '';
    const categorySlug = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const verifiedOnly = req.query.verifiedOnly === 'true';
    const minRating = Number(req.query.minRating) || 0;
    const maxPrice = Number(req.query.maxPrice) || 0;
    const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'featured';

    const where: Record<string, unknown> = {
      deletedAt: null,
      user: { accountStatus: 'ACTIVE', deletedAt: null },
    };

    if (verifiedOnly) {
      where.isVerified = true;
    }

    if (minRating > 0) {
      where.averageRating = { gte: minRating };
    }

    if (categorySlug) {
      where.OR = [
        { primaryCategory: { slug: categorySlug } },
        { services: { some: { category: { slug: categorySlug }, isActive: true, deletedAt: null } } },
      ];
    }

    if (city || locality || pincode) {
      const locationConditions: Record<string, unknown>[] = [];
      if (city) {
        locationConditions.push({ city: { contains: city } });
        locationConditions.push({ serviceAreas: { some: { city: { contains: city } } } });
      }
      if (locality) {
        locationConditions.push({ locality: { contains: locality } });
        locationConditions.push({ serviceAreas: { some: { locality: { contains: locality } } } });
      }
      if (pincode) {
        locationConditions.push({ pincode });
        locationConditions.push({ serviceAreas: { some: { pincode } } });
      }
      where.AND = [...((where.AND as unknown[]) ?? []), { OR: locationConditions }];
    }

    if (q) {
      where.AND = [
        ...((where.AND as unknown[]) ?? []),
        {
          OR: [
            { businessName: { contains: q } },
            { tagline: { contains: q } },
            { bio: { contains: q } },
            { services: { some: { title: { contains: q }, isActive: true, deletedAt: null } } },
          ],
        },
      ];
    }

    if (maxPrice > 0) {
      where.AND = [
        ...((where.AND as unknown[]) ?? []),
        { services: { some: { priceInr: { lte: maxPrice }, isActive: true, deletedAt: null } } },
      ];
    }

    const orderBy =
      sortBy === 'rating'
        ? [{ averageRating: 'desc' as const }, { totalReviews: 'desc' as const }]
        : sortBy === 'bookings'
          ? [{ totalBookings: 'desc' as const }]
          : sortBy === 'newest'
            ? [{ createdAt: 'desc' as const }]
            : [{ isFeatured: 'desc' as const }, { isVerified: 'desc' as const }, { averageRating: 'desc' as const }];

    const [providers, total] = await Promise.all([
      prisma.providerProfile.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          primaryCategory: true,
          user: { select: { id: true, fullName: true, avatarUrl: true } },
          serviceAreas: true,
          services: {
            where: { isActive: true, deletedAt: null },
            orderBy: { priceInr: 'asc' },
            take: 4,
          },
          featuredListings: {
            where: {
              isActive: true,
              isApproved: true,
              startsAt: { lte: new Date() },
              endsAt: { gte: new Date() },
            },
            take: 1,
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

// Provider self endpoints (authenticated PROVIDER)
providersRouter.get('/me/dashboard', authenticate, authorize('PROVIDER'), async (req, res, next) => {
  try {
    const providerId = req.user!.providerId!;
    const [
      provider,
      entitlements,
      pendingBookings,
      activeBookings,
      completedBookings,
      recentBookings,
      reviewsCount,
      unreadMessages,
    ] = await Promise.all([
      prisma.providerProfile.findUnique({
        where: { id: providerId },
        include: {
          primaryCategory: true,
          serviceAreas: true,
          availabilities: { orderBy: { dayOfWeek: 'asc' } },
          verifications: { orderBy: { createdAt: 'desc' }, take: 3, include: { documents: true } },
        },
      }),
      getActiveProviderEntitlements(providerId),
      prisma.booking.count({ where: { providerId, status: 'PENDING' } }),
      prisma.booking.count({ where: { providerId, status: { in: ['ACCEPTED', 'CONFIRMED', 'IN_PROGRESS'] } } }),
      prisma.booking.count({ where: { providerId, status: 'COMPLETED' } }),
      prisma.booking.findMany({
        where: { providerId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          service: { select: { title: true } },
          customer: { select: { fullName: true, phone: true } },
        },
      }),
      prisma.review.count({ where: { providerId, isRemoved: false } }),
      prisma.notification.count({ where: { userId: req.user!.id, isRead: false } }),
    ]);

    const earningsAgg = await prisma.booking.aggregate({
      where: { providerId, status: 'COMPLETED' },
      _sum: { priceSnapshotInr: true },
    });

    return sendSuccess(res, {
      provider,
      entitlements,
      stats: {
        pendingBookings,
        activeBookings,
        completedBookings,
        totalReviews: reviewsCount,
        unreadNotifications: unreadMessages,
        totalEarningsInr: Number(earningsAgg._sum.priceSnapshotInr ?? 0),
      },
      recentBookings,
    });
  } catch (err) {
    next(err);
  }
});

const updateProviderSchema = z.object({
  businessName: z.string().trim().min(2).max(120).optional(),
  tagline: z.string().trim().max(160).optional(),
  bio: z.string().trim().min(20).max(2000).optional(),
  experienceYears: z.coerce.number().int().min(0).max(60).optional(),
  city: z.string().trim().min(2).max(60).optional(),
  locality: z.string().trim().min(2).max(100).optional(),
  pincode: pincodeSchema.optional(),
  serviceRadiusKm: z.coerce.number().int().min(1).max(100).optional(),
});

providersRouter.patch(
  '/me',
  authenticate,
  authorize('PROVIDER'),
  validateBody(updateProviderSchema),
  async (req, res, next) => {
    try {
      const updated = await prisma.providerProfile.update({
        where: { id: req.user!.providerId! },
        data: req.body,
      });
      return sendSuccess(res, updated, 'Business profile updated');
    } catch (err) {
      next(err);
    }
  },
);

const serviceAreaSchema = z.object({
  city: z.string().trim().min(2).max(60),
  locality: z.string().trim().min(2).max(100),
  pincode: pincodeSchema,
});

providersRouter.post(
  '/me/service-areas',
  authenticate,
  authorize('PROVIDER'),
  validateBody(serviceAreaSchema),
  async (req, res, next) => {
    try {
      const providerId = req.user!.providerId!;
      const entitlements = await getActiveProviderEntitlements(providerId);
      const currentCount = await prisma.providerServiceArea.count({ where: { providerId } });
      if (currentCount >= entitlements.maxServiceAreas) {
        throw new ForbiddenError(
          `Your current ${entitlements.planName} plan allows up to ${entitlements.maxServiceAreas} service areas. Upgrade to add more.`,
        );
      }

      const area = await prisma.providerServiceArea.create({
        data: { ...req.body, providerId },
      });
      return sendCreated(res, area, 'Service area added');
    } catch (err) {
      next(err);
    }
  },
);

providersRouter.delete(
  '/me/service-areas/:id',
  authenticate,
  authorize('PROVIDER'),
  async (req, res, next) => {
    try {
      const area = await prisma.providerServiceArea.findFirst({
        where: { id: param(req.params.id), providerId: req.user!.providerId! },
      });
      if (!area) throw new NotFoundError('Service area not found');
      await prisma.providerServiceArea.delete({ where: { id: area.id } });
      return sendSuccess(res, null, 'Service area removed');
    } catch (err) {
      next(err);
    }
  },
);

providersRouter.put(
  '/me/availability',
  authenticate,
  authorize('PROVIDER'),
  validateBody(z.object({ slots: z.array(availabilitySlotSchema).min(1).max(7) })),
  async (req, res, next) => {
    try {
      const providerId = req.user!.providerId!;
      const slots = req.body.slots as Array<{
        dayOfWeek: number;
        startTime: string;
        endTime: string;
        isAvailable: boolean;
      }>;

      await prisma.$transaction(
        slots.map((slot) =>
          prisma.availability.upsert({
            where: { providerId_dayOfWeek: { providerId, dayOfWeek: slot.dayOfWeek } },
            create: { ...slot, providerId },
            update: {
              startTime: slot.startTime,
              endTime: slot.endTime,
              isAvailable: slot.isAvailable,
            },
          }),
        ),
      );

      const updated = await prisma.availability.findMany({
        where: { providerId },
        orderBy: { dayOfWeek: 'asc' },
      });
      return sendSuccess(res, updated, 'Availability schedule saved');
    } catch (err) {
      next(err);
    }
  },
);

providersRouter.post(
  '/me/portfolio',
  authenticate,
  authorize('PROVIDER'),
  upload.single('image'),
  async (req, res, next) => {
    try {
      if (!req.file) throw new BadRequestError('Portfolio image is required');
      const stored = await saveUploadedFile(req.file, { folder: 'portfolio', isPrivate: false });
      const provider = await prisma.providerProfile.findUnique({
        where: { id: req.user!.providerId! },
        select: { portfolioImages: true },
      });
      const existing: string[] = provider?.portfolioImages
        ? (JSON.parse(provider.portfolioImages) as string[])
        : [];
      const updatedImages = [...existing, stored.publicUrl!].slice(0, 12);

      await prisma.providerProfile.update({
        where: { id: req.user!.providerId! },
        data: { portfolioImages: JSON.stringify(updatedImages) },
      });

      return sendCreated(res, { portfolioImages: updatedImages }, 'Portfolio image uploaded');
    } catch (err) {
      next(err);
    }
  },
);

// Private Verification Submission
providersRouter.post(
  '/me/verification',
  authenticate,
  authorize('PROVIDER'),
  upload.array('documents', 4),
  async (req, res, next) => {
    try {
      const providerId = req.user!.providerId!;
      const files = (req.files as Express.Multer.File[]) ?? [];
      if (files.length === 0) {
        throw new BadRequestError('Please upload at least one verification document (ID proof / Business license)');
      }

      const provider = await prisma.providerProfile.findUnique({
        where: { id: providerId },
        include: { user: true },
      });
      if (!provider) throw new NotFoundError('Provider profile not found');

      if (provider.verificationStatus === 'APPROVED') {
        throw new BadRequestError('Your profile is already verified');
      }

      const docType = typeof req.body.documentType === 'string' ? req.body.documentType : 'GOVERNMENT_ID';
      const storedDocs = await Promise.all(
        files.map((file) => saveUploadedFile(file, { folder: 'verification', isPrivate: true })),
      );

      const verification = await prisma.$transaction(async (tx) => {
        const created = await tx.providerVerification.create({
          data: {
            providerId,
            status: 'PENDING',
            documents: {
              create: storedDocs.map((d) => ({
                documentType: docType,
                originalName: d.originalName,
                storageKey: d.storageKey,
                mimeType: d.mimeType,
                sizeBytes: d.sizeBytes,
              })),
            },
          },
          include: { documents: true },
        });

        await tx.providerProfile.update({
          where: { id: providerId },
          data: { verificationStatus: 'PENDING' },
        });

        return created;
      });

      await emailService.sendProviderApplicationReceived(provider.user.email, provider.businessName);
      return sendCreated(res, verification, 'Verification application submitted for admin review');
    } catch (err) {
      next(err);
    }
  },
);

// Public provider profile by ID or slug (must be after /me/* routes)
providersRouter.get('/:idOrSlug', optionalAuth, async (req, res, next) => {
  try {
    const idOrSlug = param(req.params.idOrSlug);
    const provider = await prisma.providerProfile.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
        deletedAt: null,
      },
      include: {
        primaryCategory: true,
        user: { select: { id: true, fullName: true, avatarUrl: true, createdAt: true } },
        serviceAreas: true,
        availabilities: { orderBy: { dayOfWeek: 'asc' } },
        services: {
          where: { isActive: true, deletedAt: null },
          include: { category: true, images: true },
          orderBy: { createdAt: 'desc' },
        },
        reviews: {
          where: { isRemoved: false },
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: {
            customer: { select: { id: true, fullName: true, avatarUrl: true } },
          },
        },
      },
    });

    if (!provider) throw new NotFoundError('Provider not found');

    let isSaved = false;
    if (req.user?.role === 'CUSTOMER') {
      const fav = await prisma.favourite.findUnique({
        where: { customerId_providerId: { customerId: req.user.id, providerId: provider.id } },
      });
      isSaved = Boolean(fav);
    }

    return sendSuccess(res, { ...provider, isSaved });
  } catch (err) {
    next(err);
  }
});
