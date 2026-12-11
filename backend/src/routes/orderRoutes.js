import { Router } from 'express';

export function createOrderRoutes({ orderService, authenticate, requireRole }) {
  const router = Router();

  router.use(authenticate);

  router.get('/', async (req, res) => {
    res.json(await orderService.listOrders(req.user));
  });

  router.get('/:id', async (req, res) => {
    res.json(await orderService.getOrder(req.params.id, req.user));
  });

  router.post('/', async (req, res) => {
    res.status(201).json(await orderService.createOrder(req.user, req.body));
  });

  router.patch('/:id/status', requireRole('admin'), async (req, res) => {
    res.json(await orderService.updateStatus(req.params.id, req.body?.status));
  });

  return router;
}
