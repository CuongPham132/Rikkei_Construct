import fs from 'node:fs/promises';
import { AppError } from '../../utils/AppError.js';
import { attachmentsRepository } from './attachments.repository.js';
import { systemLogsService } from '../system-logs/systemLogs.service.js';

export const attachmentsService = {
  async upload({ entityType, entityId, file }, userId, ipAddress) {
    if (!file) throw new AppError(400, 'FILE_REQUIRED', 'Vui lòng chọn tệp để tải lên');
    if (!entityType || !entityId) {
      await fs.unlink(file.path).catch(() => {});
      throw new AppError(400, 'INVALID_ENTITY', 'Thiếu thông tin đối tượng đính kèm (entityType, entityId)');
    }

    const id = await attachmentsRepository.create({
      entityType,
      entityId: Number(entityId),
      fileName: file.originalname,
      filePath: file.path,
      fileType: file.mimetype,
      fileSize: file.size,
      uploadedBy: userId,
    });

    await systemLogsService.record({
      userId,
      actionType: 'UPLOAD_ATTACHMENT',
      moduleCode: 'CN09',
      targetType: entityType,
      targetId: Number(entityId),
      description: `Tải lên tệp ${file.originalname}`,
      ipAddress,
    });

    return attachmentsRepository.findById(id);
  },

  async listByEntity(entityType, entityId) {
    return attachmentsRepository.findByEntity(entityType, Number(entityId));
  },

  async getForDownload(id) {
    const att = await attachmentsRepository.findById(id);
    if (!att) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy tệp đính kèm');
    return att;
  },

  async remove(id, actor, ipAddress) {
    const att = await attachmentsRepository.findById(id);
    if (!att) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy tệp đính kèm');
    if (att.uploaded_by !== actor.id && !actor.roles.includes('ADMIN')) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền xóa tệp này');
    }
    await attachmentsRepository.remove(id);
    await fs.unlink(att.file_path).catch(() => {});
    await systemLogsService.record({
      userId: actor.id,
      actionType: 'DELETE_ATTACHMENT',
      moduleCode: 'CN09',
      targetType: att.entity_type,
      targetId: att.entity_id,
      description: `Xóa tệp ${att.file_name}`,
      ipAddress,
    });
    return { message: 'Đã xóa tệp đính kèm' };
  },
};
