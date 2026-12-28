import { AppError } from '../../utils/AppError.js';
import { notificationsRepository } from './notifications.repository.js';

export const notificationsService = {
  async list(userId, filters) {
    return notificationsRepository.findByUser(userId, filters);
  },

  async unreadCount(userId) {
    return { unreadCount: await notificationsRepository.countUnread(userId) };
  },

  async markRead(id, userId) {
    const ok = await notificationsRepository.markRead(id, userId);
    if (!ok) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy thông báo');
    return { message: 'Đã đánh dấu đã đọc' };
  },

  async markAllRead(userId) {
    await notificationsRepository.markAllRead(userId);
    return { message: 'Đã đánh dấu tất cả là đã đọc' };
  },
};
