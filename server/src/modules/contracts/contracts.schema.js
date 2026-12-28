import { z } from 'zod';

export const createContractProposalSchema = z.object({
  project_id: z.coerce.number().int().positive(),
  contract_name: z.string().trim().min(1).max(255),
  customer_name: z.string().trim().min(1).max(255),
  proposed_value: z.coerce.number().min(0),
  start_date: z.string().trim().optional().nullable(),
  end_date: z.string().trim().optional().nullable(),
  contract_content: z.string().trim().optional().nullable(),
});

export const rejectContractSchema = z.object({
  review_note: z.string().trim().min(1, 'Vui lòng nhập lý do từ chối'),
});

export const createAppendixSchema = z.object({
  appendix_name: z.string().trim().min(1).max(255),
  content: z.string().trim().optional().nullable(),
  value_adjustment: z.coerce.number().default(0),
  new_end_date: z.string().trim().optional().nullable(),
});

export const updateContractStatusSchema = z.object({
  status: z.enum(['DANG_THUC_HIEN', 'TAM_DUNG', 'HOAN_THANH', 'HET_HAN', 'DA_THANH_LY']),
  reason: z.string().trim().optional().nullable(),
});
