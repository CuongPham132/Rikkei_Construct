import { query, execute, pool } from '../../config/db.js';

export const accountsRepository = {
  async findAll({ page = 1, limit = 10, keyword, status }) {
    const conditions = [];
    const params = [];

    if (keyword) {
      conditions.push('(u.email LIKE ? OR u.name LIKE ?)');
      params.push(`%${keyword}%`, `%${keyword}%`);
    }
    if (status) {
      conditions.push('u.status = ?');
      params.push(status);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * limit;

    const rows = await query(
      `SELECT u.id, u.email, u.name, u.status, u.last_login_at, u.created_at,
              GROUP_CONCAT(r.id ORDER BY r.id) AS role_ids,
              GROUP_CONCAT(r.code ORDER BY r.id) AS role_codes,
              GROUP_CONCAT(r.name ORDER BY r.id SEPARATOR ', ') AS role_names
       FROM users u
       LEFT JOIN user_roles ur ON ur.user_id = u.id
       LEFT JOIN roles r ON r.id = ur.role_id
       ${where}
       GROUP BY u.id
       ORDER BY u.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );

    const [{ total }] = await query(`SELECT COUNT(*) AS total FROM users u ${where}`, params);

    const data = rows.map((r) => ({
      id: r.id,
      email: r.email,
      name: r.name,
      status: r.status,
      last_login_at: r.last_login_at,
      created_at: r.created_at,
      roleIds: r.role_ids ? r.role_ids.split(',').map(Number) : [],
      roles: r.role_codes ? r.role_codes.split(',') : [],
      roleNames: r.role_names || '',
    }));

    return { data, page, limit, total };
  },

  async updateProfile(id, { email, name }) {
    await execute('UPDATE users SET email = ?, name = ? WHERE id = ?', [email, name, id]);
  },

  async updateStatus(id, status) {
    await execute('UPDATE users SET status = ? WHERE id = ?', [status, id]);
  },

  async replaceRoles(userId, roleIds) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query('DELETE FROM user_roles WHERE user_id = ?', [userId]);
      if (roleIds.length > 0) {
        const values = roleIds.map((rid) => [userId, rid]);
        await conn.query('INSERT INTO user_roles (user_id, role_id) VALUES ?', [values]);
      }
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },
};
