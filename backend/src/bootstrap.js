import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { createDatabase } from './db/client.js';
import { setupDatabase } from './db/setup.js';

// CORS_ORIGIN admite uno o varios orígenes separados por comas (por ejemplo, la URL del frontend en producción).
export function parseCorsOrigin(value = 'http://localhost:5173') {
  const origins = value
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);
  return origins.includes('*') ? '*' : origins;
}

// Sin DATABASE_URL, en desarrollo los datos se guardan con PGlite en backend/.data/pglite.
const LOCAL_DATA_DIR = fileURLToPath(new URL('../.data/pglite', import.meta.url));

export async function createDatabaseFromEnv(env = process.env) {
  if (!env.DATABASE_URL && env.VERCEL) {
    throw new Error('Falta la variable DATABASE_URL. Conecte la base de datos Neon al proyecto en Vercel.');
  }
  const db = await createDatabase({ connectionString: env.DATABASE_URL, dataDir: env.PGLITE_DATA_DIR ?? LOCAL_DATA_DIR });
  await setupDatabase(db);
  return db;
}

export async function createConfiguredApp(env = process.env) {
  const db = await createDatabaseFromEnv(env);
  return createApp({ db, corsOrigin: parseCorsOrigin(env.CORS_ORIGIN) });
}
