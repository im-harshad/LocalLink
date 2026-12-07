import { Router, type Response } from 'express';
import {
  forgotPasswordSchema,
  loginSchema,
  registerCustomerSchema,
  registerProviderSchema,
  resetPasswordSchema,
} from '@locallink/shared';
import { env } from '../../config/env.js';
import { authenticate } from '../../middleware/auth.js';
import { authRateLimiter } from '../../middleware/rateLimit.js';
import { validateBody } from '../../middleware/validate.js';
import { sendCreated, sendSuccess } from '../../utils/response.js';
import {
  getCurrentUserProfile,
  loginUser,
  registerCustomer,
  registerProvider,
  requestPasswordReset,
  resetPassword,
  revokeRefreshToken,
  rotateRefreshToken,
  verifyEmailToken,
} from './auth.service.js';

export const authRouter = Router();

function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
  res.cookie('ll_access_token', accessToken, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    maxAge: 15 * 60 * 1000,
    path: '/',
  });
  res.cookie('ll_refresh_token', refreshToken, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/api/v1/auth',
  });
}

function clearAuthCookies(res: Response) {
  res.clearCookie('ll_access_token', { path: '/' });
  res.clearCookie('ll_refresh_token', { path: '/api/v1/auth' });
}

authRouter.post(
  '/register/customer',
  authRateLimiter,
  validateBody(registerCustomerSchema),
  async (req, res, next) => {
    try {
      const user = await registerCustomer(req.body);
      return sendCreated(res, user, 'Customer account created. Please check your email to verify.');
    } catch (err) {
      next(err);
    }
  },
);

authRouter.post(
  '/register/provider',
  authRateLimiter,
  validateBody(registerProviderSchema),
  async (req, res, next) => {
    try {
      const user = await registerProvider(req.body);
      return sendCreated(
        res,
        user,
        'Provider account created. Submit your verification documents to get verified.',
      );
    } catch (err) {
      next(err);
    }
  },
);

authRouter.post('/login', authRateLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const result = await loginUser(req.body, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    setAuthCookies(res, result.accessToken, result.refreshToken);
    return sendSuccess(res, { user: result.user }, 'Logged in successfully');
  } catch (err) {
    next(err);
  }
});

authRouter.post('/refresh', async (req, res, next) => {
  try {
    const rawRefresh = req.cookies?.ll_refresh_token as string | undefined;
    if (!rawRefresh) {
      return res.status(401).json({ success: false, message: 'No refresh token', code: 'UNAUTHORIZED' });
    }
    const tokens = await rotateRefreshToken(rawRefresh, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
    return sendSuccess(res, { refreshed: true }, 'Session refreshed');
  } catch (err) {
    clearAuthCookies(res);
    next(err);
  }
});

authRouter.post('/logout', async (req, res, next) => {
  try {
    const rawRefresh = req.cookies?.ll_refresh_token as string | undefined;
    await revokeRefreshToken(rawRefresh);
    clearAuthCookies(res);
    return sendSuccess(res, null, 'Logged out successfully');
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', authenticate, async (req, res, next) => {
  try {
    const profile = await getCurrentUserProfile(req.user!.id);
    return sendSuccess(res, profile);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/verify-email', async (req, res, next) => {
  try {
    const token = typeof req.body?.token === 'string' ? req.body.token : '';
    await verifyEmailToken(token);
    return sendSuccess(res, null, 'Email verified successfully');
  } catch (err) {
    next(err);
  }
});

authRouter.post(
  '/forgot-password',
  authRateLimiter,
  validateBody(forgotPasswordSchema),
  async (req, res, next) => {
    try {
      await requestPasswordReset(req.body.email);
      return sendSuccess(
        res,
        null,
        'If an account exists with this email, a password reset link has been sent.',
      );
    } catch (err) {
      next(err);
    }
  },
);

authRouter.post(
  '/reset-password',
  authRateLimiter,
  validateBody(resetPasswordSchema),
  async (req, res, next) => {
    try {
      await resetPassword(req.body.token, req.body.password);
      return sendSuccess(res, null, 'Password updated successfully. You can now sign in.');
    } catch (err) {
      next(err);
    }
  },
);
