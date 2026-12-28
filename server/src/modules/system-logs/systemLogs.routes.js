import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { requireActiveUser, requirePermission } from '../../middlewares/rbac.js';
import { systemLogsController } from './systemLogs.controller.js';
import { listSystemLogsQuerySchema } from './systemLogs.schema.js';

const router = Router();

router.use(requireAuth, requireActiveUser);
router.get('/', requirePermission('CN09_LOG_VIEW'), validate({ query: listSystemLogsQuerySchema }), asyncHandler(systemLogsController.list));

export default router;
