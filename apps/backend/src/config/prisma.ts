import { PrismaClient } from '@prisma/client';
import { env, isProduction } from './env.js';

declare global {
  var __prisma: PrismaClient | undefined;
}

function getNormalizedDbUrl(): string {
  let url = env.DATABASE_URL.trim().replace(/^["']|["']$/g, '');
  if (url.startsWith('postgres://') || url.startsWith('postgresql://')) {
    if (!url.includes('sslmode=')) {
      url += url.includes('?') ? '&sslmode=require' : '?sslmode=require';
    }
    if (!url.includes('connect_timeout=')) {
      url += '&connect_timeout=15';
    }
  }
  return url;
}

export const prisma =
  globalThis.__prisma ??
  new PrismaClient({
    datasources: {
      db: { url: getNormalizedDbUrl() },
    },
    log: isProduction ? ['error', 'warn'] : ['error', 'warn'],
  });

if (!isProduction) {
  globalThis.__prisma = prisma;
}
