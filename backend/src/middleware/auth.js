import { forbidden, unauthorized } from '../utils/httpError.js';

export function createAuthMiddleware(authService) {
  function authenticate(req, res, next) {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    const user = scheme === 'Bearer' ? authService.findUserByToken(token) : null;
    if (!user) {
      return next(unauthorized());
    }
    req.user = user;
    req.token = token;
    return next();
  }

  function requireRole(...roles) {
    return (req, res, next) => (roles.includes(req.user?.role) ? next() : next(forbidden()));
  }

  return { authenticate, requireRole };
}
