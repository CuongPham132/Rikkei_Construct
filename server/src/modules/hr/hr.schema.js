import { z } from 'zod';

export const listEmployeesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  keyword: z.string().trim().max(100).optional(),
  status: z.enum(['ACTIVE', 'ON_LEAVE', 'RESIGNED']).optional(),
});

export const createEmployeeSchema = z.object({
  employee_code: z.string().trim().min(1, 'Mã nhân viên không được trống').max(50),
  full_name: z.string().trim().min(1, 'Họ tên không được trống').max(150),
  phone: z.string().trim().max(20).optional().nullable(),
  email: z.string().trim().email('Email không hợp lệ').max(255).optional().nullable().or(z.literal('')),
  position: z.string().trim().max(100).optional().nullable(),
  department: z.string().trim().max(100).optional().nullable(),
  hire_date: z.string().trim().optional().nullable(),
  user_id: z.coerce.number().int().positive().optional().nullable(),
});

export const updateEmployeeSchema = createEmployeeSchema.omit({ employee_code: true });

export const updateEmployeeStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'ON_LEAVE', 'RESIGNED']),
});

export const listAssignmentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  project_id: z.coerce.number().int().positive().optional(),
  employee_id: z.coerce.number().int().positive().optional(),
  status: z.enum(['ACTIVE', 'ENDED']).optional(),
});

export const createAssignmentSchema = z.object({
  project_id: z.coerce.number().int().positive(),
  employee_id: z.coerce.number().int().positive(),
  role_in_project: z.string().trim().min(1, 'Nhập vai trò tại công trình').max(100),
  joined_at: z.string().trim().optional().nullable(),
  end_date: z.string().trim().optional().nullable(),
  note: z.string().trim().max(500).optional().nullable(),
});
