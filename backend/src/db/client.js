// Capa de acceso a datos con una interfaz mínima común:
//   query(sql, params) -> filas, exec(sql) -> varias sentencias, transaction(fn), close()
// Con DATABASE_URL se conecta a PostgreSQL (Neon en Vercel, o el contenedor de Docker).
// Sin DATABASE_URL usa PGlite: PostgreSQL real compilado a WebAssembly, ideal para
// desarrollo local y pruebas sin instalar nada.

// Los enteros grandes (COUNT, SUM) y NUMERIC llegan como texto por defecto; se convierten a número.
const INT8_OID = 20;
const NUMERIC_OID = 1700;

function wrap(executor) {
  return {
    query: async (text, params) => (await executor.query(text, params)).rows
  };
}

async function createPostgresClient(connectionString) {
  const { default: pg } = await import('pg');
  pg.types.setTypeParser(INT8_OID, Number);
  pg.types.setTypeParser(NUMERIC_OID, Number);
  const pool = new pg.Pool({
    connectionString,
    max: Number(process.env.DB_POOL_MAX ?? 5),
    idleTimeoutMillis: 10_000
  });

  return {
    ...wrap(pool),
    kind: 'postgres',
    exec: (sql) => pool.query(sql),
    async transaction(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn(wrap(client));
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },
    close: () => pool.end()
  };
}

async function createPGliteClient(dataDir) {
  const { PGlite } = await import('@electric-sql/pglite');
  const pglite = new PGlite({
    dataDir,
    parsers: { [INT8_OID]: Number, [NUMERIC_OID]: Number }
  });
  await pglite.waitReady;

  return {
    ...wrap(pglite),
    kind: 'pglite',
    exec: (sql) => pglite.exec(sql),
    transaction: (fn) => pglite.transaction((tx) => fn(wrap(tx))),
    close: () => pglite.close()
  };
}

/**
 * @param {{ connectionString?: string, dataDir?: string }} options
 *   dataDir solo aplica a PGlite: una carpeta para guardar los datos, o vacío para trabajar en memoria.
 */
export function createDatabase({ connectionString = process.env.DATABASE_URL, dataDir } = {}) {
  return connectionString ? createPostgresClient(connectionString) : createPGliteClient(dataDir);
}
