import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { requireActiveUser, requirePermission } from '../../middlewares/rbac.js';
import { accountsController } from './accounts.controller.js';
import {
  listAccountsQuerySchema,
  createAccountSchema,
  updateAccountSchema,
  updateAccountStatusSchema,
  assignAccountRolesSchema,
} from './accounts.schema.js';

const router = Router();

router.use(requireAuth, requireActiveUser);

router.get('/', requirePermission('CN09_ACCOUNT_MANAGE'), validate({ query: listAccountsQuerySchema }), asyncHandler(accountsController.list));
router.post('/', requirePermission('CN09_ACCOUNT_MANAGE'), validate({ body: createAccountSchema }), asyncHandler(accountsController.create));
router.get('/:id', requirePermission('CN09_ACCOUNT_MANAGE'), asyncHandler(accountsController.getById));
router.put('/:id', requirePermission('CN09_ACCOUNT_MANAGE'), validate({ body: updateAccountSchema }), asyncHandler(accountsController.update));
router.patch('/:id/status', requirePermission('CN09_ACCOUNT_MANAGE'), validate({ body: updateAccountStatusSchema }), asyncHandler(accountsController.updateStatus));
router.put('/:id/roles', requirePermission('CN09_ROLE_MANAGE'), validate({ body: assignAccountRolesSchema }), asyncHandler(accountsController.assignRoles));

export default router;
