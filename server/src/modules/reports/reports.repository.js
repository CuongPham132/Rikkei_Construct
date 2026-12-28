import { query } from '../../config/db.js';

function projectScopeCondition(alias, { userId, isDirector, projectId }) {
  const conditions = [];
  const params = [];
  if (!isDirector) {
    conditions.push(`EXISTS (
      SELECT 1 FROM project_managers pm
      INNER JOIN employees e ON e.id = pm.employee_id
      WHERE pm.project_id = ${alias}.id AND pm.end_date IS NULL AND e.user_id = ?
    )`);
    params.push(userId);
  }
  if (projectId) {
    conditions.push(`${alias}.id = ?`);
    params.push(projectId);
  }
  return { conditions, params };
}

export const reportsRepository = {
  async getDashboard({ userId, isDirector }) {
    const scope = projectScopeCondition('p', { userId, isDirector });
    const where = scope.conditions.length ? `WHERE ${scope.conditions.join(' AND ')}` : '';

    const projStats = await query(
      `SELECT p.status, COUNT(*) AS count FROM projects p ${where} GROUP BY p.status`,
      scope.params,
    );
    const [overdue] = await query(
      `SELECT COUNT(*) AS count FROM tasks t
       INNER JOIN projects p ON p.id = t.project_id
       ${where ? `${where} AND` : 'WHERE'} t.end_date IS NOT NULL AND t.end_date < CURDATE() AND t.status != 'DONE'`,
      scope.params,
    );
    const [inc] = await query(
      `SELECT COUNT(*) AS count FROM site_incidents si
       INNER JOIN construction_sites cs ON cs.id = si.site_id
       INNER JOIN projects p ON p.id = cs.project_id
       ${where ? `${where} AND` : 'WHERE'} si.status != 'DA_XU_LY'`,
      scope.params,
    );
    const [shortages] = await query(
      `SELECT COUNT(*) AS count FROM inventory i
       INNER JOIN materials m ON m.id = i.material_id
       WHERE i.quantity < m.min_stock`,
    );

    return {
      projectsByStatus: projStats,
      overdueTasksCount: Number(overdue?.count || 0),
      openIncidentsCount: Number(inc?.count || 0),
      materialShortagesCount: Number(shortages?.count || 0),
    };
  },

  async getProjectsReport({ userId, isDirector, project_id, status }) {
    const scope = projectScopeCondition('p', { userId, isDirector, projectId: project_id });
    if (status) {
      scope.conditions.push('p.status = ?');
      scope.params.push(status);
    }
    const where = scope.conditions.length ? `WHERE ${scope.conditions.join(' AND ')}` : '';
    return query(
      `SELECT p.id, p.project_code, p.project_name, p.status, p.budget, p.start_date, p.expected_end_date,
              e.full_name AS primary_manager_name
       FROM projects p
       LEFT JOIN project_managers pm ON pm.project_id = p.id AND pm.manager_type = 'PRIMARY' AND pm.end_date IS NULL
       LEFT JOIN employees e ON e.id = pm.employee_id
       ${where}
       ORDER BY p.id DESC`,
      scope.params,
    );
  },

  async getProgressReport({ userId, isDirector, project_id }) {
    const scope = projectScopeCondition('p', { userId, isDirector, projectId: project_id });
    const where = scope.conditions.length ? `WHERE ${scope.conditions.join(' AND ')}` : '';
    return query(
      `SELECT p.id AS project_id, p.project_code, p.project_name,
              COUNT(t.id) AS total_tasks,
              SUM(CASE WHEN t.status = 'DONE' THEN 1 ELSE 0 END) AS done_tasks,
              SUM(CASE WHEN t.end_date IS NOT NULL AND t.end_date < CURDATE() AND t.status != 'DONE' THEN 1 ELSE 0 END) AS overdue_tasks
       FROM projects p
       LEFT JOIN tasks t ON t.project_id = p.id
       ${where}
       GROUP BY p.id, p.project_code, p.project_name
       ORDER BY p.id DESC`,
      scope.params,
    );
  },

  async getInventoryReport() {
    return query(
      `SELECT w.warehouse_code, w.warehouse_name, m.material_code, m.name AS material_name,
              u.name AS unit_name, i.quantity, m.min_stock,
              (i.quantity < m.min_stock) AS is_shortage
       FROM inventory i
       INNER JOIN warehouses w ON w.id = i.warehouse_id
       INNER JOIN materials m ON m.id = i.material_id
       INNER JOIN units u ON u.id = m.unit_id
       ORDER BY w.id, m.id`,
    );
  },

  async getFinanceReport({ project_id, start_date, end_date }) {
    const conditions = [];
    const params = [];
    if (project_id) { conditions.push('p.id = ?'); params.push(project_id); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const dateConds = [];
    const dateParams = [];
    if (start_date) { dateConds.push('ft.transaction_date >= ?'); dateParams.push(start_date); }
    if (end_date) { dateConds.push('ft.transaction_date <= ?'); dateParams.push(end_date); }
    const dateJoin = dateConds.length ? `AND ${dateConds.join(' AND ')}` : '';

    return query(
      `SELECT p.id AS project_id, p.project_code, p.project_name,
              COALESCE(pb.total_budget, 0) AS budget,
              COALESCE(SUM(CASE WHEN ft.transaction_type = 'INCOME' THEN ft.amount ELSE 0 END), 0) AS total_income,
              COALESCE(SUM(CASE WHEN ft.transaction_type = 'EXPENSE' THEN ft.amount ELSE 0 END), 0) AS total_expense
       FROM projects p
       LEFT JOIN project_budgets pb ON pb.project_id = p.id
       LEFT JOIN financial_transactions ft ON ft.project_id = p.id ${dateJoin}
       ${where}
       GROUP BY p.id, p.project_code, p.project_name, pb.total_budget
       ORDER BY p.id DESC`,
      [...dateParams, ...params],
    );
  },

  async getHrReport({ start_date, end_date }) {
    const dateConds = ["a.confirmation_status = 'DA_XAC_NHAN'"];
    const params = [];
    if (start_date) { dateConds.push('a.attendance_date >= ?'); params.push(start_date); }
    if (end_date) { dateConds.push('a.attendance_date <= ?'); params.push(end_date); }
    return query(
      `SELECT e.id, e.employee_code, e.full_name, e.position, e.status,
              COALESCE(SUM(daily.work_days), 0) AS confirmed_work_days
       FROM employees e
       LEFT JOIN (
         SELECT employee_id, attendance_date, LEAST(1.00, SUM(work_days)) AS work_days
         FROM attendance a
         WHERE ${dateConds.join(' AND ')}
         GROUP BY employee_id, attendance_date
       ) daily ON daily.employee_id = e.id
       GROUP BY e.id, e.employee_code, e.full_name, e.position, e.status
       ORDER BY e.id DESC`,
      params,
    );
  },

  async getSiteReport({ userId, isDirector, project_id }) {
    const scope = projectScopeCondition('p', { userId, isDirector, projectId: project_id });
    const where = scope.conditions.length ? `WHERE ${scope.conditions.join(' AND ')}` : '';
    return query(
      `SELECT p.id AS project_id, p.project_code, p.project_name,
              COUNT(DISTINCT sd.id) AS diary_count,
              COUNT(DISTINCT si.id) AS incident_count,
              COUNT(DISTINCT ar.id) AS acceptance_count
       FROM projects p
       LEFT JOIN site_diaries sd ON sd.project_id = p.id
       LEFT JOIN construction_sites cs ON cs.project_id = p.id
       LEFT JOIN site_incidents si ON si.site_id = cs.id
       LEFT JOIN acceptance_records ar ON ar.project_id = p.id
       ${where}
       GROUP BY p.id, p.project_code, p.project_name
       ORDER BY p.id DESC`,
      scope.params,
    );
  },

  async getContractsReport({ project_id }) {
    const where = project_id ? 'WHERE c.project_id = ?' : '';
    const params = project_id ? [project_id] : [];
    return query(
      `SELECT c.id, c.contract_code, c.contract_name, p.project_name, c.customer_name,
              c.original_value, c.current_value, c.start_date, c.end_date, c.status
       FROM contracts c
       INNER JOIN projects p ON p.id = c.project_id
       ${where}
       ORDER BY c.id DESC`,
      params,
    );
  },
};
