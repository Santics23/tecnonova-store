import { Router } from 'express';

export function createReportRoutes({ reportService, authenticate, requireRole }) {
  const router = Router();

  router.get('/sales', authenticate, requireRole('admin'), (req, res) => {
    res.json(reportService.getSalesReport());
  });

  return router;
}
