import { z } from 'zod';

export const createBudgetSchema = z.object({
  project_id: z.coerce.number().int().positive(),
  total_budget: z.coerce.number().min(0),
});

export const createBudgetAdjustmentSchema = z.object({
  proposed_amount: z.coerce.number().min(0),
  reason: z.string().trim().min(1, 'Lý do điều chỉnh không được trống'),
});

export const createTransactionSchema = z.object({
  project_id: z.coerce.number().int().positive().optional().nullable(),
  category_id: z.coerce.number().int().positive(),
  transaction_type: z.enum(['INCOME', 'EXPENSE']),
  amount: z.coerce.number().positive('Số tiền phải lớn hơn 0'),
  transaction_date: z.string().trim().min(1),
  description: z.string().trim().min(1),
});

export const createAdvanceSchema = z.object({
  project_id: z.coerce.number().int().positive(),
  amount: z.coerce.number().positive('Số tiền tạm ứng phải lớn hơn 0'),
  reason: z.string().trim().min(1, 'Lý do tạm ứng không được trống'),
});

export const createSettlementSchema = z.object({
  settled_amount: z.coerce.number().min(0),
  note: z.string().trim().optional().nullable(),
});

export const createPayrollSchema = z.object({
  employee_id: z.coerce.number().int().positive(),
  payroll_month: z.coerce.number().int().min(1).max(12),
  payroll_year: z.coerce.number().int().min(2020).max(2100),
  base_salary: z.coerce.number().min(0),
  allowance_amount: z.coerce.number().min(0).default(0),
  deduction_amount: z.coerce.number().min(0).default(0),
});
