import { Router } from 'express';

export function createProductRoutes({ productService, authenticate, requireRole }) {
  const router = Router();

  router.get('/', async (req, res) => {
    res.json(await productService.listProducts(req.query));
  });

  router.get('/:id', async (req, res) => {
    res.json(await productService.getProduct(req.params.id));
  });

  router.post('/', authenticate, requireRole('admin'), async (req, res) => {
    res.status(201).json(await productService.createProduct(req.body));
  });

  router.patch('/:id/stock', authenticate, requireRole('admin'), async (req, res) => {
    res.json(await productService.updateStock(req.params.id, req.body?.stock));
  });

  return router;
}

export function createCategoryRoutes({ productService }) {
  const router = Router();

  router.get('/', async (req, res) => {
    res.json(await productService.listCategories());
  });

  return router;
}
