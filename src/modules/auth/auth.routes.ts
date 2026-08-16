import { Router } from 'express';
import { AuthController } from './auth.controller.js';
import { validate } from '../../middleware/validation.middleware.js';
import { authMiddleware } from '../../middleware/auth.middleware.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import {
  registerCoachSchema,
  loginSchema,
  requestPlayerOtpSchema,
  verifyPlayerOtpSchema,
  refreshSchema,
  setAdjointPasswordSchema,
} from './auth.validation.js';

const router = Router();
const controller = new AuthController();

router.post('/register-coach', validate({ body: registerCoachSchema }), asyncHandler(controller.registerCoach));

router.post('/login', validate({ body: loginSchema }), asyncHandler(controller.login));

router.post(
  '/set-adjoint-password',
  validate({ body: setAdjointPasswordSchema }),
  asyncHandler(controller.setAdjointPassword)
);

router.post(
  '/player/request-otp',
  validate({ body: requestPlayerOtpSchema }),
  asyncHandler(controller.requestPlayerOtp)
);

router.post(
  '/player/verify-otp',
  validate({ body: verifyPlayerOtpSchema }),
  asyncHandler(controller.verifyPlayerOtp)
);

router.post('/refresh', validate({ body: refreshSchema }), asyncHandler(controller.refresh));

router.post('/logout', authMiddleware, asyncHandler(controller.logout));

router.get('/me', authMiddleware, asyncHandler(controller.me));

export default router;
