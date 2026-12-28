import { progressService } from './progress.service.js';

export const progressController = {
  async listCategories(req, res) {
    res.json({ data: await progressService.listCategories(Number(req.query.project_id)) });
  },
  async createCategory(req, res) {
    res.status(201).json({ data: await progressService.createCategory(req.body, req.user) });
  },
  async listTasks(req, res) {
    res.json({
      data: await progressService.listTasks({
        projectId: req.query.project_id ? Number(req.query.project_id) : undefined,
        categoryId: req.query.category_id ? Number(req.query.category_id) : undefined,
        status: req.query.status,
        overdueOnly: req.query.overdue === 'true',
      }),
    });
  },
  async myTasks(req, res) {
    res.json({ data: await progressService.myTasks(req.user) });
  },
  async createTask(req, res) {
    res.status(201).json({ data: await progressService.createTask(req.body, req.user) });
  },
  async assignTask(req, res) {
    res.json({ data: await progressService.assignTask(Number(req.params.id), req.body, req.user) });
  },
  async updateProgress(req, res) {
    res.json({ data: await progressService.updateProgress(Number(req.params.id), req.body, req.user) });
  },
  async createReport(req, res) {
    res.status(201).json({ data: await progressService.createReport(Number(req.params.id), req.body, req.user) });
  },
  async listReports(req, res) {
    res.json({ data: await progressService.listReports(Number(req.params.id)) });
  },
  async adjustDeadline(req, res) {
    res.json({ data: await progressService.adjustDeadline(Number(req.params.id), req.body, req.user) });
  },
  async listHistory(req, res) {
    res.json({ data: await progressService.listHistory(Number(req.params.id)) });
  },
};
