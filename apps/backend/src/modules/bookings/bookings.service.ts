import crypto from 'node:crypto';
import { canTransitionBooking, type BookingStatus, type UserRole } from '@locallink/shared';
import { prisma } from '../../config/prisma.js';
import { emailService } from '../../adapters/email/email.adapter.js';
import { createNotification } from '../notifications/notifications.service.js';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../../utils/errors.js';

function addMinutes(timeHHmm: string, minutes: number): string {
  const [h, m] = timeHHmm.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const endH = Math.floor(total / 60) % 24;
  const endM = total % 60;
  return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
}

export async function createBooking(input: {
  customerId: string;
  serviceId: string;
  addressId: string;
  scheduledDate: string;
  scheduledStart: string;
  notes?: string;
}) {
  const [service, address, customer] = await Promise.all([
    prisma.service.findFirst({
      where: { id: input.serviceId, isActive: true, deletedAt: null },
      include: { provider: { include: { user: true, availabilities: true } } },
    }),
    prisma.address.findFirst({
      where: { id: input.addressId, userId: input.customerId },
    }),
    prisma.user.findUnique({ where: { id: input.customerId } }),
  ]);

  if (!service) throw new NotFoundError('Service is not available');
  if (!address) throw new NotFoundError('Selected address not found');
  if (!customer) throw new NotFoundError('Customer not found');
  if (service.provider.userId === input.customerId) {
    throw new BadRequestError('You cannot book your own service');
  }

  const bookingDate = new Date(`${input.scheduledDate}T00:00:00.000Z`);
  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);
  if (bookingDate < todayStart) {
    throw new BadRequestError('Booking date cannot be in the past');
  }

  const dayOfWeek = bookingDate.getUTCDay();
  const dayAvail = service.provider.availabilities.find((a) => a.dayOfWeek === dayOfWeek);
  if (dayAvail && !dayAvail.isAvailable) {
    throw new BadRequestError('Provider is not available on the selected day of the week');
  }
  if (dayAvail && (input.scheduledStart < dayAvail.startTime || input.scheduledStart >= dayAvail.endTime)) {
    throw new BadRequestError(
      `Provider working hours on this day are ${dayAvail.startTime} to ${dayAvail.endTime}`,
    );
  }

  const scheduledEnd = addMinutes(input.scheduledStart, service.durationMinutes);
  const bookingReference = `LL-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const booking = await prisma.$transaction(async (tx) => {
    // Conflict check inside transaction to prevent double booking
    const conflicting = await tx.booking.findFirst({
      where: {
        providerId: service.providerId,
        scheduledDate: bookingDate,
        status: { in: ['PENDING', 'ACCEPTED', 'CONFIRMED', 'IN_PROGRESS'] },
        AND: [
          { scheduledStart: { lt: scheduledEnd } },
          { scheduledEnd: { gt: input.scheduledStart } },
        ],
      },
    });

    if (conflicting) {
      throw new ConflictError(
        'This time slot is already booked with the provider. Please choose another time.',
      );
    }

    const created = await tx.booking.create({
      data: {
        bookingReference,
        customerId: input.customerId,
        providerId: service.providerId,
        serviceId: service.id,
        addressId: address.id,
        scheduledDate: bookingDate,
        scheduledStart: input.scheduledStart,
        scheduledEnd,
        status: 'PENDING',
        // Authoritative backend price snapshot
        priceSnapshotInr: service.priceInr,
        notes: input.notes,
        statusHistory: {
          create: {
            fromStatus: null,
            toStatus: 'PENDING',
            changedBy: input.customerId,
            reason: 'Booking created by customer',
          },
        },
        conversation: {
          create: {
            participants: {
              create: [{ userId: input.customerId }, { userId: service.provider.userId }],
            },
          },
        },
      },
      include: {
        service: true,
        address: true,
        provider: { include: { user: { select: { id: true, fullName: true, email: true } } } },
        conversation: true,
      },
    });

    await tx.providerProfile.update({
      where: { id: service.providerId },
      data: { totalBookings: { increment: 1 } },
    });

    return created;
  });

  await Promise.all([
    createNotification({
      userId: service.provider.userId,
      type: 'NEW_BOOKING',
      title: 'New Booking Request',
      body: `${customer.fullName} requested ${service.title} on ${input.scheduledDate} at ${input.scheduledStart}.`,
      linkUrl: `/provider/bookings`,
    }),
    emailService.sendBookingConfirmation(
      customer.email,
      booking.bookingReference,
      service.title,
      `${input.scheduledDate} ${input.scheduledStart}`,
    ),
  ]);

  return booking;
}

export async function transitionBookingStatus(input: {
  bookingId: string;
  actorUserId: string;
  actorRole: UserRole;
  actorProviderId?: string;
  toStatus: BookingStatus;
  reason?: string;
}) {
  const booking = await prisma.booking.findUnique({
    where: { id: input.bookingId },
    include: {
      customer: { select: { id: true, email: true, fullName: true } },
      provider: { include: { user: { select: { id: true, email: true, fullName: true } } } },
      service: { select: { title: true } },
    },
  });

  if (!booking) throw new NotFoundError('Booking not found');

  const isCustomerOwner = booking.customerId === input.actorUserId;
  const isProviderOwner = booking.providerId === input.actorProviderId;
  const isAdmin = input.actorRole === 'ADMIN';

  if (!isCustomerOwner && !isProviderOwner && !isAdmin) {
    throw new ForbiddenError('You do not have access to this booking');
  }

  if (!canTransitionBooking(booking.status, input.toStatus)) {
    throw new BadRequestError(`Cannot transition booking from ${booking.status} to ${input.toStatus}`);
  }

  if (['ACCEPTED', 'REJECTED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(input.toStatus)) {
    if (!isProviderOwner && !isAdmin) {
      throw new ForbiddenError('Only the service provider can perform this status update');
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const next = await tx.booking.update({
      where: { id: booking.id },
      data: {
        status: input.toStatus,
        ...(input.toStatus === 'CANCELLED' || input.toStatus === 'REJECTED'
          ? { cancellationNote: input.reason }
          : {}),
      },
      include: {
        statusHistory: { orderBy: { createdAt: 'desc' } },
      },
    });

    await tx.bookingStatusHistory.create({
      data: {
        bookingId: booking.id,
        fromStatus: booking.status,
        toStatus: input.toStatus,
        changedBy: input.actorUserId,
        reason: input.reason,
      },
    });

    return next;
  });

  const notifyUserId = isCustomerOwner ? booking.provider.user.id : booking.customer.id;
  const notifyEmail = isCustomerOwner ? booking.provider.user.email : booking.customer.email;

  await Promise.all([
    createNotification({
      userId: notifyUserId,
      type: `BOOKING_${input.toStatus}`,
      title: `Booking ${input.toStatus}`,
      body: `Booking ${booking.bookingReference} (${booking.service.title}) is now ${input.toStatus}.`,
      linkUrl: isCustomerOwner ? '/provider/bookings' : `/customer/bookings/${booking.id}`,
    }),
    emailService.sendBookingStatusUpdate(notifyEmail, booking.bookingReference, input.toStatus),
  ]);

  return updated;
}

export async function rescheduleBooking(input: {
  bookingId: string;
  actorUserId: string;
  scheduledDate: string;
  scheduledStart: string;
  reason?: string;
}) {
  const booking = await prisma.booking.findUnique({
    where: { id: input.bookingId },
    include: { service: true, provider: { select: { userId: true } } },
  });
  if (!booking) throw new NotFoundError('Booking not found');
  if (booking.customerId !== input.actorUserId && booking.provider.userId !== input.actorUserId) {
    throw new ForbiddenError('You cannot reschedule this booking');
  }
  if (!['PENDING', 'ACCEPTED', 'CONFIRMED'].includes(booking.status)) {
    throw new BadRequestError('Only pending, accepted, or confirmed bookings can be rescheduled');
  }

  const bookingDate = new Date(`${input.scheduledDate}T00:00:00.000Z`);
  const scheduledEnd = addMinutes(input.scheduledStart, booking.service.durationMinutes);

  const updated = await prisma.$transaction(async (tx) => {
    const conflict = await tx.booking.findFirst({
      where: {
        id: { not: booking.id },
        providerId: booking.providerId,
        scheduledDate: bookingDate,
        status: { in: ['PENDING', 'ACCEPTED', 'CONFIRMED', 'IN_PROGRESS'] },
        AND: [
          { scheduledStart: { lt: scheduledEnd } },
          { scheduledEnd: { gt: input.scheduledStart } },
        ],
      },
    });

    if (conflict) {
      throw new ConflictError('Provider already has a booking at the requested reschedule time');
    }

    const res = await tx.booking.update({
      where: { id: booking.id },
      data: {
        scheduledDate: bookingDate,
        scheduledStart: input.scheduledStart,
        scheduledEnd,
      },
    });

    await tx.bookingStatusHistory.create({
      data: {
        bookingId: booking.id,
        fromStatus: booking.status,
        toStatus: booking.status,
        changedBy: input.actorUserId,
        reason: input.reason ?? `Rescheduled to ${input.scheduledDate} ${input.scheduledStart}`,
      },
    });

    return res;
  });

  return updated;
}
