import { z } from 'zod';

const environmentSchema = z.object({
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().refine((value) => Buffer.byteLength(value, 'utf8') >= 32, {
    message: 'JWT_SECRET must be at least 32 bytes',
  }),
  JWT_EXPIRES_IN: z.string().min(1).default('1d'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LEARNING_FILES_STORAGE_DIR: z.string().min(1).default('storage/learning-files'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

export function validateEnvironment(environment: Record<string, unknown>) {
  return environmentSchema.parse(environment);
}
