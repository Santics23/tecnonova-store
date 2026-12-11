import { Router } from 'express';

export function createReportRoutes({ reportService, authenticate, requireRole }) {
  const router = Router();

  router.get('/sales', authenticate, requireRole('admin'), async (req, res) => {
    res.json(await reportService.getSalesReport());
  });

  return router;
}
