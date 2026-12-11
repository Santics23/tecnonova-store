import { Router } from 'express';
import { getStoreSettings } from '../config/storeRules.js';

export function createSettingsRoutes() {
  const router = Router();

  router.get('/', (req, res) => {
    res.json(getStoreSettings());
  });

  return router;
}
