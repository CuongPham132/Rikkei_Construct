import { query, execute } from '../../config/db.js';

export const notificationsRepository = {
  async findByUser(userId, { page = 1, limit = 20 }) {
    const offset = (page - 1) * limit;
    const rows = await query(
      `SELECT id, user_id, title, content, is_read, created_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC
       LIMIT ? OFFSET ?`,
      [userId, limit, offset],
    );
    const [{ total }] = await query('SELECT COUNT(*) AS total FROM notifications WHERE user_id = ?', [userId]);
    return { data: rows, page, limit, total };
  },

  async countUnread(userId) {
    const [{ count }] = await query(
      'SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0',
      [userId],
    );
    return count;
  },

  async markRead(id, userId) {
    const result = await execute('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [id, userId]);
    return result.affectedRows > 0;
  },

  async markAllRead(userId) {
    await execute('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0', [userId]);
  },

  async create({ userId, title, content }) {
    const result = await execute('INSERT INTO notifications (user_id, title, content) VALUES (?, ?, ?)', [
      userId,
      title,
      content,
    ]);
    return result.insertId;
  },
};
