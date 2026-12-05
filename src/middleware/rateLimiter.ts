import rateLimit from 'express-rate-limit';

export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000,
  message: {
    success: false,
    error: {
      message: 'Too many requests, please try again later.',
      code: 'RATE_LIMIT_EXCEEDED',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    success: false,
    error: {
      message: 'Too many authentication attempts, please try again later.',
      code: 'RATE_LIMIT_EXCEEDED',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: {
    success: false,
    error: {
      message: 'Too many upload requests, please try again later.',
      code: 'RATE_LIMIT_EXCEEDED',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Per-user (not per-IP) limits for proof-of-delivery codes. They sit after
 * `authenticate`, so `req.user` is set; the order id is part of the key so a
 * busy pharmacy confirming many orders isn't blocked by one bad order.
 * These complement the per-code attempt cap enforced in the database.
 */
const userOrderKey = (req: import('express').Request): string =>
  `${req.user?._id ?? req.ip}:${req.params.id ?? ''}`;

export const deliveryOtpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyGenerator: userOrderKey,
  message: {
    success: false,
    error: { message: 'Too many delivery code attempts, please try again later.', code: 'RATE_LIMIT_EXCEEDED' },
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const deliveryOtpIssueLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyGenerator: userOrderKey,
  message: {
    success: false,
    error: { message: 'Too many delivery code requests, please try again later.', code: 'RATE_LIMIT_EXCEEDED' },
  },
  standardHeaders: true,
  legacyHeaders: false,
});
