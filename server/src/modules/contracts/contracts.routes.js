import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { requireActiveUser, requirePermission } from '../../middlewares/rbac.js';
import { contractsController } from './contracts.controller.js';
import {
  createContractProposalSchema,
  rejectContractSchema,
  createAppendixSchema,
  updateContractStatusSchema,
} from './contracts.schema.js';

const router = Router();
router.use(requireAuth, requireActiveUser);

router.get('/proposals', requirePermission('CN07_VIEW', 'CN07_PROPOSE'), asyncHandler(contractsController.listProposals));
router.post('/proposals', requirePermission('CN07_PROPOSE'), validate({ body: createContractProposalSchema }), asyncHandler(contractsController.createProposal));
router.post('/proposals/:id/approve', requirePermission('CN07_APPROVE'), asyncHandler(contractsController.approveProposal));
router.post('/proposals/:id/reject', requirePermission('CN07_APPROVE'), validate({ body: rejectContractSchema }), asyncHandler(contractsController.rejectProposal));

router.get('/', requirePermission('CN07_VIEW'), asyncHandler(contractsController.listContracts));
router.get('/:id', requirePermission('CN07_VIEW'), asyncHandler(contractsController.getContract));
router.patch('/:id/status', requirePermission('CN07_PROPOSE', 'CN07_APPROVE'), validate({ body: updateContractStatusSchema }), asyncHandler(contractsController.updateStatus));
router.post('/:id/appendices', requirePermission('CN07_PROPOSE'), validate({ body: createAppendixSchema }), asyncHandler(contractsController.createAppendix));
router.post('/appendices/:id/approve', requirePermission('CN07_APPROVE'), asyncHandler(contractsController.approveAppendix));

export default router;
