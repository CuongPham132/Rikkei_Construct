import { rolesService } from './roles.service.js';

export const rolesController = {
  async list(_req, res) {
    res.json({ data: await rolesService.list() });
  },
  async listPermissions(_req, res) {
    res.json({ data: await rolesService.listPermissions() });
  },
  async updatePermissions(req, res) {
    res.json({ data: await rolesService.updatePermissions(Number(req.params.id), req.body, req.user.id, req.ip) });
  },
};
