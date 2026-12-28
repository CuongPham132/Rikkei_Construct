import { contractsService } from './contracts.service.js';

export const contractsController = {
  async listProposals(_req, res) { res.json({ data: await contractsService.listProposals() }); },
  async createProposal(req, res) { res.status(201).json({ data: await contractsService.createProposal(req.body, req.user.id) }); },
  async approveProposal(req, res) { res.json({ data: await contractsService.approveProposal(Number(req.params.id), req.body?.review_note, req.user.id) }); },
  async rejectProposal(req, res) { res.json({ data: await contractsService.rejectProposal(Number(req.params.id), req.body, req.user.id) }); },
  async listContracts(_req, res) { res.json({ data: await contractsService.listContracts() }); },
  async getContract(req, res) { res.json({ data: await contractsService.getContract(Number(req.params.id)) }); },
  async createAppendix(req, res) { res.status(201).json({ data: await contractsService.createAppendix(Number(req.params.id), req.body, req.user.id) }); },
  async approveAppendix(req, res) { res.json({ data: await contractsService.approveAppendix(Number(req.params.id), req.body?.review_note, req.user.id) }); },
  async updateStatus(req, res) { res.json({ data: await contractsService.updateStatus(Number(req.params.id), req.body, req.user.id) }); },
};
