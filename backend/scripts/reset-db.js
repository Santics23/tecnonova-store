// Borra todas las tablas y vuelve a cargar los datos de ejemplo.
// Uso: npm run db:reset   (usa DATABASE_URL si está definida; si no, la base PGlite local)
import { createDatabase } from '../src/db/client.js';
import { setupDatabase } from '../src/db/setup.js';
import { fileURLToPath } from 'node:url';

const db = await createDatabase({
  connectionString: process.env.DATABASE_URL,
  dataDir: process.env.PGLITE_DATA_DIR ?? fileURLToPath(new URL('../.data/pglite', import.meta.url))
});
await setupDatabase(db, { reset: true });
await db.close();
console.log('Base de datos reiniciada con los datos de ejemplo.');
