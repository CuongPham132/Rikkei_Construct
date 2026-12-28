import { systemLogsService } from './systemLogs.service.js';

export const systemLogsController = {
  async list(req, res) {
    const result = await systemLogsService.list(req.validatedQuery);
    res.json(result);
  },
};
