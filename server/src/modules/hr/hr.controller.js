import { hrService } from './hr.service.js';

export const hrController = {
  async listEmployees(req, res) {
    res.json(await hrService.listEmployees(req.validatedQuery));
  },
  async getEmployee(req, res) {
    res.json({ data: await hrService.getEmployee(Number(req.params.id), req.user) });
  },
  async createEmployee(req, res) {
    res.status(201).json({ data: await hrService.createEmployee(req.body, req.user.id, req.ip) });
  },
  async updateEmployee(req, res) {
    res.json({ data: await hrService.updateEmployee(Number(req.params.id), req.body, req.user.id, req.ip) });
  },
  async updateEmployeeStatus(req, res) {
    res.json({ data: await hrService.updateEmployeeStatus(Number(req.params.id), req.body, req.user.id, req.ip) });
  },
  async listAssignments(req, res) {
    res.json(await hrService.listAssignments(req.validatedQuery));
  },
  async assignToProject(req, res) {
    res.status(201).json({ data: await hrService.assignToProject(req.body, req.user.id, req.ip) });
  },
  async endAssignment(req, res) {
    res.json(await hrService.endAssignment(Number(req.params.id), req.user.id, req.ip));
  },
};
