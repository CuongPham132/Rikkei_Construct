import { systemLogsRepository } from './systemLogs.repository.js';

export const systemLogsService = {
  async record(entry) {
    return systemLogsRepository.create(entry);
  },

  async list(filters) {
    return systemLogsRepository.findAll(filters);
  },
};
