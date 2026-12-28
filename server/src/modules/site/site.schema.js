import { z } from 'zod';

export const createSiteSchema = z.object({
  project_id: z.coerce.number().int().positive(),
  site_name: z.string().trim().min(1, 'Tên công trường không được trống').max(255),
  address: z.string().trim().max(500).optional().nullable(),
  description: z.string().trim().optional().nullable(),
  start_date: z.string().trim().optional().nullable(),
  expected_end_date: z.string().trim().optional().nullable(),
});

export const createDiarySchema = z.object({
  site_id: z.coerce.number().int().positive(),
  diary_date: z.string().trim().min(1, 'Ngày ghi nhận không được trống'),
  weather: z.string().trim().max(100).optional().nullable(),
  work_description: z.string().trim().min(1, 'Nội dung công việc không được trống'),
  workforce_count: z.coerce.number().int().min(0).default(0),
  equipment_description: z.string().trim().optional().nullable(),
  material_description: z.string().trim().optional().nullable(),
  issues: z.string().trim().optional().nullable(),
});

export const createIncidentSchema = z.object({
  site_id: z.coerce.number().int().positive(),
  diary_id: z.coerce.number().int().positive().optional().nullable(),
  incident_title: z.string().trim().min(1, 'Tiêu đề sự cố không được trống').max(255),
  incident_description: z.string().trim().min(1, 'Mô tả sự cố không được trống'),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
});

export const updateIncidentStatusSchema = z.object({
  status: z.enum(['CHO_XU_LY', 'DANG_XU_LY', 'DA_XU_LY']),
  resolution_note: z.string().trim().optional().nullable(),
  reason: z.string().trim().optional().nullable(),
});

export const createAcceptanceSchema = z.object({
  site_id: z.coerce.number().int().positive(),
  work_category_id: z.coerce.number().int().positive().optional().nullable(),
  acceptance_name: z.string().trim().min(1, 'Tên biên bản nghiệm thu không được trống').max(255),
  acceptance_date: z.string().trim().min(1, 'Ngày nghiệm thu không được trống'),
  acceptance_content: z.string().trim().min(1, 'Nội dung nghiệm thu không được trống'),
  result: z.enum(['DAT', 'KHONG_DAT']),
  corrective_action: z.string().trim().optional().nullable(),
});
