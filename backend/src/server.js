import { createConfiguredApp } from './bootstrap.js';

const port = Number(process.env.PORT ?? 4000);

try {
  const app = await createConfiguredApp();
  app.listen(port, () => {
    console.log(`TecnoNova Store API en http://localhost:${port}`);
    console.log(`Documentación Swagger en http://localhost:${port}/api-docs`);
    console.log(process.env.DATABASE_URL ? 'Base de datos: PostgreSQL (DATABASE_URL)' : 'Base de datos: PGlite local en backend/.data/pglite');
  });
} catch (error) {
  console.error('No fue posible iniciar la API:', error);
  process.exit(1);
}
