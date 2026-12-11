import { seedDatabase } from '../data/seedData.js';
import { SCHEMA_SQL } from './schema.js';

// Número arbitrario para el bloqueo: evita que dos instancias (por ejemplo, funciones de Vercel
// que arrancan a la vez) creen las tablas o carguen los datos al mismo tiempo.
const SETUP_LOCK_ID = 727274;

const SCHEMA_STATEMENTS = SCHEMA_SQL.split(/;\s*\n/)
  .map((statement) => statement.trim())
  .filter(Boolean);

/**
 * Crea las tablas si no existen y carga los datos de ejemplo cuando la base está vacía.
 * Con reset: true borra todo y vuelve a empezar (útil para pruebas y demostraciones).
 */
export async function setupDatabase(db, { reset = false } = {}) {
  if (reset) {
    await db.exec('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  }
  await db.transaction(async (tx) => {
    await tx.query('SELECT pg_advisory_xact_lock($1)', [SETUP_LOCK_ID]);
    for (const statement of SCHEMA_STATEMENTS) {
      await tx.query(statement);
    }
    const [{ count }] = await tx.query('SELECT COUNT(*) AS count FROM categories');
    if (count === 0) {
      await seedDatabase(tx);
    }
  });
}
