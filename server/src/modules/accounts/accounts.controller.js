import { accountsService } from './accounts.service.js';

export const accountsController = {
  async list(req, res) {
    res.json(await accountsService.list(req.validatedQuery));
  },
  async getById(req, res) {
    res.json({ data: await accountsService.getById(Number(req.params.id)) });
  },
  async create(req, res) {
    res.status(201).json({ data: await accountsService.create(req.body, req.user.id, req.ip) });
  },
  async update(req, res) {
    res.json({ data: await accountsService.update(Number(req.params.id), req.body, req.user.id, req.ip) });
  },
  async updateStatus(req, res) {
    res.json({ data: await accountsService.updateStatus(Number(req.params.id), req.body, req.user.id, req.ip) });
  },
  async assignRoles(req, res) {
    res.json({ data: await accountsService.assignRoles(Number(req.params.id), req.body, req.user.id, req.ip) });
  },
};
