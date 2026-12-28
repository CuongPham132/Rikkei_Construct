import { projectsService } from './projects.service.js';

export const projectsController = {
  async listProposals(req, res) {
    res.json(await projectsService.listProposals(req.validatedQuery, req.user));
  },
  async createProposal(req, res) {
    res.status(201).json({ data: await projectsService.createProposal(req.body, req.user.id, req.ip) });
  },
  async approveProposal(req, res) {
    res.json({ data: await projectsService.approveProposal(Number(req.params.id), req.body, req.user.id, req.ip) });
  },
  async rejectProposal(req, res) {
    res.json({ data: await projectsService.rejectProposal(Number(req.params.id), req.body, req.user.id, req.ip) });
  },
  async listProjects(req, res) {
    res.json(await projectsService.listProjects(req.validatedQuery, req.user));
  },
  async getProjectById(req, res) {
    res.json({ data: await projectsService.getProjectById(Number(req.params.id), req.user) });
  },
  async updateProject(req, res) {
    res.json({ data: await projectsService.updateProject(Number(req.params.id), req.body, req.user, req.ip) });
  },
  async updateStatus(req, res) {
    res.json({ data: await projectsService.updateStatus(Number(req.params.id), req.body, req.user, req.ip) });
  },
  async assignManager(req, res) {
    res.status(201).json({ data: await projectsService.assignManager(Number(req.params.id), req.body, req.user.id, req.ip) });
  },
  async closeProject(req, res) {
    res.json({ data: await projectsService.closeProject(Number(req.params.id), req.user.id, req.ip) });
  },
  async getHistory(req, res) {
    res.json({ data: await projectsService.getHistory(Number(req.params.id), req.user) });
  },
};
