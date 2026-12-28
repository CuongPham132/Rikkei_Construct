import { z } from 'zod';

export const listSystemLogsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  moduleCode: z.string().trim().max(30).optional(),
  actionType: z.string().trim().max(50).optional(),
  userId: z.coerce.number().int().positive().optional(),
});
