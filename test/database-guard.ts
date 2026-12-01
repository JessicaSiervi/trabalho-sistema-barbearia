import { config } from 'dotenv';
import { assertTestDatabase, getTestDatabaseUrl } from './test-database-url.js';

config();

process.env.DATABASE_URL = getTestDatabaseUrl(process.env.DATABASE_URL);
assertTestDatabase(process.env.DATABASE_URL);
