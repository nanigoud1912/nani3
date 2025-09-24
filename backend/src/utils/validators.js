import { z } from 'zod';

export const signupSchema = z.object({
  full_name: z.string().min(2).max(100),
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
});

export const createModuleSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10).max(2000),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  region: z.string().min(2).max(120).default('IN'),
  is_published: z.boolean().default(false),
});

export const upsertProgressSchema = z.object({
  module_id: z.string().uuid(),
  progress_percent: z.number().min(0).max(100),
  score: z.number().min(0).max(100).optional().nullable(),
  status: z.enum(['not_started', 'in_progress', 'completed']).default('in_progress'),
});