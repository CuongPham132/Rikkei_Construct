import { z } from 'zod';

const password = z.string().min(8, 'Mật khẩu tối thiểu 8 ký tự').max(72, 'Mật khẩu tối đa 72 ký tự');

export const listAccountsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  keyword: z.string().trim().max(100).optional(),
  status: z.enum(['ACTIVE', 'LOCKED', 'INACTIVE']).optional(),
});

export const createAccountSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email không hợp lệ').max(255),
  password,
  name: z.string().trim().min(1, 'Tên không được để trống').max(100),
  roleIds: z.array(z.coerce.number().int().positive()).default([]),
});

export const updateAccountSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email không hợp lệ').max(255),
  name: z.string().trim().min(1, 'Tên không được để trống').max(100),
});

export const updateAccountStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'LOCKED', 'INACTIVE']),
  reason: z.string().trim().max(255).optional(),
});

export const assignAccountRolesSchema = z.object({
  roleIds: z.array(z.coerce.number().int().positive()),
});
