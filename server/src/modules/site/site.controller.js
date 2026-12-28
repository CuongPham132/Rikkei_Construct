import { siteService } from './site.service.js';

export const siteController = {
  async listSites(req, res) {
    res.json({ data: await siteService.listSites({ projectId: req.query.project_id ? Number(req.query.project_id) : undefined }) });
  },
  async createSite(req, res) {
    res.status(201).json({ data: await siteService.createSite(req.body, req.user) });
  },
  async listDiaries(req, res) {
    res.json({ data: await siteService.listDiaries({ siteId: req.query.site_id ? Number(req.query.site_id) : undefined, projectId: req.query.project_id ? Number(req.query.project_id) : undefined }) });
  },
  async createDiary(req, res) {
    res.status(201).json({ data: await siteService.createDiary(req.body, req.user) });
  },
  async listIncidents(req, res) {
    res.json({ data: await siteService.listIncidents({ siteId: req.query.site_id ? Number(req.query.site_id) : undefined, status: req.query.status }) });
  },
  async createIncident(req, res) {
    res.status(201).json({ data: await siteService.createIncident(req.body, req.user) });
  },
  async updateIncidentStatus(req, res) {
    res.json({ data: await siteService.updateIncidentStatus(Number(req.params.id), req.body, req.user) });
  },
  async listAcceptances(req, res) {
    res.json({ data: await siteService.listAcceptances({ siteId: req.query.site_id ? Number(req.query.site_id) : undefined, projectId: req.query.project_id ? Number(req.query.project_id) : undefined }) });
  },
  async createAcceptance(req, res) {
    res.status(201).json({ data: await siteService.createAcceptance(req.body, req.user) });
  },
};
