import httpClient from './httpClient.js';

// Las reglas de la tienda cambian poco: se piden una vez y se reutilizan en toda la sesión.
let settingsPromise = null;

export function getStoreSettings() {
  settingsPromise ??= httpClient
    .get('/settings')
    .then(({ data }) => data)
    .catch((error) => {
      settingsPromise = null;
      throw error;
    });
  return settingsPromise;
}
