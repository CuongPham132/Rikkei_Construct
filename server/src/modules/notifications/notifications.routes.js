import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { requireActiveUser } from '../../middlewares/rbac.js';
import { notificationsController } from './notifications.controller.js';
import { listNotificationsQuerySchema } from './notifications.schema.js';

const router = Router();

router.use(requireAuth, requireActiveUser);

router.get('/', validate({ query: listNotificationsQuerySchema }), asyncHandler(notificationsController.list));
router.get('/unread-count', asyncHandler(notificationsController.unreadCount));
router.patch('/read-all', asyncHandler(notificationsController.markAllRead));
router.patch('/:id/read', asyncHandler(notificationsController.markRead));

export default router;
