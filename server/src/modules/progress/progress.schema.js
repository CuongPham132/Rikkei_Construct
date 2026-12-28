import { z } from 'zod';

export const createWorkCategorySchema = z.object({
  project_id: z.coerce.number().int().positive(),
  name: z.string().trim().min(1, 'Tên hạng mục không được trống').max(200),
  description: z.string().trim().optional().nullable(),
  sort_order: z.coerce.number().int().default(0),
});

export const createTaskSchema = z.object({
  project_id: z.coerce.number().int().positive(),
  work_category_id: z.coerce.number().int().positive(),
  title: z.string().trim().min(1, 'Tên công việc không được trống').max(255),
  description: z.string().trim().optional().nullable(),
  start_date: z.string().trim().optional().nullable(),
  end_date: z.string().trim().optional().nullable(),
  is_extra: z.boolean().default(false),
  extra_reason: z.string().trim().optional().nullable(),
});

export const assignTaskSchema = z.object({
  employee_id: z.coerce.number().int().positive(),
  reason: z.string().trim().max(500).optional().nullable(),
});

export const updateProgressSchema = z.object({
  progress_percent: z.coerce.number().int().min(0).max(100),
  status: z.enum(['TODO', 'IN_PROGRESS', 'PAUSED', 'DONE']),
  note: z.string().trim().max(1000).optional().nullable(),
});

export const createTaskReportSchema = z.object({
  report_content: z.string().trim().min(1, 'Nội dung báo cáo không được trống'),
  difficulty: z.string().trim().optional().nullable(),
  proposed_solution: z.string().trim().optional().nullable(),
});

export const adjustDeadlineSchema = z.object({
  start_date: z.string().trim().optional().nullable(),
  end_date: z.string().trim().min(1, 'Ngày kết thúc mới không được trống'),
  reason: z.string().trim().min(1, 'Lý do điều chỉnh không được trống'),
});
