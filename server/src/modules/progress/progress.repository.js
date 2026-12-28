import { query, execute, pool } from '../../config/db.js';

export const progressRepository = {
  async findCategoriesByProject(projectId) {
    return query(
      'SELECT * FROM work_categories WHERE project_id = ? ORDER BY sort_order ASC, id ASC',
      [projectId],
    );
  },

  async findCategoryById(id) {
    const rows = await query('SELECT * FROM work_categories WHERE id = ? LIMIT 1', [id]);
    return rows[0] ?? null;
  },

  async createCategory(data) {
    const res = await execute(
      'INSERT INTO work_categories (project_id, name, description, sort_order) VALUES (?, ?, ?, ?)',
      [data.project_id, data.name, data.description || null, data.sort_order ?? 0],
    );
    return res.insertId;
  },

  async findTasks({ projectId, categoryId, status, overdueOnly }) {
    const conditions = [];
    const params = [];
    if (projectId) {
      conditions.push('t.project_id = ?');
      params.push(projectId);
    }
    if (categoryId) {
      conditions.push('t.work_category_id = ?');
      params.push(categoryId);
    }
    if (status) {
      conditions.push('t.status = ?');
      params.push(status);
    }
    if (overdueOnly) {
      conditions.push("t.end_date IS NOT NULL AND t.end_date < CURDATE() AND t.status != 'DONE'");
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    return query(
      `SELECT t.*, wc.name AS category_name, p.project_code, p.project_name,
              e.full_name AS assignee_name, ta.employee_id AS assignee_id
       FROM tasks t
       LEFT JOIN work_categories wc ON wc.id = t.work_category_id
       INNER JOIN projects p ON p.id = t.project_id
       LEFT JOIN task_assignees ta ON ta.task_id = t.id AND ta.ended_at IS NULL
       LEFT JOIN employees e ON e.id = ta.employee_id
       ${where}
       ORDER BY t.id DESC`,
      params,
    );
  },

  async findMyTasks(employeeId) {
    return query(
      `SELECT t.*, wc.name AS category_name, p.project_code, p.project_name
       FROM tasks t
       INNER JOIN task_assignees ta ON ta.task_id = t.id AND ta.ended_at IS NULL AND ta.employee_id = ?
       LEFT JOIN work_categories wc ON wc.id = t.work_category_id
       INNER JOIN projects p ON p.id = t.project_id
       ORDER BY t.end_date ASC, t.id DESC`,
      [employeeId],
    );
  },

  async findTaskById(id) {
    const rows = await query(
      `SELECT t.*, wc.name AS category_name, p.project_code, p.project_name,
              e.full_name AS assignee_name, ta.employee_id AS assignee_id
       FROM tasks t
       LEFT JOIN work_categories wc ON wc.id = t.work_category_id
       INNER JOIN projects p ON p.id = t.project_id
       LEFT JOIN task_assignees ta ON ta.task_id = t.id AND ta.ended_at IS NULL
       LEFT JOIN employees e ON e.id = ta.employee_id
       WHERE t.id = ? LIMIT 1`,
      [id],
    );
    return rows[0] ?? null;
  },

  async createTask(data, createdBy) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [res] = await conn.query(
        `INSERT INTO tasks (project_id, work_category_id, title, description, start_date, end_date, status, progress_percent, is_extra, extra_reason, created_by)
         VALUES (?, ?, ?, ?, ?, ?, 'TODO', 0, ?, ?, ?)`,
        [
          data.project_id,
          data.work_category_id,
          data.title,
          data.description || null,
          data.start_date || null,
          data.end_date || null,
          data.is_extra ? 1 : 0,
          data.extra_reason || null,
          createdBy,
        ],
      );
      const taskId = res.insertId;
      await conn.query(
        `INSERT INTO task_history (task_id, changed_by, action_type, new_value, reason)
         VALUES (?, ?, ?, ?, ?)`,
        [taskId, createdBy, data.is_extra ? 'CREATE_EXTRA_TASK' : 'CREATE_TASK', data.title, data.extra_reason || null],
      );
      await conn.commit();
      return taskId;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async assignTask(taskId, employeeId, actorId, reason) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [prev] = await conn.query('SELECT employee_id FROM task_assignees WHERE task_id = ? AND ended_at IS NULL LIMIT 1', [taskId]);
      await conn.query('UPDATE task_assignees SET ended_at = NOW(3) WHERE task_id = ? AND ended_at IS NULL', [taskId]);
      await conn.query(
        'INSERT INTO task_assignees (task_id, employee_id, assigned_by) VALUES (?, ?, ?)',
        [taskId, employeeId, actorId],
      );
      await conn.query(
        `INSERT INTO task_history (task_id, changed_by, action_type, field_name, old_value, new_value, reason)
         VALUES (?, ?, 'CHANGE_ASSIGNEE', 'employee_id', ?, ?, ?)`,
        [taskId, actorId, prev[0] ? String(prev[0].employee_id) : null, String(employeeId), reason || null],
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async updateProgress(taskId, { progress_percent, status, note }, userId) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query('UPDATE tasks SET progress_percent = ?, status = ? WHERE id = ?', [progress_percent, status, taskId]);
      await conn.query(
        'INSERT INTO progress_updates (task_id, progress_percent, note, updated_by) VALUES (?, ?, ?, ?)',
        [taskId, progress_percent, note || null, userId],
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async createReport(taskId, employeeId, data) {
    const res = await execute(
      'INSERT INTO task_reports (task_id, employee_id, report_content, difficulty, proposed_solution) VALUES (?, ?, ?, ?, ?)',
      [taskId, employeeId, data.report_content, data.difficulty || null, data.proposed_solution || null],
    );
    return res.insertId;
  },

  async findReports(taskId) {
    return query(
      `SELECT tr.*, e.full_name AS employee_name
       FROM task_reports tr
       INNER JOIN employees e ON e.id = tr.employee_id
       WHERE tr.task_id = ?
       ORDER BY tr.created_at DESC`,
      [taskId],
    );
  },

  async adjustDeadline(taskId, oldEndDate, { start_date, end_date, reason }, actorId) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        'UPDATE tasks SET start_date = COALESCE(?, start_date), end_date = ? WHERE id = ?',
        [start_date || null, end_date, taskId],
      );
      await conn.query(
        `INSERT INTO task_history (task_id, changed_by, action_type, field_name, old_value, new_value, reason)
         VALUES (?, ?, 'ADJUST_DEADLINE', 'end_date', ?, ?, ?)`,
        [taskId, actorId, oldEndDate ? String(oldEndDate).slice(0, 10) : null, end_date, reason],
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async findHistory(taskId) {
    return query(
      `SELECT th.*, u.name AS changed_by_name
       FROM task_history th
       INNER JOIN users u ON u.id = th.changed_by
       WHERE th.task_id = ?
       ORDER BY th.created_at DESC`,
      [taskId],
    );
  },
};
