import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { requireActiveUser, requirePermission } from '../../middlewares/rbac.js';
import { rolesController } from './roles.controller.js';
import { updateRolePermissionsSchema } from './roles.schema.js';

const router = Router();

router.use(requireAuth, requireActiveUser);

router.get('/', requirePermission('CN09_ROLE_MANAGE', 'CN09_ACCOUNT_MANAGE'), asyncHandler(rolesController.list));
router.get('/permissions', requirePermission('CN09_ROLE_MANAGE'), asyncHandler(rolesController.listPermissions));
router.put('/:id/permissions', requirePermission('CN09_ROLE_MANAGE'), validate({ body: updateRolePermissionsSchema }), asyncHandler(rolesController.updatePermissions));

export default router;
