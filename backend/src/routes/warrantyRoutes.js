import { Router } from 'express';

export function createWarrantyRoutes({ warrantyService, authenticate, requireRole }) {
  const router = Router();

  router.use(authenticate);

  router.get('/', async (req, res) => {
    res.json(await warrantyService.listWarranties(req.user));
  });

  router.post('/', async (req, res) => {
    res.status(201).json(await warrantyService.createWarranty(req.user, req.body));
  });

  router.patch('/:id/status', requireRole('admin'), async (req, res) => {
    res.json(await warrantyService.updateStatus(req.params.id, req.body?.status));
  });

  return router;
}
