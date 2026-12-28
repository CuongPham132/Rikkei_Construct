import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { requireActiveUser, requirePermission } from '../../middlewares/rbac.js';
import { siteController } from './site.controller.js';
import {
  createSiteSchema,
  createDiarySchema,
  createIncidentSchema,
  updateIncidentStatusSchema,
  createAcceptanceSchema,
} from './site.schema.js';

const router = Router();
router.use(requireAuth, requireActiveUser);

router.get('/sites', requirePermission('CN06_VIEW'), asyncHandler(siteController.listSites));
router.post('/sites', requirePermission('CN06_MANAGE'), validate({ body: createSiteSchema }), asyncHandler(siteController.createSite));

router.get('/diaries', requirePermission('CN06_VIEW'), asyncHandler(siteController.listDiaries));
router.post('/diaries', requirePermission('CN06_DIARY_CREATE'), validate({ body: createDiarySchema }), asyncHandler(siteController.createDiary));

router.get('/incidents', requirePermission('CN06_VIEW'), asyncHandler(siteController.listIncidents));
router.post('/incidents', requirePermission('CN06_INCIDENT_REPORT'), validate({ body: createIncidentSchema }), asyncHandler(siteController.createIncident));
router.patch('/incidents/:id/status', requirePermission('CN06_MANAGE'), validate({ body: updateIncidentStatusSchema }), asyncHandler(siteController.updateIncidentStatus));

router.get('/acceptances', requirePermission('CN06_VIEW'), asyncHandler(siteController.listAcceptances));
router.post('/acceptances', requirePermission('CN06_MANAGE'), validate({ body: createAcceptanceSchema }), asyncHandler(siteController.createAcceptance));

export default router;
