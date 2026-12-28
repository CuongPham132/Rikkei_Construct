import { notificationsService } from './notifications.service.js';

export const notificationsController = {
  async list(req, res) {
    res.json(await notificationsService.list(req.user.id, req.validatedQuery));
  },
  async unreadCount(req, res) {
    res.json(await notificationsService.unreadCount(req.user.id));
  },
  async markRead(req, res) {
    res.json(await notificationsService.markRead(Number(req.params.id), req.user.id));
  },
  async markAllRead(req, res) {
    res.json(await notificationsService.markAllRead(req.user.id));
  },
};
