import { reportsService } from './reports.service.js';

export const reportsController = {
  async dashboard(req, res) { res.json(await reportsService.dashboard(req.user)); },
  async projects(req, res) { res.json(await reportsService.projects(req.validatedQuery, req.user)); },
  async progress(req, res) { res.json(await reportsService.progress(req.validatedQuery, req.user)); },
  async inventory(req, res) { res.json(await reportsService.inventory(req.user)); },
  async finance(req, res) { res.json(await reportsService.finance(req.validatedQuery, req.user)); },
  async hr(req, res) { res.json(await reportsService.hr(req.validatedQuery, req.user)); },
  async site(req, res) { res.json(await reportsService.site(req.validatedQuery, req.user)); },
  async contracts(req, res) { res.json(await reportsService.contracts(req.validatedQuery, req.user)); },
  async exportReport(req, res) {
    const type = req.query.type || 'projects';
    const map = {
      projects: () => reportsService.projects(req.validatedQuery, req.user),
      progress: () => reportsService.progress(req.validatedQuery, req.user),
      inventory: () => reportsService.inventory(req.user),
      finance: () => reportsService.finance(req.validatedQuery, req.user),
      hr: () => reportsService.hr(req.validatedQuery, req.user),
      site: () => reportsService.site(req.validatedQuery, req.user),
      contracts: () => reportsService.contracts(req.validatedQuery, req.user),
    };
    const fn = map[type];
    if (!fn) return res.status(400).json({ error: { code: 'INVALID_TYPE', message: 'Loại báo cáo không hợp lệ' } });
    const { data } = await fn();
    const headers = data.length ? Object.keys(data[0]) : [];
    const csvRows = [
      headers.join(','),
      ...data.map((row) => headers.map((h) => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(',')),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="report-${type}.csv"`);
    res.send('\uFEFF' + csvRows.join('\n'));
  },
};
