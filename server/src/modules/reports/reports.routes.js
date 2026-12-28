import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { requireActiveUser, requirePermission } from '../../middlewares/rbac.js';
import { reportsController } from './reports.controller.js';
import { reportFilterSchema } from './reports.schema.js';

const router = Router();
router.use(requireAuth, requireActiveUser, requirePermission('CN08_VIEW'));

router.get('/dashboard', asyncHandler(reportsController.dashboard));
router.get('/projects', validate({ query: reportFilterSchema }), asyncHandler(reportsController.projects));
router.get('/progress', validate({ query: reportFilterSchema }), asyncHandler(reportsController.progress));
router.get('/inventory', asyncHandler(reportsController.inventory));
router.get('/finance', validate({ query: reportFilterSchema }), asyncHandler(reportsController.finance));
router.get('/hr', validate({ query: reportFilterSchema }), asyncHandler(reportsController.hr));
router.get('/site', validate({ query: reportFilterSchema }), asyncHandler(reportsController.site));
router.get('/contracts', validate({ query: reportFilterSchema }), asyncHandler(reportsController.contracts));
router.get('/export', requirePermission('CN08_EXPORT'), validate({ query: reportFilterSchema }), asyncHandler(reportsController.exportReport));

export default router;
