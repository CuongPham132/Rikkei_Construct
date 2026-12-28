import { query, execute } from '../../config/db.js';

const COLUMNS = 'id, email, password_hash, name, status, last_login_at, created_at';

export const usersRepository = {
  async findByEmail(email) {
    const rows = await query(`SELECT ${COLUMNS} FROM users WHERE email = ? LIMIT 1`, [email]);
    return rows[0] ?? null;
  },

  async findById(id) {
    const rows = await query(`SELECT ${COLUMNS} FROM users WHERE id = ? LIMIT 1`, [id]);
    return rows[0] ?? null;
  },

  async findByIdWithAccess(id) {
    const user = await this.findById(id);
    if (!user) return null;

    const roleRows = await query(
      `SELECT r.code
       FROM user_roles ur
       INNER JOIN roles r ON r.id = ur.role_id
       WHERE ur.user_id = ?`,
      [id],
    );

    const permRows = await query(
      `SELECT DISTINCT p.code
       FROM user_roles ur
       INNER JOIN role_permissions rp ON rp.role_id = ur.role_id
       INNER JOIN permissions p ON p.id = rp.permission_id
       WHERE ur.user_id = ?`,
      [id],
    );

    return {
      ...user,
      roles: roleRows.map((r) => r.code),
      permissions: permRows.map((p) => p.code),
    };
  },

  /** @returns {Promise<number>} insertId */
  async create({ email, passwordHash, name }) {
    const result = await execute('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)', [
      email,
      passwordHash,
      name,
    ]);
    return result.insertId;
  },

  async updateLastLogin(id) {
    await execute('UPDATE users SET last_login_at = NOW(3) WHERE id = ?', [id]);
  },

  async updatePasswordHash(id, passwordHash) {
    await execute('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, id]);
  },
};
