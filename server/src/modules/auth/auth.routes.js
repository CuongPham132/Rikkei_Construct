import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { requireActiveUser } from '../../middlewares/rbac.js';
import { authController } from './auth.controller.js';
import { registerSchema, loginSchema, changePasswordSchema } from './auth.schema.js';

const router = Router();

router.post('/register', validate({ body: registerSchema }), asyncHandler(authController.register));
router.post('/login', validate({ body: loginSchema }), asyncHandler(authController.login));
router.post('/logout', requireAuth, asyncHandler(authController.logout));
router.get('/me', requireAuth, requireActiveUser, asyncHandler(authController.me));
router.patch(
  '/change-password',
  requireAuth,
  requireActiveUser,
  validate({ body: changePasswordSchema }),
  asyncHandler(authController.changePassword),
);

export default router;
