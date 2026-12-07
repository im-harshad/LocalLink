import crypto from 'node:crypto';
import { Router } from 'express';
import { createComplaintSchema } from '@locallink/shared';
import { authenticate } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { prisma } from '../../config/prisma.js';
import { sendCreated, sendSuccess } from '../../utils/response.js';

export const complaintsRouter = Router();

complaintsRouter.use(authenticate);

complaintsRouter.get('/mine', async (req, res, next) => {
  try {
    const complaints = await prisma.complaint.findMany({
      where: { filedById: req.user!.id },
      orderBy: { createdAt: 'desc' },
      include: {
        booking: { select: { id: true, bookingReference: true } },
        reportedUser: { select: { id: true, fullName: true } },
      },
    });
    return sendSuccess(res, complaints);
  } catch (err) {
    next(err);
  }
});

complaintsRouter.post('/', validateBody(createComplaintSchema), async (req, res, next) => {
  try {
    const complaintNumber = `CMP-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const complaint = await prisma.complaint.create({
      data: {
        complaintNumber,
        filedById: req.user!.id,
        ...req.body,
      },
    });
    return sendCreated(res, complaint, 'Complaint submitted. Our team will review it shortly.');
  } catch (err) {
    next(err);
  }
});
