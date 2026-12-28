import { authService } from './auth.service.js';

export const authController = {
  async register(req, res) {
    res.status(201).json(await authService.register(req.body, req.ip));
  },
  async login(req, res) {
    res.json(await authService.login(req.body, req.ip));
  },
  async me(req, res) {
    res.json({ user: await authService.me(req.user.id) });
  },
  async logout(req, res) {
    res.json(await authService.logout(req.user.id, req.ip));
  },
  async changePassword(req, res) {
    res.json(await authService.changePassword(req.user.id, req.body, req.ip));
  },
};
