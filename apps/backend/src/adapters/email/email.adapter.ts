import nodemailer from 'nodemailer';
import { env, isProduction } from '../../config/env.js';

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
}

class EmailService {
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    if (env.EMAIL_PROVIDER === 'smtp' && env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
      });
    }
  }

  async send(payload: EmailPayload): Promise<{ delivered: boolean; mode: string }> {
    if (this.transporter) {
      await this.transporter.sendMail({
        from: env.EMAIL_FROM,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      });
      return { delivered: true, mode: 'smtp' };
    }

    if (isProduction) {
      console.warn(`[EmailService] Production email skipped (SMTP not configured) for ${payload.to}`);
      return { delivered: false, mode: 'disabled' };
    }

    if (env.NODE_ENV !== 'test') {
      console.info(`[EmailPreview] To: ${payload.to} | Subject: ${payload.subject}\n${payload.text}`);
    }
    return { delivered: true, mode: 'console' };
  }

  async sendWelcome(to: string, fullName: string) {
    return this.send({
      to,
      subject: 'Welcome to LocalLink — Discover. Connect. Get Things Done.',
      text: `Hi ${fullName},\n\nWelcome to LocalLink! Explore verified local service professionals across Dombivli, Kalyan, Thane, and nearby areas.\n\nVisit: ${env.APP_URL}`,
      html: `<h2>Welcome to LocalLink, ${fullName}!</h2><p>Discover trusted local professionals across Maharashtra.</p><p><a href="${env.APP_URL}">Open LocalLink</a></p>`,
    });
  }

  async sendEmailVerification(to: string, fullName: string, token: string) {
    const verifyUrl = `${env.APP_URL}/verify-email?token=${encodeURIComponent(token)}`;
    return this.send({
      to,
      subject: 'Verify your LocalLink email address',
      text: `Hi ${fullName},\n\nPlease verify your email by visiting: ${verifyUrl}\nThis link expires in 24 hours.`,
      html: `<h2>Verify your email</h2><p>Hi ${fullName}, click below to verify your email address (expires in 24 hours):</p><p><a href="${verifyUrl}">Verify Email</a></p>`,
    });
  }

  async sendPasswordReset(to: string, fullName: string, token: string) {
    const resetUrl = `${env.APP_URL}/reset-password?token=${encodeURIComponent(token)}`;
    return this.send({
      to,
      subject: 'Reset your LocalLink password',
      text: `Hi ${fullName},\n\nReset your password using this link (valid for 1 hour): ${resetUrl}`,
      html: `<h2>Password Reset</h2><p>Hi ${fullName}, click below to reset your password (expires in 1 hour):</p><p><a href="${resetUrl}">Reset Password</a></p>`,
    });
  }

  async sendProviderApplicationReceived(to: string, businessName: string) {
    return this.send({
      to,
      subject: 'LocalLink Provider Application Received',
      text: `Your verification application for ${businessName} has been received and is under review by our team.`,
      html: `<h2>Application Received</h2><p>Your verification application for <strong>${businessName}</strong> is now pending admin review.</p>`,
    });
  }

  async sendProviderVerificationApproved(to: string, businessName: string) {
    return this.send({
      to,
      subject: 'Congratulations! Your LocalLink Provider Profile is Verified',
      text: `Your business ${businessName} is now verified on LocalLink. Your Verified badge is now live.`,
      html: `<h2>Profile Verified!</h2><p><strong>${businessName}</strong> is now verified on LocalLink.</p>`,
    });
  }

  async sendProviderVerificationRejected(to: string, businessName: string, feedback: string) {
    return this.send({
      to,
      subject: 'LocalLink Verification Update',
      text: `Your verification application for ${businessName} requires attention: ${feedback}`,
      html: `<h2>Verification Update</h2><p>Your application for <strong>${businessName}</strong> was not approved yet.</p><p>Feedback: ${feedback}</p>`,
    });
  }

  async sendBookingConfirmation(to: string, bookingRef: string, serviceTitle: string, date: string) {
    return this.send({
      to,
      subject: `Booking Request Created (${bookingRef})`,
      text: `Your booking ${bookingRef} for ${serviceTitle} on ${date} has been created.`,
      html: `<h2>Booking Created</h2><p>Reference: <strong>${bookingRef}</strong></p><p>Service: ${serviceTitle} on ${date}</p>`,
    });
  }

  async sendBookingStatusUpdate(to: string, bookingRef: string, status: string) {
    return this.send({
      to,
      subject: `Booking ${bookingRef} is now ${status}`,
      text: `Your booking ${bookingRef} status has been updated to ${status}.`,
      html: `<h2>Booking Update</h2><p>Booking <strong>${bookingRef}</strong> is now <strong>${status}</strong>.</p>`,
    });
  }

  async sendSubscriptionConfirmation(to: string, planName: string, receiptNumber: string) {
    return this.send({
      to,
      subject: `LocalLink Subscription Activated — ${planName}`,
      text: `Your ${planName} subscription is active. Receipt: ${receiptNumber}.`,
      html: `<h2>Subscription Active</h2><p>Plan: <strong>${planName}</strong></p><p>Receipt: ${receiptNumber}</p>`,
    });
  }

  async sendSubscriptionExpiryReminder(to: string, planName: string, expiryDate: string) {
    return this.send({
      to,
      subject: `Your LocalLink ${planName} subscription expires soon`,
      text: `Your ${planName} subscription expires on ${expiryDate}. Renew to keep your benefits.`,
      html: `<h2>Subscription Expiry Reminder</h2><p>Your <strong>${planName}</strong> plan expires on ${expiryDate}.</p>`,
    });
  }

  async sendPaymentFailure(to: string, amountInr: string, reason: string) {
    return this.send({
      to,
      subject: 'LocalLink Payment Failed',
      text: `A payment of ₹${amountInr} failed. Reason: ${reason}`,
      html: `<h2>Payment Failed</h2><p>Amount: ₹${amountInr}</p><p>Reason: ${reason}</p>`,
    });
  }
}

export const emailService = new EmailService();
