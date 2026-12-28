import { z } from 'zod';

export const reportFilterSchema = z.object({
  project_id: z.coerce.number().int().positive().optional(),
  start_date: z.string().trim().optional(),
  end_date: z.string().trim().optional(),
  status: z.string().trim().max(30).optional(),
});
