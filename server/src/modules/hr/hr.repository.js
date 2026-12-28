import { query, execute } from '../../config/db.js';

export const hrRepository = {
  async findAllEmployees({ page = 1, limit = 10, keyword, status }) {
    const conditions = [];
    const params = [];
    if (keyword) {
      conditions.push('(e.employee_code LIKE ? OR e.full_name LIKE ? OR e.phone LIKE ?)');
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }
    if (status) {
      conditions.push('e.status = ?');
      params.push(status);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * limit;

    const rows = await query(
      `SELECT e.*, u.email AS account_email
       FROM employees e
       LEFT JOIN users u ON u.id = e.user_id
       ${where}
       ORDER BY e.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );
    const [{ total }] = await query(`SELECT COUNT(*) AS total FROM employees e ${where}`, params);
    return { data: rows, page, limit, total };
  },

  async findEmployeeById(id) {
    const rows = await query(
      `SELECT e.*, u.email AS account_email
       FROM employees e
       LEFT JOIN users u ON u.id = e.user_id
       WHERE e.id = ? LIMIT 1`,
      [id],
    );
    return rows[0] ?? null;
  },

  async findEmployeeByCode(code) {
    const rows = await query('SELECT id FROM employees WHERE employee_code = ? LIMIT 1', [code]);
    return rows[0] ?? null;
  },

  async findEmployeeByUserId(userId) {
    const rows = await query('SELECT * FROM employees WHERE user_id = ? LIMIT 1', [userId]);
    return rows[0] ?? null;
  },

  async createEmployee(data) {
    const result = await execute(
      `INSERT INTO employees (user_id, employee_code, full_name, phone, email, position, department, hire_date, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`,
      [
        data.user_id || null,
        data.employee_code,
        data.full_name,
        data.phone || null,
        data.email || null,
        data.position || null,
        data.department || null,
        data.hire_date || null,
      ],
    );
    return result.insertId;
  },

  async updateEmployee(id, data) {
    await execute(
      `UPDATE employees
       SET user_id = ?, full_name = ?, phone = ?, email = ?, position = ?, department = ?, hire_date = ?
       WHERE id = ?`,
      [
        data.user_id || null,
        data.full_name,
        data.phone || null,
        data.email || null,
        data.position || null,
        data.department || null,
        data.hire_date || null,
        id,
      ],
    );
  },

  async updateEmployeeStatus(id, status) {
    await execute('UPDATE employees SET status = ? WHERE id = ?', [status, id]);
  },

  async findAssignments({ page = 1, limit = 10, project_id, employee_id, status }) {
    const conditions = [];
    const params = [];
    if (project_id) {
      conditions.push('pm.project_id = ?');
      params.push(project_id);
    }
    if (employee_id) {
      conditions.push('pm.employee_id = ?');
      params.push(employee_id);
    }
    if (status) {
      conditions.push('pm.status = ?');
      params.push(status);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * limit;

    const rows = await query(
      `SELECT pm.*, e.employee_code, e.full_name, e.position, p.project_code, p.project_name
       FROM project_members pm
       INNER JOIN employees e ON e.id = pm.employee_id
       INNER JOIN projects p ON p.id = pm.project_id
       ${where}
       ORDER BY pm.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );
    const [{ total }] = await query(`SELECT COUNT(*) AS total FROM project_members pm ${where}`, params);
    return { data: rows, page, limit, total };
  },

  async findActiveAssignment(projectId, employeeId) {
    const rows = await query(
      `SELECT id FROM project_members WHERE project_id = ? AND employee_id = ? AND status = 'ACTIVE' LIMIT 1`,
      [projectId, employeeId],
    );
    return rows[0] ?? null;
  },

  async createAssignment(data, assignedBy) {
    const result = await execute(
      `INSERT INTO project_members (project_id, employee_id, role_in_project, joined_at, end_date, assigned_by, note, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`,
      [
        data.project_id,
        data.employee_id,
        data.role_in_project,
        data.joined_at || new Date().toISOString().slice(0, 10),
        data.end_date || null,
        assignedBy,
        data.note || null,
      ],
    );
    return result.insertId;
  },

  async endAssignment(id) {
    const result = await execute(
      `UPDATE project_members SET status = 'ENDED', end_date = COALESCE(end_date, CURDATE()) WHERE id = ? AND status = 'ACTIVE'`,
      [id],
    );
    return result.affectedRows > 0;
  },
};
