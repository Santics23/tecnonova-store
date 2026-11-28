import { createApp } from './app.js';

const port = Number(process.env.PORT ?? 4000);
const app = createApp({ corsOrigin: process.env.CORS_ORIGIN ?? '*' });

app.listen(port, () => {
  console.log(`TecnoNova Store API en http://localhost:${port}`);
  console.log(`Documentación Swagger en http://localhost:${port}/api-docs`);
});
