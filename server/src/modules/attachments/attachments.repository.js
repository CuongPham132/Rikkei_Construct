import { query, execute } from '../../config/db.js';

export const attachmentsRepository = {
  async create({ entityType, entityId, fileName, filePath, fileType, fileSize, uploadedBy }) {
    const result = await execute(
      `INSERT INTO attachments (entity_type, entity_id, file_name, file_path, file_type, file_size, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [entityType, entityId, fileName, filePath, fileType, fileSize, uploadedBy],
    );
    return result.insertId;
  },

  async findByEntity(entityType, entityId) {
    return query(
      `SELECT a.id, a.entity_type, a.entity_id, a.file_name, a.file_type, a.file_size, a.uploaded_by, u.name AS uploaded_by_name, a.created_at
       FROM attachments a
       LEFT JOIN users u ON u.id = a.uploaded_by
       WHERE a.entity_type = ? AND a.entity_id = ?
       ORDER BY a.created_at DESC`,
      [entityType, entityId],
    );
  },

  async findById(id) {
    const rows = await query('SELECT * FROM attachments WHERE id = ? LIMIT 1', [id]);
    return rows[0] ?? null;
  },

  async remove(id) {
    const result = await execute('DELETE FROM attachments WHERE id = ?', [id]);
    return result.affectedRows > 0;
  },
};
