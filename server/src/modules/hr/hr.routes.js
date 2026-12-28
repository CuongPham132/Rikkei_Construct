import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { requireActiveUser, requirePermission } from '../../middlewares/rbac.js';
import { hrController } from './hr.controller.js';
import {
  listEmployeesQuerySchema,
  createEmployeeSchema,
  updateEmployeeSchema,
  updateEmployeeStatusSchema,
  listAssignmentsQuerySchema,
  createAssignmentSchema,
} from './hr.schema.js';

const router = Router();
router.use(requireAuth, requireActiveUser);

router.get('/employees', requirePermission('CN05_VIEW'), validate({ query: listEmployeesQuerySchema }), asyncHandler(hrController.listEmployees));
router.post('/employees', requirePermission('CN05_MANAGE'), validate({ body: createEmployeeSchema }), asyncHandler(hrController.createEmployee));
router.get('/employees/:id', asyncHandler(hrController.getEmployee));
router.put('/employees/:id', requirePermission('CN05_MANAGE'), validate({ body: updateEmployeeSchema }), asyncHandler(hrController.updateEmployee));
router.patch('/employees/:id/status', requirePermission('CN05_MANAGE'), validate({ body: updateEmployeeStatusSchema }), asyncHandler(hrController.updateEmployeeStatus));

router.get('/assignments', requirePermission('CN05_VIEW'), validate({ query: listAssignmentsQuerySchema }), asyncHandler(hrController.listAssignments));
router.post('/assignments', requirePermission('CN05_ASSIGN'), validate({ body: createAssignmentSchema }), asyncHandler(hrController.assignToProject));
router.patch('/assignments/:id/end', requirePermission('CN05_ASSIGN'), asyncHandler(hrController.endAssignment));

export default router;
