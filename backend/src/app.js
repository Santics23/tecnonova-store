import { readFileSync } from 'node:fs';
import cors from 'cors';
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { parse } from 'yaml';
import { createAuthMiddleware } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { createOrderRoutes } from './routes/orderRoutes.js';
import { createCategoryRoutes, createProductRoutes } from './routes/productRoutes.js';
import { createReportRoutes } from './routes/reportRoutes.js';
import { createSettingsRoutes } from './routes/settingsRoutes.js';
import { createWarrantyRoutes } from './routes/warrantyRoutes.js';
import { createAuthService } from './services/authService.js';
import { createOrderService } from './services/orderService.js';
import { createProductService } from './services/productService.js';
import { createReportService } from './services/reportService.js';
import { createWarrantyService } from './services/warrantyService.js';

const openApiDocument = parse(readFileSync(new URL('../openapi.yaml', import.meta.url), 'utf8'));

// db es el cliente de base de datos ya preparado con setupDatabase() (ver bootstrap.js).
export function createApp({ db, corsOrigin = 'http://localhost:5173' }) {
  const authService = createAuthService(db);
  const { authenticate, requireRole } = createAuthMiddleware(authService);
  const dependencies = {
    authService,
    productService: createProductService(db),
    orderService: createOrderService(db),
    warrantyService: createWarrantyService(db),
    reportService: createReportService(db),
    authenticate,
    requireRole
  };

  const app = express();
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json());

  app.get('/api/health', async (req, res) => {
    await db.query('SELECT 1');
    res.json({ status: 'ok', service: 'TecnoNova Store API', database: db.kind });
  });
  app.get('/api-docs/openapi.json', (req, res) => res.json(openApiDocument));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiDocument, { customSiteTitle: 'TecnoNova Store API' }));

  app.use('/api/settings', createSettingsRoutes());
  app.use('/api/auth', createAuthRoutes(dependencies));
  app.use('/api/categories', createCategoryRoutes(dependencies));
  app.use('/api/products', createProductRoutes(dependencies));
  app.use('/api/orders', createOrderRoutes(dependencies));
  app.use('/api/warranties', createWarrantyRoutes(dependencies));
  app.use('/api/reports', createReportRoutes(dependencies));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
