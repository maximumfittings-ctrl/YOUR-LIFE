import { PrismaClient } from '@prisma/client';

// One client per process. DATABASE_URL is read from backend/.env.
export const prisma = new PrismaClient();

export function isDbConfigured() {
  return Boolean(process.env.DATABASE_URL);
}
