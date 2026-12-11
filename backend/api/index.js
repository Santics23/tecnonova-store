// Punto de entrada para Vercel: todas las rutas se redirigen aquí (ver vercel.json)
// y la aplicación Express atiende la petición. La app y la conexión se reutilizan
// mientras la función siga "caliente".
import { createConfiguredApp } from '../src/bootstrap.js';

let appPromise;

export default async function handler(req, res) {
  appPromise ??= createConfiguredApp().catch((error) => {
    appPromise = undefined;
    throw error;
  });
  const app = await appPromise;
  return app(req, res);
}
