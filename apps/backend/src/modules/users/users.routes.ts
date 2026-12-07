import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { addressSchema, phoneSchema } from '@locallink/shared';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { prisma } from '../../config/prisma.js';
import { saveUploadedFile } from '../../adapters/storage/storage.adapter.js';
import { NotFoundError } from '../../utils/errors.js';
import { param, sendCreated, sendSuccess } from '../../utils/response.js';

export const usersRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

usersRouter.use(authenticate);

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  phone: phoneSchema.optional(),
  preferredCity: z.string().trim().min(2).max(60).optional(),
  preferredLocality: z.string().trim().max(100).optional(),
  preferredPincode: z.string().trim().max(10).optional(),
  emailNotifications: z.boolean().optional(),
  smsNotifications: z.boolean().optional(),
});

usersRouter.patch('/me', validateBody(updateProfileSchema), async (req, res, next) => {
  try {
    const {
      fullName,
      phone,
      preferredCity,
      preferredLocality,
      preferredPincode,
      emailNotifications,
      smsNotifications,
    } = req.body;

    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        ...(fullName ? { fullName } : {}),
        ...(phone ? { phone } : {}),
        ...(req.user!.role === 'CUSTOMER'
          ? {
              customerProfile: {
                upsert: {
                  create: {
                    preferredCity: preferredCity ?? 'Dombivli',
                    preferredLocality,
                    preferredPincode,
                    emailNotifications: emailNotifications ?? true,
                    smsNotifications: smsNotifications ?? true,
                  },
                  update: {
                    ...(preferredCity !== undefined ? { preferredCity } : {}),
                    ...(preferredLocality !== undefined ? { preferredLocality } : {}),
                    ...(preferredPincode !== undefined ? { preferredPincode } : {}),
                    ...(emailNotifications !== undefined ? { emailNotifications } : {}),
                    ...(smsNotifications !== undefined ? { smsNotifications } : {}),
                  },
                },
              },
            }
          : {}),
      },
      select: {
        id: true,
        email: true,
        phone: true,
        fullName: true,
        avatarUrl: true,
        role: true,
        customerProfile: true,
      },
    });

    return sendSuccess(res, updated, 'Profile updated');
  } catch (err) {
    next(err);
  }
});

usersRouter.post('/me/avatar', upload.single('avatar'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Avatar file is required', code: 'BAD_REQUEST' });
    }
    const stored = await saveUploadedFile(req.file, { folder: 'avatars', isPrivate: false });
    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: { avatarUrl: stored.publicUrl },
      select: { id: true, avatarUrl: true },
    });
    return sendSuccess(res, updated, 'Avatar uploaded');
  } catch (err) {
    next(err);
  }
});

// Addresses
usersRouter.get('/addresses', async (req, res, next) => {
  try {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user!.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    return sendSuccess(res, addresses);
  } catch (err) {
    next(err);
  }
});

usersRouter.post('/addresses', validateBody(addressSchema), async (req, res, next) => {
  try {
    const address = await prisma.$transaction(async (tx) => {
      if (req.body.isDefault) {
        await tx.address.updateMany({
          where: { userId: req.user!.id },
          data: { isDefault: false },
        });
      }
      return tx.address.create({
        data: { ...req.body, userId: req.user!.id },
      });
    });
    return sendCreated(res, address, 'Address added');
  } catch (err) {
    next(err);
  }
});

usersRouter.patch('/addresses/:id', validateBody(addressSchema.partial()), async (req, res, next) => {
  try {
    const existing = await prisma.address.findFirst({
      where: { id: param(req.params.id), userId: req.user!.id },
    });
    if (!existing) throw new NotFoundError('Address not found');

    const address = await prisma.$transaction(async (tx) => {
      if (req.body.isDefault) {
        await tx.address.updateMany({
          where: { userId: req.user!.id },
          data: { isDefault: false },
        });
      }
      return tx.address.update({
        where: { id: existing.id },
        data: req.body,
      });
    });
    return sendSuccess(res, address, 'Address updated');
  } catch (err) {
    next(err);
  }
});

usersRouter.delete('/addresses/:id', async (req, res, next) => {
  try {
    const existing = await prisma.address.findFirst({
      where: { id: param(req.params.id), userId: req.user!.id },
    });
    if (!existing) throw new NotFoundError('Address not found');
    await prisma.address.delete({ where: { id: existing.id } });
    return sendSuccess(res, null, 'Address deleted');
  } catch (err) {
    next(err);
  }
});

// Favourites
usersRouter.get('/favourites', authorize('CUSTOMER'), async (req, res, next) => {
  try {
    const favourites = await prisma.favourite.findMany({
      where: { customerId: req.user!.id },
      include: {
        provider: {
          include: {
            primaryCategory: true,
            user: { select: { fullName: true, avatarUrl: true } },
            services: { where: { isActive: true, deletedAt: null }, take: 3 },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, favourites);
  } catch (err) {
    next(err);
  }
});

usersRouter.post('/favourites/:providerId', authorize('CUSTOMER'), async (req, res, next) => {
  try {
    const provider = await prisma.providerProfile.findUnique({
      where: { id: param(req.params.recipientUserId ?? req.params.providerId) },
    });
    if (!provider || provider.deletedAt) throw new NotFoundError('Provider not found');

    const existing = await prisma.favourite.findUnique({
      where: {
        customerId_providerId: { customerId: req.user!.id, providerId: provider.id },
      },
    });

    if (existing) {
      await prisma.favourite.delete({ where: { id: existing.id } });
      return sendSuccess(res, { saved: false }, 'Removed from saved providers');
    }

    await prisma.favourite.create({
      data: { customerId: req.user!.id, providerId: provider.id },
    });
    return sendCreated(res, { saved: true }, 'Saved to favourites');
  } catch (err) {
    next(err);
  }
});
