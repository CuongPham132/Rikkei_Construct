import { z } from 'zod';

export const PROJECT_STATUSES = [
  'CHO_CHUAN_BI',
  'DANG_CHUAN_BI',
  'DANG_THI_CONG',
  'TAM_DUNG',
  'HOAN_THANH',
  'DA_DONG',
];

export const listProposalsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.enum(['CHO_DUYET', 'DA_DUYET', 'TU_CHOI', 'DA_HUY']).optional(),
  keyword: z.string().trim().max(100).optional(),
});

export const createProposalSchema = z.object({
  project_name: z.string().trim().min(1, 'Tên công trình không được trống').max(255),
  investor_name: z.string().trim().max(255).optional().nullable(),
  investor_phone: z.string().trim().max(20).optional().nullable(),
  location: z.string().trim().min(1, 'Địa điểm không được trống').max(500),
  description: z.string().trim().optional().nullable(),
  estimated_value: z.coerce.number().min(0).default(0),
  expected_start_date: z.string().trim().optional().nullable(),
  expected_end_date: z.string().trim().optional().nullable(),
});

export const rejectProposalSchema = z.object({
  review_note: z.string().trim().min(1, 'Vui lòng nhập lý do từ chối'),
});

export const approveProposalSchema = z.object({
  review_note: z.string().trim().optional().nullable(),
});

export const listProjectsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.enum(PROJECT_STATUSES).optional(),
  keyword: z.string().trim().max(100).optional(),
});

export const updateProjectSchema = z.object({
  project_name: z.string().trim().min(1).max(255),
  investor_name: z.string().trim().max(255).optional().nullable(),
  investor_phone: z.string().trim().max(20).optional().nullable(),
  address: z.string().trim().min(1).max(500),
  start_date: z.string().trim().optional().nullable(),
  expected_end_date: z.string().trim().optional().nullable(),
  budget: z.coerce.number().min(0).default(0),
});

export const updateProjectStatusSchema = z.object({
  status: z.enum(['CHO_CHUAN_BI', 'DANG_CHUAN_BI', 'DANG_THI_CONG', 'TAM_DUNG', 'HOAN_THANH']),
  reason: z.string().trim().max(500).optional().nullable(),
});

export const assignManagerSchema = z.object({
  employee_id: z.coerce.number().int().positive(),
  manager_type: z.enum(['PRIMARY', 'SUPPORT']).default('PRIMARY'),
  note: z.string().trim().max(500).optional().nullable(),
});
