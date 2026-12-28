import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { requireAuth } from '../../middlewares/auth.js';
import { requireActiveUser } from '../../middlewares/rbac.js';
import { attachmentsController } from './attachments.controller.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(here, '../../../uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`),
});

const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

const router = Router();
router.use(requireAuth, requireActiveUser);

router.post('/', upload.single('file'), asyncHandler(attachmentsController.upload));
router.get('/', asyncHandler(attachmentsController.listByEntity));
router.get('/:id/download', asyncHandler(attachmentsController.download));
router.delete('/:id', asyncHandler(attachmentsController.remove));

export default router;
