import { notFound } from './httpError.js';

// Convierte el ID de la URL en entero; si no es válido se responde 404 en lugar de llegar a la base de datos.
export function parseId(value, message) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw notFound(message);
  }
  return id;
}

export function isUniqueViolation(error) {
  return error?.code === '23505';
}
