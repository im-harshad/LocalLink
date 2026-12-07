import { Router } from 'express';
import { z } from 'zod';
import { authorize, authenticate } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { prisma } from '../../config/prisma.js';
import { param, sendCreated, sendSuccess } from '../../utils/response.js';

export const categoriesRouter = Router();

const categoryBodySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  icon: z.string().trim().min(1).max(40).default('Briefcase'),
  description: z.string().trim().max(500).optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0),
});

categoriesRouter.get('/', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: {
          select: {
            services: { where: { isActive: true, deletedAt: null } },
            primaryProviders: { where: { deletedAt: null } },
          },
        },
      },
    });
    return sendSuccess(res, categories);
  } catch (err) {
    next(err);
  }
});

categoriesRouter.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  validateBody(categoryBodySchema),
  async (req, res, next) => {
    try {
      const category = await prisma.category.create({ data: req.body });
      return sendCreated(res, category, 'Category created');
    } catch (err) {
      next(err);
    }
  },
);

categoriesRouter.patch(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validateBody(categoryBodySchema.partial()),
  async (req, res, next) => {
    try {
      const category = await prisma.category.update({
        where: { id: param(req.params.id) },
        data: req.body,
      });
      return sendSuccess(res, category, 'Category updated');
    } catch (err) {
      next(err);
    }
  },
);
