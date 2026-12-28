import { query, execute, pool } from '../../config/db.js';

export const projectsRepository = {
  async findAllProposals({ page = 1, limit = 10, status, keyword, userId, isDirector }) {
    const conditions = [];
    const params = [];
    if (!isDirector) {
      conditions.push('pp.proposed_by = ?');
      params.push(userId);
    }
    if (status) {
      conditions.push('pp.status = ?');
      params.push(status);
    }
    if (keyword) {
      conditions.push('(pp.proposal_code LIKE ? OR pp.project_name LIKE ?)');
      params.push(`%${keyword}%`, `%${keyword}%`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * limit;

    const rows = await query(
      `SELECT pp.*, u1.name AS proposed_by_name, u2.name AS reviewed_by_name
       FROM project_proposals pp
       INNER JOIN users u1 ON u1.id = pp.proposed_by
       LEFT JOIN users u2 ON u2.id = pp.reviewed_by
       ${where}
       ORDER BY pp.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );
    const [{ total }] = await query(`SELECT COUNT(*) AS total FROM project_proposals pp ${where}`, params);
    return { data: rows, page, limit, total };
  },

  async findProposalById(id) {
    const rows = await query(
      `SELECT pp.*, u1.name AS proposed_by_name, u2.name AS reviewed_by_name
       FROM project_proposals pp
       INNER JOIN users u1 ON u1.id = pp.proposed_by
       LEFT JOIN users u2 ON u2.id = pp.reviewed_by
       WHERE pp.id = ? LIMIT 1`,
      [id],
    );
    return rows[0] ?? null;
  },

  async createProposal(data, proposedBy) {
    const code = `DX-${Date.now().toString().slice(-6)}`;
    const result = await execute(
      `INSERT INTO project_proposals
       (proposal_code, project_name, investor_name, investor_phone, location, description, estimated_value, expected_start_date, expected_end_date, proposed_by, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'CHO_DUYET')`,
      [
        code,
        data.project_name,
        data.investor_name || null,
        data.investor_phone || null,
        data.location,
        data.description || null,
        data.estimated_value ?? 0,
        data.expected_start_date || null,
        data.expected_end_date || null,
        proposedBy,
      ],
    );
    return result.insertId;
  },

  async approveProposalAndCreateProject(proposal, reviewerId, reviewNote) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        `UPDATE project_proposals
         SET status = 'DA_DUYET', reviewed_by = ?, reviewed_at = NOW(3), review_note = ?
         WHERE id = ? AND status = 'CHO_DUYET'`,
        [reviewerId, reviewNote || null, proposal.id],
      );

      const projectCode = `CT-${Date.now().toString().slice(-6)}`;
      const [projRes] = await conn.query(
        `INSERT INTO projects
         (project_code, proposal_id, project_name, investor_name, investor_phone, address, start_date, expected_end_date, budget, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'CHO_CHUAN_BI', ?)`,
        [
          projectCode,
          proposal.id,
          proposal.project_name,
          proposal.investor_name,
          proposal.investor_phone,
          proposal.location,
          proposal.expected_start_date,
          proposal.expected_end_date,
          proposal.estimated_value ?? 0,
          reviewerId,
        ],
      );

      const projectId = projRes.insertId;
      await conn.query(
        `INSERT INTO project_history (project_id, changed_by, action_type, new_value, reason)
         VALUES (?, ?, 'CREATE_PROJECT', 'CHO_CHUAN_BI', ?)`,
        [projectId, reviewerId, `Phê duyệt từ đề xuất ${proposal.proposal_code}`],
      );

      await conn.commit();
      return projectId;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async rejectProposal(id, reviewerId, reviewNote) {
    await execute(
      `UPDATE project_proposals
       SET status = 'TU_CHOI', reviewed_by = ?, reviewed_at = NOW(3), review_note = ?
       WHERE id = ? AND status = 'CHO_DUYET'`,
      [reviewerId, reviewNote, id],
    );
  },

  async findAllProjects({ page = 1, limit = 10, status, keyword, userId, isDirector }) {
    const conditions = [];
    const params = [];

    if (!isDirector) {
      conditions.push(`EXISTS (
        SELECT 1 FROM project_managers pm
        INNER JOIN employees e ON e.id = pm.employee_id
        WHERE pm.project_id = p.id AND pm.end_date IS NULL AND e.user_id = ?
      )`);
      params.push(userId);
    }
    if (status) {
      conditions.push('p.status = ?');
      params.push(status);
    }
    if (keyword) {
      conditions.push('(p.project_code LIKE ? OR p.project_name LIKE ? OR p.address LIKE ?)');
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * limit;

    const rows = await query(
      `SELECT p.*, e.full_name AS primary_manager_name
       FROM projects p
       LEFT JOIN project_managers pm ON pm.project_id = p.id AND pm.manager_type = 'PRIMARY' AND pm.end_date IS NULL
       LEFT JOIN employees e ON e.id = pm.employee_id
       ${where}
       ORDER BY p.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );
    const [{ total }] = await query(`SELECT COUNT(*) AS total FROM projects p ${where}`, params);
    return { data: rows, page, limit, total };
  },

  async findProjectById(id) {
    const rows = await query('SELECT * FROM projects WHERE id = ? LIMIT 1', [id]);
    return rows[0] ?? null;
  },

  async isUserManagerOfProject(projectId, userId) {
    const rows = await query(
      `SELECT 1 FROM project_managers pm
       INNER JOIN employees e ON e.id = pm.employee_id
       WHERE pm.project_id = ? AND pm.end_date IS NULL AND e.user_id = ?
       LIMIT 1`,
      [projectId, userId],
    );
    return rows.length > 0;
  },

  async findManagersByProject(projectId) {
    return query(
      `SELECT pm.*, e.employee_code, e.full_name, e.position, e.phone
       FROM project_managers pm
       INNER JOIN employees e ON e.id = pm.employee_id
       WHERE pm.project_id = ?
       ORDER BY pm.end_date IS NULL DESC, pm.manager_type ASC, pm.id DESC`,
      [projectId],
    );
  },

  async updateProject(id, data, actorId) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        `UPDATE projects
         SET project_name = ?, investor_name = ?, investor_phone = ?, address = ?, start_date = ?, expected_end_date = ?, budget = ?
         WHERE id = ?`,
        [
          data.project_name,
          data.investor_name || null,
          data.investor_phone || null,
          data.address,
          data.start_date || null,
          data.expected_end_date || null,
          data.budget ?? 0,
          id,
        ],
      );
      await conn.query(
        `INSERT INTO project_history (project_id, changed_by, action_type, new_value)
         VALUES (?, ?, 'UPDATE_INFO', ?)`,
        [id, actorId, data.project_name],
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async updateProjectStatus(id, oldStatus, newStatus, reason, actorId) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        `UPDATE projects SET status = ?, actual_end_date = IF(? = 'HOAN_THANH', CURDATE(), actual_end_date) WHERE id = ?`,
        [newStatus, newStatus, id],
      );
      await conn.query(
        `INSERT INTO project_history (project_id, changed_by, action_type, field_name, old_value, new_value, reason)
         VALUES (?, ?, 'CHANGE_STATUS', 'status', ?, ?, ?)`,
        [id, actorId, oldStatus, newStatus, reason || null],
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async assignManager(projectId, { employee_id, manager_type, note }, actorId) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      if (manager_type === 'PRIMARY') {
        await conn.query(
          `UPDATE project_managers SET end_date = NOW(3) WHERE project_id = ? AND manager_type = 'PRIMARY' AND end_date IS NULL`,
          [projectId],
        );
      }
      const [res] = await conn.query(
        `INSERT INTO project_managers (project_id, employee_id, manager_type, assigned_by, note)
         VALUES (?, ?, ?, ?, ?)`,
        [projectId, employee_id, manager_type, actorId, note || null],
      );
      await conn.query(
        `INSERT INTO project_history (project_id, changed_by, action_type, new_value, reason)
         VALUES (?, ?, 'ASSIGN_MANAGER', ?, ?)`,
        [projectId, actorId, `${manager_type}: employee #${employee_id}`, note || null],
      );
      await conn.commit();
      return res.insertId;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async closeProject(id, actorId) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        `UPDATE projects SET status = 'DA_DONG', closed_at = NOW(3), closed_by = ? WHERE id = ?`,
        [actorId, id],
      );
      await conn.query(
        `INSERT INTO project_history (project_id, changed_by, action_type, field_name, old_value, new_value)
         VALUES (?, ?, 'CLOSE_PROJECT', 'status', 'HOAN_THANH', 'DA_DONG')`,
        [id, actorId],
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async findHistory(projectId) {
    return query(
      `SELECT ph.*, u.name AS changed_by_name
       FROM project_history ph
       INNER JOIN users u ON u.id = ph.changed_by
       WHERE ph.project_id = ?
       ORDER BY ph.created_at DESC, ph.id DESC`,
      [projectId],
    );
  },
};
