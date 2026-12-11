import { createHash } from 'node:crypto';
import { badRequest, conflict, tooManyRequests, unauthorized } from '../utils/httpError.js';
import { isUniqueViolation } from '../utils/ids.js';
import { createToken, hashPassword, verifyPassword } from '../utils/password.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USER_COLUMNS = 'u.id, u.name, u.email, u.role';

export const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
export const MAX_LOGIN_ATTEMPTS = 5;
export const LOGIN_LOCK_MS = 15 * 60 * 1000;

// En la base de datos solo se guarda el hash del token.
function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function toPublicUser({ id, name, email, role }) {
  return { id, name, email, role };
}

export function createAuthService(db, { now = Date.now, sessionTtlMs = SESSION_TTL_MS } = {}) {
  const currentDate = () => new Date(now());

  async function createSession(user) {
    await db.query('DELETE FROM sessions WHERE expires_at <= $1', [currentDate()]);
    const token = createToken();
    const expiresAt = new Date(now() + sessionTtlMs);
    await db.query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [hashToken(token), user.id, expiresAt]);
    return { token, expiresAt: expiresAt.toISOString(), user: toPublicUser(user) };
  }

  // Bloquea temporalmente un correo tras varios intentos fallidos seguidos.
  async function assertNotLocked(email) {
    const [attempts] = await db.query('SELECT count, first_failure_at AS "firstFailureAt" FROM login_attempts WHERE email = $1', [email]);
    if (!attempts) {
      return;
    }
    const lockEndsAt = attempts.firstFailureAt.getTime() + LOGIN_LOCK_MS;
    if (now() > lockEndsAt) {
      await db.query('DELETE FROM login_attempts WHERE email = $1', [email]);
      return;
    }
    if (attempts.count >= MAX_LOGIN_ATTEMPTS) {
      const minutes = Math.ceil((lockEndsAt - now()) / 60000);
      throw tooManyRequests(`Demasiados intentos fallidos. Intente de nuevo en ${minutes} minuto(s)`);
    }
  }

  function registerFailure(email) {
    return db.query(
      `INSERT INTO login_attempts (email, count, first_failure_at) VALUES ($1, 1, $2)
       ON CONFLICT (email) DO UPDATE SET count = login_attempts.count + 1`,
      [email, currentDate()]
    );
  }

  async function register({ name, email, password } = {}) {
    if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
      throw badRequest('Nombre, correo y contraseña son obligatorios');
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      throw badRequest('El correo no tiene un formato válido');
    }
    if (password.length < 8) {
      throw badRequest('La contraseña debe tener al menos 8 caracteres');
    }
    try {
      const [user] = await db.query(
        `INSERT INTO users (name, email, role, password_hash) VALUES ($1, $2, 'customer', $3)
         RETURNING id, name, email, role`,
        [name.trim(), normalizedEmail, hashPassword(password)]
      );
      return createSession(user);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw conflict('Ya existe una cuenta con ese correo');
      }
      throw error;
    }
  }

  async function login({ email, password } = {}) {
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    await assertNotLocked(normalizedEmail);
    const [user] = await db.query(`SELECT ${USER_COLUMNS}, u.password_hash AS "passwordHash" FROM users u WHERE u.email = $1`, [
      normalizedEmail
    ]);
    if (!user || typeof password !== 'string' || !password || !verifyPassword(password, user.passwordHash)) {
      await registerFailure(normalizedEmail);
      throw unauthorized('Correo o contraseña incorrectos');
    }
    await db.query('DELETE FROM login_attempts WHERE email = $1', [normalizedEmail]);
    return createSession(user);
  }

  async function findUserByToken(token) {
    if (typeof token !== 'string' || !token) {
      return null;
    }
    const [user] = await db.query(
      `SELECT ${USER_COLUMNS} FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.expires_at > $2`,
      [hashToken(token), currentDate()]
    );
    return user ?? null;
  }

  async function logout(token) {
    await db.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
  }

  return { register, login, findUserByToken, logout };
}
