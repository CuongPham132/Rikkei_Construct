import { query, execute } from '../../config/db.js';

export const systemLogsRepository = {
  async create({ userId = null, actionType, moduleCode, targetType = null, targetId = null, description = null, ipAddress = null }) {
    const result = await execute(
      `INSERT INTO system_logs (user_id, action_type, module_code, target_type, target_id, description, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, actionType, moduleCode, targetType, targetId, description, ipAddress],
    );
    return result.insertId;
  },

  async findAll({ page = 1, limit = 20, moduleCode, actionType, userId }) {
    const conditions = [];
    const params = [];

    if (moduleCode) {
      conditions.push('l.module_code = ?');
      params.push(moduleCode);
    }
    if (actionType) {
      conditions.push('l.action_type = ?');
      params.push(actionType);
    }
    if (userId) {
      conditions.push('l.user_id = ?');
      params.push(userId);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * limit;

    const rows = await query(
      `SELECT l.id, l.user_id, u.email AS user_email, u.name AS user_name,
              l.action_type, l.module_code, l.target_type, l.target_id,
              l.description, l.ip_address, l.created_at
       FROM system_logs l
       LEFT JOIN users u ON u.id = l.user_id
       ${where}
       ORDER BY l.created_at DESC, l.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );

    const [{ total }] = await query(`SELECT COUNT(*) AS total FROM system_logs l ${where}`, params);
    return { data: rows, page, limit, total };
  },
};
