import { Router } from 'express';
import { toPublicUser } from '../services/authService.js';

export function createAuthRoutes({ authService, authenticate }) {
  const router = Router();

  router.post('/register', async (req, res) => {
    res.status(201).json(await authService.register(req.body));
  });

  router.post('/login', async (req, res) => {
    res.json(await authService.login(req.body));
  });

  router.get('/me', authenticate, (req, res) => {
    res.json(toPublicUser(req.user));
  });

  router.post('/logout', authenticate, async (req, res) => {
    await authService.logout(req.token);
    res.status(204).end();
  });

  return router;
}
