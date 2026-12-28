import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { requireActiveUser, requirePermission } from '../../middlewares/rbac.js';
import { projectsController } from './projects.controller.js';
import {
  listProposalsQuerySchema,
  createProposalSchema,
  approveProposalSchema,
  rejectProposalSchema,
  listProjectsQuerySchema,
  updateProjectSchema,
  updateProjectStatusSchema,
  assignManagerSchema,
} from './projects.schema.js';

const router = Router();
router.use(requireAuth, requireActiveUser);

// Proposals
router.get('/proposals', requirePermission('CN01_VIEW', 'CN01_PROPOSE'), validate({ query: listProposalsQuerySchema }), asyncHandler(projectsController.listProposals));
router.post('/proposals', requirePermission('CN01_PROPOSE'), validate({ body: createProposalSchema }), asyncHandler(projectsController.createProposal));
router.post('/proposals/:id/approve', requirePermission('CN01_APPROVE'), validate({ body: approveProposalSchema }), asyncHandler(projectsController.approveProposal));
router.post('/proposals/:id/reject', requirePermission('CN01_APPROVE'), validate({ body: rejectProposalSchema }), asyncHandler(projectsController.rejectProposal));

// Projects
router.get('/', requirePermission('CN01_VIEW'), validate({ query: listProjectsQuerySchema }), asyncHandler(projectsController.listProjects));
router.get('/:id', requirePermission('CN01_VIEW'), asyncHandler(projectsController.getProjectById));
router.put('/:id', requirePermission('CN01_UPDATE'), validate({ body: updateProjectSchema }), asyncHandler(projectsController.updateProject));
router.patch('/:id/status', requirePermission('CN01_UPDATE', 'CN01_APPROVE'), validate({ body: updateProjectStatusSchema }), asyncHandler(projectsController.updateStatus));
router.post('/:id/managers', requirePermission('CN01_ASSIGN_MANAGER'), validate({ body: assignManagerSchema }), asyncHandler(projectsController.assignManager));
router.post('/:id/close', requirePermission('CN01_CLOSE'), asyncHandler(projectsController.closeProject));
router.get('/:id/history', requirePermission('CN01_VIEW'), asyncHandler(projectsController.getHistory));

export default router;
