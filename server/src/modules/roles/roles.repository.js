import { query, pool } from '../../config/db.js';

export const rolesRepository = {
  async findAllWithPermissions() {
    const roles = await query('SELECT id, code, name, description, created_at FROM roles ORDER BY id ASC');
    const perms = await query(
      `SELECT rp.role_id, p.id, p.code, p.name, p.module_code, p.action
       FROM role_permissions rp
       INNER JOIN permissions p ON p.id = rp.permission_id
       ORDER BY p.module_code, p.id`,
    );

    const byRole = new Map();
    for (const p of perms) {
      if (!byRole.has(p.role_id)) byRole.set(p.role_id, []);
      byRole.get(p.role_id).push({
        id: p.id,
        code: p.code,
        name: p.name,
        module_code: p.module_code,
        action: p.action,
      });
    }

    return roles.map((r) => ({
      ...r,
      permissions: byRole.get(r.id) ?? [],
      permissionIds: (byRole.get(r.id) ?? []).map((p) => p.id),
    }));
  },

  async findById(id) {
    const rows = await query('SELECT id, code, name, description FROM roles WHERE id = ? LIMIT 1', [id]);
    return rows[0] ?? null;
  },

  async findAllPermissions() {
    return query('SELECT id, code, name, module_code, action, description FROM permissions ORDER BY module_code, id');
  },

  async replacePermissions(roleId, permissionIds) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query('DELETE FROM role_permissions WHERE role_id = ?', [roleId]);
      if (permissionIds.length > 0) {
        const values = permissionIds.map((pid) => [roleId, pid]);
        await conn.query('INSERT INTO role_permissions (role_id, permission_id) VALUES ?', [values]);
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
