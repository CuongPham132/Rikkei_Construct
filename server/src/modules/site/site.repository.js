import { query, execute, pool } from '../../config/db.js';

export const siteRepository = {
  async findSites({ projectId }) {
    const where = projectId ? 'WHERE cs.project_id = ?' : '';
    const params = projectId ? [projectId] : [];
    return query(
      `SELECT cs.*, p.project_code, p.project_name
       FROM construction_sites cs
       INNER JOIN projects p ON p.id = cs.project_id
       ${where}
       ORDER BY cs.id DESC`,
      params,
    );
  },

  async findSiteById(id) {
    const rows = await query(
      `SELECT cs.*, p.project_code, p.project_name
       FROM construction_sites cs
       INNER JOIN projects p ON p.id = cs.project_id
       WHERE cs.id = ? LIMIT 1`,
      [id],
    );
    return rows[0] ?? null;
  },

  async createSite(data) {
    const code = `CTRG-${Date.now().toString().slice(-6)}`;
    const res = await execute(
      `INSERT INTO construction_sites (project_id, site_code, site_name, address, description, start_date, expected_end_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [data.project_id, code, data.site_name, data.address || null, data.description || null, data.start_date || null, data.expected_end_date || null],
    );
    return res.insertId;
  },

  async findDiaries({ siteId, projectId }) {
    const conditions = [];
    const params = [];
    if (siteId) { conditions.push('sd.site_id = ?'); params.push(siteId); }
    if (projectId) { conditions.push('sd.project_id = ?'); params.push(projectId); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    return query(
      `SELECT sd.*, cs.site_name, u.name AS created_by_name
       FROM site_diaries sd
       INNER JOIN construction_sites cs ON cs.id = sd.site_id
       INNER JOIN users u ON u.id = sd.created_by
       ${where}
       ORDER BY sd.diary_date DESC, sd.id DESC`,
      params,
    );
  },

  async createDiary(data, projectId, createdBy) {
    const code = `NK-${Date.now().toString().slice(-6)}`;
    const res = await execute(
      `INSERT INTO site_diaries (site_id, project_id, diary_code, diary_date, weather, work_description, workforce_count, equipment_description, material_description, issues, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.site_id,
        projectId,
        code,
        data.diary_date,
        data.weather || null,
        data.work_description,
        data.workforce_count ?? 0,
        data.equipment_description || null,
        data.material_description || null,
        data.issues || null,
        createdBy,
      ],
    );
    return res.insertId;
  },

  async findIncidents({ siteId, status }) {
    const conditions = [];
    const params = [];
    if (siteId) { conditions.push('si.site_id = ?'); params.push(siteId); }
    if (status) { conditions.push('si.status = ?'); params.push(status); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    return query(
      `SELECT si.*, cs.site_name, u.name AS reported_by_name
       FROM site_incidents si
       INNER JOIN construction_sites cs ON cs.id = si.site_id
       INNER JOIN users u ON u.id = si.reported_by
       ${where}
       ORDER BY si.id DESC`,
      params,
    );
  },

  async findIncidentById(id) {
    const rows = await query('SELECT * FROM site_incidents WHERE id = ? LIMIT 1', [id]);
    return rows[0] ?? null;
  },

  async createIncident(data, reportedBy) {
    const code = `SC-${Date.now().toString().slice(-6)}`;
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [res] = await conn.query(
        `INSERT INTO site_incidents (site_id, diary_id, incident_code, incident_title, incident_description, severity, reported_by, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'CHO_XU_LY')`,
        [data.site_id, data.diary_id || null, code, data.incident_title, data.incident_description, data.severity, reportedBy],
      );
      const id = res.insertId;
      await conn.query(
        `INSERT INTO incident_history (incident_id, changed_by, old_status, new_status, action_description)
         VALUES (?, ?, NULL, 'CHO_XU_LY', 'Báo cáo sự cố mới')`,
        [id, reportedBy],
      );
      await conn.commit();
      return id;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async updateIncidentStatus(id, oldStatus, { status, resolution_note, reason }, actorId) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        `UPDATE site_incidents
         SET status = ?, resolution_note = COALESCE(?, resolution_note), resolved_at = IF(? = 'DA_XU_LY', NOW(3), resolved_at)
         WHERE id = ?`,
        [status, resolution_note || null, status, id],
      );
      await conn.query(
        `INSERT INTO incident_history (incident_id, changed_by, old_status, new_status, action_description, reason)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id, actorId, oldStatus, status, resolution_note || null, reason || null],
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async findAcceptances({ siteId, projectId }) {
    const conditions = [];
    const params = [];
    if (siteId) { conditions.push('ar.site_id = ?'); params.push(siteId); }
    if (projectId) { conditions.push('ar.project_id = ?'); params.push(projectId); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    return query(
      `SELECT ar.*, cs.site_name, wc.name AS category_name, u.name AS created_by_name
       FROM acceptance_records ar
       INNER JOIN construction_sites cs ON cs.id = ar.site_id
       LEFT JOIN work_categories wc ON wc.id = ar.work_category_id
       INNER JOIN users u ON u.id = ar.created_by
       ${where}
       ORDER BY ar.acceptance_date DESC, ar.id DESC`,
      params,
    );
  },

  async createAcceptance(data, projectId, createdBy) {
    const code = `NT-${Date.now().toString().slice(-6)}`;
    const res = await execute(
      `INSERT INTO acceptance_records (site_id, project_id, work_category_id, acceptance_code, acceptance_name, acceptance_date, acceptance_content, result, corrective_action, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.site_id,
        projectId,
        data.work_category_id || null,
        code,
        data.acceptance_name,
        data.acceptance_date,
        data.acceptance_content,
        data.result,
        data.corrective_action || null,
        createdBy,
      ],
    );
    return res.insertId;
  },
};
