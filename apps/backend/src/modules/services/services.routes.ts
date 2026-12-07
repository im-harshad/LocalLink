import crypto from 'node:crypto';
import { Router } from 'express';
import { createServiceSchema, updateServiceSchema } from '@locallink/shared';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { prisma } from '../../config/prisma.js';
import { ForbiddenError, NotFoundError } from '../../utils/errors.js';
import { param, parsePagination, sendCreated, sendPaginated, sendSuccess } from '../../utils/response.js';
import { getActiveProviderEntitlements } from '../subscriptions/subscriptions.service.js';

export const servicesRouter = Router();

function makeSlug(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    crypto.randomBytes(2).toString('hex')
  );
}

servicesRouter.get('/', async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const categorySlug = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';

    const where: Record<string, unknown> = {
      isActive: true,
      deletedAt: null,
      provider: { deletedAt: null, user: { accountStatus: 'ACTIVE', deletedAt: null } },
    };

    if (categorySlug) where.category = { slug: categorySlug };
    if (q) where.OR = [{ title: { contains: q } }, { description: { contains: q } }];
    if (city) {
      where.provider = {
        ...(where.provider as Record<string, unknown>),
        OR: [{ city: { contains: city } }, { serviceAreas: { some: { city: { contains: city } } } }],
      };
    }

    const [services, total] = await Promise.all([
      prisma.service.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ provider: { isFeatured: 'desc' } }, { provider: { averageRating: 'desc' } }],
        include: {
          category: true,
          images: true,
          provider: {
            select: {
              id: true,
              businessName: true,
              slug: true,
              city: true,
              locality: true,
              isVerified: true,
              isFeatured: true,
              averageRating: true,
              totalReviews: true,
            },
          },
        },
      }),
      prisma.service.count({ where }),
    ]);

    return sendPaginated(res, services, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
});

servicesRouter.get('/mine', authenticate, authorize('PROVIDER'), async (req, res, next) => {
  try {
    const services = await prisma.service.findMany({
      where: { providerId: req.user!.providerId!, deletedAt: null },
      include: { category: true, images: true },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, services);
  } catch (err) {
    next(err);
  }
});

servicesRouter.get('/:id', async (req, res, next) => {
  try {
    const service = await prisma.service.findFirst({
      where: { id: param(req.params.id), deletedAt: null },
      include: {
        category: true,
        images: true,
        provider: {
          include: {
            user: { select: { fullName: true, avatarUrl: true } },
            serviceAreas: true,
            availabilities: { orderBy: { dayOfWeek: 'asc' } },
          },
        },
      },
    });
    if (!service) throw new NotFoundError('Service not found');
    return sendSuccess(res, service);
  } catch (err) {
    next(err);
  }
});

servicesRouter.post(
  '/',
  authenticate,
  authorize('PROVIDER'),
  validateBody(createServiceSchema),
  async (req, res, next) => {
    try {
      const providerId = req.user!.providerId!;
      const entitlements = await getActiveProviderEntitlements(providerId);
      const currentCount = await prisma.service.count({
        where: { providerId, deletedAt: null },
      });

      if (currentCount >= entitlements.maxServices) {
        throw new ForbiddenError(
          `Your ${entitlements.planName} plan allows up to ${entitlements.maxServices} active services. Please upgrade your subscription.`,
        );
      }

      const service = await prisma.service.create({
        data: {
          ...req.body,
          providerId,
          slug: makeSlug(req.body.title),
        },
        include: { category: true },
      });

      return sendCreated(res, service, 'Service created');
    } catch (err) {
      next(err);
    }
  },
);

servicesRouter.patch(
  '/:id',
  authenticate,
  authorize('PROVIDER'),
  validateBody(updateServiceSchema),
  async (req, res, next) => {
    try {
      const existing = await prisma.service.findFirst({
        where: { id: param(req.params.id), providerId: req.user!.providerId!, deletedAt: null },
      });
      if (!existing) throw new NotFoundError('Service not found');

      const updated = await prisma.service.update({
        where: { id: existing.id },
        data: req.body,
        include: { category: true },
      });
      return sendSuccess(res, updated, 'Service updated');
    } catch (err) {
      next(err);
    }
  },
);

servicesRouter.delete('/:id', authenticate, authorize('PROVIDER'), async (req, res, next) => {
  try {
    const existing = await prisma.service.findFirst({
      where: { id: param(req.params.id), providerId: req.user!.providerId!, deletedAt: null },
    });
    if (!existing) throw new NotFoundError('Service not found');

    await prisma.service.update({
      where: { id: existing.id },
      data: { deletedAt: new Date(), isActive: false },
    });
    return sendSuccess(res, null, 'Service deleted');
  } catch (err) {
    next(err);
  }
});
