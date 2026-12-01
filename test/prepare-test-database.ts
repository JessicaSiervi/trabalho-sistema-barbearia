import { config } from 'dotenv';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { getTestDatabaseUrl } from './test-database-url.js';

config();

const sourceUrl = process.env.DATABASE_URL;
const testUrl = getTestDatabaseUrl(sourceUrl);
const prisma = new PrismaClient({
  adapter: new PrismaMariaDb(sourceUrl!),
});

async function main() {
  const existing = await prisma.$queryRawUnsafe<Array<{ SCHEMA_NAME: string }>>(
    "SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = 'sistema_barbearia_test'",
  );

  if (existing.length === 0) {
    await prisma.$executeRawUnsafe(
      'CREATE DATABASE `sistema_barbearia_test` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci',
    );
  }

  const prismaCli = resolve('node_modules', 'prisma', 'build', 'index.js');
  if (!existsSync(prismaCli)) {
    throw new Error('Prisma CLI não encontrado. Execute pnpm install antes.');
  }

  const result = spawnSync(process.execPath, [prismaCli, 'migrate', 'deploy'], {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: testUrl },
    stdio: 'inherit',
  });

  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Migrations do banco de testes falharam (código ${result.status ?? 'indisponível'}).`);
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
