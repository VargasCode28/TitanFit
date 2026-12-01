import "server-only";

import { Pool } from "pg";

type GlobalWithPool = typeof globalThis & {
  titanFitPool?: Pool;
};

const globalWithPool = globalThis as GlobalWithPool;

export class DatabaseConfigurationError extends Error {}

export function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new DatabaseConfigurationError(
      "El servidor no está configurado. Define DATABASE_URL y AUTH_SECRET.",
    );
  }

  globalWithPool.titanFitPool ??= new Pool({ connectionString });
  return globalWithPool.titanFitPool;
}
