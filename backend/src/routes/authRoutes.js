import { Router } from 'express';
import { toPublicUser } from '../services/authService.js';

export function createAuthRoutes({ authService, authenticate }) {
  const router = Router();

  router.post('/register', (req, res) => {
    res.status(201).json(authService.register(req.body));
  });

  router.post('/login', (req, res) => {
    res.json(authService.login(req.body));
  });

  router.get('/me', authenticate, (req, res) => {
    res.json(toPublicUser(req.user));
  });

  router.post('/logout', authenticate, (req, res) => {
    authService.logout(req.token);
    res.status(204).end();
  });

  return router;
}
