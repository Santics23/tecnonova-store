import { Router } from 'express';

export function createWarrantyRoutes({ warrantyService, authenticate, requireRole }) {
  const router = Router();

  router.use(authenticate);

  router.get('/', (req, res) => {
    res.json(warrantyService.listWarranties(req.user));
  });

  router.post('/', (req, res) => {
    res.status(201).json(warrantyService.createWarranty(req.user, req.body));
  });

  router.patch('/:id/status', requireRole('admin'), (req, res) => {
    res.json(warrantyService.updateStatus(req.params.id, req.body?.status));
  });

  return router;
}
