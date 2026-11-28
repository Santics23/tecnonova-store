import { Router } from 'express';

export function createProductRoutes({ productService, authenticate, requireRole }) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json(productService.listProducts(req.query));
  });

  router.get('/:id', (req, res) => {
    res.json(productService.getProduct(req.params.id));
  });

  router.post('/', authenticate, requireRole('admin'), (req, res) => {
    res.status(201).json(productService.createProduct(req.body));
  });

  router.patch('/:id/stock', authenticate, requireRole('admin'), (req, res) => {
    res.json(productService.updateStock(req.params.id, req.body?.stock));
  });

  return router;
}

export function createCategoryRoutes({ productService }) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json(productService.listCategories());
  });

  return router;
}
