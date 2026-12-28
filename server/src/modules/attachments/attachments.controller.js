import { attachmentsService } from './attachments.service.js';

export const attachmentsController = {
  async upload(req, res) {
    const data = await attachmentsService.upload(
      { entityType: req.body.entityType, entityId: req.body.entityId, file: req.file },
      req.user.id,
      req.ip,
    );
    res.status(201).json({ data });
  },

  async listByEntity(req, res) {
    const { entityType, entityId } = req.query;
    res.json({ data: await attachmentsService.listByEntity(entityType, entityId) });
  },

  async download(req, res) {
    const att = await attachmentsService.getForDownload(Number(req.params.id));
    res.download(att.file_path, att.file_name);
  },

  async remove(req, res) {
    res.json(await attachmentsService.remove(Number(req.params.id), req.user, req.ip));
  },
};
