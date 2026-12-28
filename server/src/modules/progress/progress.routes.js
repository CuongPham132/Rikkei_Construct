import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { requireActiveUser, requirePermission } from '../../middlewares/rbac.js';
import { progressController } from './progress.controller.js';
import {
  createWorkCategorySchema,
  createTaskSchema,
  assignTaskSchema,
  updateProgressSchema,
  createTaskReportSchema,
  adjustDeadlineSchema,
} from './progress.schema.js';

const router = Router();
router.use(requireAuth, requireActiveUser);

router.get('/work-categories', requirePermission('CN02_VIEW'), asyncHandler(progressController.listCategories));
router.post('/work-categories', requirePermission('CN02_MANAGE'), validate({ body: createWorkCategorySchema }), asyncHandler(progressController.createCategory));

router.get('/tasks/my-tasks', requirePermission('CN02_VIEW'), asyncHandler(progressController.myTasks));
router.get('/tasks', requirePermission('CN02_VIEW'), asyncHandler(progressController.listTasks));
router.post('/tasks', requirePermission('CN02_MANAGE'), validate({ body: createTaskSchema }), asyncHandler(progressController.createTask));
router.post('/tasks/:id/assign', requirePermission('CN02_MANAGE'), validate({ body: assignTaskSchema }), asyncHandler(progressController.assignTask));
router.post('/tasks/:id/progress', requirePermission('CN02_UPDATE_PROGRESS'), validate({ body: updateProgressSchema }), asyncHandler(progressController.updateProgress));
router.post('/tasks/:id/reports', requirePermission('CN02_UPDATE_PROGRESS'), validate({ body: createTaskReportSchema }), asyncHandler(progressController.createReport));
router.get('/tasks/:id/reports', requirePermission('CN02_VIEW'), asyncHandler(progressController.listReports));
router.patch('/tasks/:id/deadline', requirePermission('CN02_MANAGE'), validate({ body: adjustDeadlineSchema }), asyncHandler(progressController.adjustDeadline));
router.get('/tasks/:id/history', requirePermission('CN02_VIEW'), asyncHandler(progressController.listHistory));

export default router;
