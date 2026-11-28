import { badRequest, conflict, unauthorized } from '../utils/httpError.js';
import { createToken, hashPassword, verifyPassword } from '../utils/password.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function toPublicUser(user) {
  const { passwordHash, ...publicUser } = user;
  return publicUser;
}

export function createAuthService(db) {
  function createSession(user) {
    const token = createToken();
    db.sessions.set(token, user.id);
    return { token, user: toPublicUser(user) };
  }

  function register({ name, email, password } = {}) {
    if (!name?.trim() || !email?.trim() || !password) {
      throw badRequest('Nombre, correo y contraseña son obligatorios');
    }
    if (!EMAIL_PATTERN.test(email)) {
      throw badRequest('El correo no tiene un formato válido');
    }
    if (password.length < 8) {
      throw badRequest('La contraseña debe tener al menos 8 caracteres');
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (db.users.some((user) => user.email === normalizedEmail)) {
      throw conflict('Ya existe una cuenta con ese correo');
    }
    const user = {
      id: Math.max(0, ...db.users.map((item) => item.id)) + 1,
      name: name.trim(),
      email: normalizedEmail,
      role: 'customer',
      passwordHash: hashPassword(password)
    };
    db.users.push(user);
    return createSession(user);
  }

  function login({ email, password } = {}) {
    const user = db.users.find((item) => item.email === email?.trim().toLowerCase());
    if (!user || !password || !verifyPassword(password, user.passwordHash)) {
      throw unauthorized('Correo o contraseña incorrectos');
    }
    return createSession(user);
  }

  function findUserByToken(token) {
    const userId = db.sessions.get(token);
    return db.users.find((user) => user.id === userId) ?? null;
  }

  function logout(token) {
    db.sessions.delete(token);
  }

  return { register, login, findUserByToken, logout };
}
