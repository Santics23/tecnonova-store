import { Router } from 'express';

export function createOrderRoutes({ orderService, authenticate, requireRole }) {
  const router = Router();

  router.use(authenticate);

  router.get('/', (req, res) => {
    res.json(orderService.listOrders(req.user));
  });

  router.get('/:id', (req, res) => {
    res.json(orderService.getOrder(req.params.id, req.user));
  });

  router.post('/', (req, res) => {
    res.status(201).json(orderService.createOrder(req.user, req.body));
  });

  router.patch('/:id/status', requireRole('admin'), (req, res) => {
    res.json(orderService.updateStatus(req.params.id, req.body?.status));
  });

  return router;
}
