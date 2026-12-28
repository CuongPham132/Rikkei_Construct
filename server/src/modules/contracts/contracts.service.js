import { AppError } from '../../utils/AppError.js';
import { contractsRepository } from './contracts.repository.js';

export const contractsService = {
  async listProposals() { return contractsRepository.findProposals(); },
  async createProposal(data, actorId) {
    const id = await contractsRepository.createProposal(data, actorId);
    return contractsRepository.findProposalById(id);
  },
  async approveProposal(id, reviewNote, actorId) {
    const p = await contractsRepository.findProposalById(id);
    if (!p) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đề xuất hợp đồng');
    if (p.status !== 'CHO_DUYET') throw new AppError(422, 'INVALID_STATUS', 'Đề xuất đã được xử lý');
    const cid = await contractsRepository.approveProposal(p, actorId, reviewNote);
    return contractsRepository.findContractById(cid);
  },
  async rejectProposal(id, { review_note }, actorId) {
    const p = await contractsRepository.findProposalById(id);
    if (!p) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đề xuất hợp đồng');
    if (p.status !== 'CHO_DUYET') throw new AppError(422, 'INVALID_STATUS', 'Đề xuất đã được xử lý');
    await contractsRepository.rejectProposal(id, actorId, review_note);
    return contractsRepository.findProposalById(id);
  },
  async listContracts() { return contractsRepository.findContracts(); },
  async getContract(id) {
    const c = await contractsRepository.findContractById(id);
    if (!c) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy hợp đồng');
    const appendices = await contractsRepository.findAppendices(id);
    return { ...c, appendices };
  },
  async createAppendix(contractId, data, actorId) {
    const c = await contractsRepository.findContractById(contractId);
    if (!c) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy hợp đồng');
    const id = await contractsRepository.createAppendix(contractId, data, actorId);
    return contractsRepository.findAppendixById(id);
  },
  async approveAppendix(appendixId, reviewNote, actorId) {
    const app = await contractsRepository.findAppendixById(appendixId);
    if (!app) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy phụ lục');
    if (app.status !== 'CHO_PHE_DUYET') throw new AppError(422, 'INVALID_STATUS', 'Phụ lục đã được xử lý');
    const c = await contractsRepository.findContractById(app.contract_id);
    await contractsRepository.approveAppendix(app, c, actorId, reviewNote);
    return contractsRepository.findContractById(c.id);
  },
  async updateStatus(id, { status, reason }, actorId) {
    const c = await contractsRepository.findContractById(id);
    if (!c) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy hợp đồng');
    await contractsRepository.updateStatus(id, c.status, status, reason, actorId);
    return contractsRepository.findContractById(id);
  },
};
