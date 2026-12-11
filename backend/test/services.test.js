import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { createDatabase } from '../src/db/client.js';
import { setupDatabase } from '../src/db/setup.js';
import { createAuthService, LOGIN_LOCK_MS, MAX_LOGIN_ATTEMPTS, SESSION_TTL_MS } from '../src/services/authService.js';
import { calculateShipping, createOrderService } from '../src/services/orderService.js';
import { createProductService } from '../src/services/productService.js';
import { createReportService } from '../src/services/reportService.js';
import { createWarrantyService } from '../src/services/warrantyService.js';

// Las pruebas usan PostgreSQL real (PGlite en memoria) y reinician los datos antes de cada caso.
let db;
let customer;

const stockOf = async (productId) => (await db.query('SELECT stock FROM products WHERE id = $1', [productId]))[0].stock;

before(async () => {
  db = await createDatabase({ connectionString: '' });
});

after(async () => {
  await db.close();
});

beforeEach(async () => {
  await setupDatabase(db, { reset: true });
  [customer] = await db.query(`SELECT id, name, email, role FROM users WHERE role = 'customer'`);
});

describe('productService', () => {
  test('filtra por categoría y busca sin importar tildes', async () => {
    const service = createProductService(db);
    const laptops = await service.listProducts({ category: 'computadores', search: 'portatil' });
    assert.equal(laptops.length, 2);
    assert.ok(laptops.every((product) => product.category.slug === 'computadores'));
    assert.equal((await service.listProducts({ search: 'PORTÁTIL' })).length, 2);
  });

  test('ordena por precio y filtra por rango', async () => {
    const service = createProductService(db);
    const products = await service.listProducts({ sort: 'price_asc', minPrice: '50000', maxPrice: '500000' });
    assert.ok(products.length > 0);
    assert.ok(products.every((product) => product.price >= 50000 && product.price <= 500000));
    assert.deepEqual(
      products.map((product) => product.price),
      [...products.map((product) => product.price)].sort((a, b) => a - b)
    );
  });

  test('marca existencias bajas cuando stock <= minStock', async () => {
    const product = await createProductService(db).getProduct(7);
    assert.equal(product.lowStock, true);
  });

  test('responde 404 con un ID que no es número', async () => {
    await assert.rejects(createProductService(db).getProduct('abc'), { status: 404 });
  });

  test('rechaza existencias negativas', async () => {
    await assert.rejects(createProductService(db).updateStock(1, -2), { status: 400 });
  });

  test('crea productos validando números y SKU duplicado', async () => {
    const service = createProductService(db);
    const base = { sku: 'TN-ACC-099', name: 'Base refrigerante', brand: 'Klip', categoryId: 4, price: '89000', stock: 5 };
    const product = await service.createProduct(base);
    assert.equal(product.price, 89000);
    assert.equal(product.id, 13);
    assert.equal(product.category.id, 4);
    await assert.rejects(service.createProduct({ ...base, sku: 'tn-acc-099' }), { status: 409 });
    await assert.rejects(service.createProduct({ ...base, sku: 'X1', price: -5 }), { status: 400 });
    await assert.rejects(service.createProduct({ ...base, sku: 'X2', price: 'abc' }), { status: 400 });
    await assert.rejects(service.createProduct({ ...base, sku: 'X3', stock: -1 }), { status: 400 });
    await assert.rejects(service.createProduct({ ...base, sku: 'X4', minStock: 1.5 }), { status: 400 });
    await assert.rejects(service.createProduct({ ...base, sku: 'X5', warrantyMonths: true }), { status: 400 });
    await assert.rejects(service.createProduct({ ...base, sku: 'X6', categoryId: 99 }), { status: 400 });
    await assert.rejects(service.createProduct({ ...base, sku: '   ' }), { status: 400 });
  });
});

describe('authService', () => {
  test('inicia sesión con credenciales válidas y no expone la contraseña', async () => {
    const service = createAuthService(db);
    const { token, user } = await service.login({ email: 'cliente@tecnonova.co', password: 'Cliente123*' });
    assert.ok(token);
    assert.equal(user.passwordHash, undefined);
    assert.equal((await service.findUserByToken(token)).email, 'cliente@tecnonova.co');
    const [stored] = await db.query('SELECT token_hash FROM sessions');
    assert.notEqual(stored.token_hash, token);
  });

  test('rechaza una contraseña incorrecta', async () => {
    await assert.rejects(createAuthService(db).login({ email: 'cliente@tecnonova.co', password: 'otra' }), { status: 401 });
  });

  test('registra clientes y evita correos repetidos', async () => {
    const service = createAuthService(db);
    const { user } = await service.register({ name: 'Laura', email: 'Laura@Correo.com', password: 'Segura123*' });
    assert.equal(user.email, 'laura@correo.com');
    assert.equal(user.role, 'customer');
    await assert.rejects(service.register({ name: 'Otra', email: 'laura@correo.com', password: 'Segura123*' }), { status: 409 });
  });

  test('la sesión expira después del tiempo configurado', async () => {
    let clock = Date.now();
    const service = createAuthService(db, { now: () => clock });
    const { token } = await service.login({ email: 'cliente@tecnonova.co', password: 'Cliente123*' });
    assert.equal((await service.findUserByToken(token)).email, 'cliente@tecnonova.co');
    clock += SESSION_TTL_MS;
    assert.equal(await service.findUserByToken(token), null);
  });

  test('cerrar sesión invalida el token', async () => {
    const service = createAuthService(db);
    const { token } = await service.login({ email: 'cliente@tecnonova.co', password: 'Cliente123*' });
    await service.logout(token);
    assert.equal(await service.findUserByToken(token), null);
  });

  test('bloquea el inicio de sesión tras varios intentos fallidos', async () => {
    let clock = Date.now();
    const service = createAuthService(db, { now: () => clock });
    const credentials = { email: 'cliente@tecnonova.co', password: 'incorrecta' };
    for (let attempt = 0; attempt < MAX_LOGIN_ATTEMPTS; attempt += 1) {
      await assert.rejects(service.login(credentials), { status: 401 });
    }
    await assert.rejects(service.login({ ...credentials, password: 'Cliente123*' }), { status: 429 });
    clock += LOGIN_LOCK_MS + 1;
    assert.ok((await service.login({ ...credentials, password: 'Cliente123*' })).token);
  });
});

describe('orderService', () => {
  test('crea el pedido, descuenta inventario y calcula el envío', async () => {
    const service = createOrderService(db);
    const order = await service.createOrder(customer, {
      items: [{ productId: 7, quantity: 2 }],
      paymentMethod: 'pse',
      deliveryMethod: 'shipping',
      address: 'Calle 11 # 10-25, Sogamoso'
    });
    assert.equal(order.number, 'TN-00001');
    assert.equal(order.status, 'paid');
    assert.equal(order.shipping, 15000);
    assert.equal(order.total, 59000 * 2 + 15000);
    assert.deepEqual(order.items.map(({ productId, quantity }) => ({ productId, quantity })), [{ productId: 7, quantity: 2 }]);
    assert.equal(await stockOf(7), 2);
  });

  test('no permite vender más de lo que hay en bodega', async () => {
    const service = createOrderService(db);
    await assert.rejects(
      service.createOrder(customer, { items: [{ productId: 12, quantity: 1 }], paymentMethod: 'card', deliveryMethod: 'pickup' }),
      { status: 409 }
    );
  });

  test('si un producto no alcanza, no descuenta ninguno (transacción)', async () => {
    const service = createOrderService(db);
    const before = await stockOf(1);
    await assert.rejects(
      service.createOrder(customer, {
        items: [{ productId: 1, quantity: 1 }, { productId: 12, quantity: 1 }],
        paymentMethod: 'card',
        deliveryMethod: 'pickup'
      }),
      { status: 409 }
    );
    assert.equal(await stockOf(1), before);
    assert.equal((await db.query('SELECT COUNT(*) AS count FROM orders'))[0].count, 0);
  });

  test('valida las existencias sobre la suma de líneas repetidas del mismo producto', async () => {
    const service = createOrderService(db);
    await assert.rejects(
      service.createOrder(customer, {
        items: [{ productId: 2, quantity: 3 }, { productId: 2, quantity: 3 }],
        paymentMethod: 'card',
        deliveryMethod: 'pickup'
      }),
      { status: 409 }
    );
    assert.equal(await stockOf(2), 3);

    const order = await service.createOrder(customer, {
      items: [{ productId: 2, quantity: 1 }, { productId: 2, quantity: 2 }],
      paymentMethod: 'card',
      deliveryMethod: 'pickup'
    });
    assert.equal(order.items.length, 1);
    assert.equal(order.items[0].quantity, 3);
    assert.equal(await stockOf(2), 0);
  });

  test('al cancelar devuelve las existencias y no permite cancelar dos veces', async () => {
    const service = createOrderService(db);
    const order = await service.createOrder(customer, { items: [{ productId: 4, quantity: 3 }], paymentMethod: 'card', deliveryMethod: 'pickup' });
    const cancelled = await service.updateStatus(order.id, 'cancelled');
    assert.equal(cancelled.status, 'cancelled');
    assert.ok(cancelled.updatedAt);
    assert.equal(await stockOf(4), 12);
    await assert.rejects(service.updateStatus(order.id, 'cancelled'), { status: 400 });
    assert.equal(await stockOf(4), 12);
  });

  test('un cliente no puede ver pedidos de otro', async () => {
    const service = createOrderService(db);
    const order = await service.createOrder(customer, { items: [{ productId: 4, quantity: 1 }], paymentMethod: 'card', deliveryMethod: 'pickup' });
    await assert.rejects(service.getOrder(order.id, { id: 999, role: 'customer' }), { status: 403 });
    assert.equal((await service.listOrders({ id: 999, role: 'customer' })).length, 0);
    assert.equal((await service.listOrders({ id: 1, role: 'admin' })).length, 1);
  });

  test('envío gratis desde 300.000', () => {
    assert.equal(calculateShipping(300000, 'shipping'), 0);
    assert.equal(calculateShipping(100000, 'pickup'), 0);
  });
});

describe('warrantyService y reportService', () => {
  test('registra garantía solo para productos del pedido y la refleja en el reporte', async () => {
    const order = await createOrderService(db).createOrder(customer, {
      items: [{ productId: 9, quantity: 1 }],
      paymentMethod: 'card',
      deliveryMethod: 'pickup'
    });
    const warrantyService = createWarrantyService(db);
    const warranty = await warrantyService.createWarranty(customer, {
      orderNumber: order.number,
      productId: 9,
      description: 'El audífono izquierdo no suena'
    });
    assert.equal(warranty.caseNumber, 'GT-00001');
    assert.equal(warranty.orderNumber, order.number);
    await assert.rejects(
      warrantyService.createWarranty(customer, { orderNumber: order.number, productId: 1, description: 'Producto que no compró' }),
      { status: 400 }
    );
    await assert.rejects(warrantyService.updateStatus(warranty.id, 'resolved'), { status: 400 });
    await warrantyService.updateStatus(warranty.id, 'in_review');
    const resolved = await warrantyService.updateStatus(warranty.id, 'resolved');
    assert.equal(resolved.status, 'resolved');
    await assert.rejects(warrantyService.updateStatus(warranty.id, 'received'), { status: 400 });

    const report = await createReportService(db).getSalesReport();
    assert.equal(report.totalSales, 219000);
    assert.equal(report.ordersCount, 1);
    assert.equal(report.topProducts[0].productId, 9);
    assert.equal(report.topProducts[0].revenue, 219000);
    assert.ok(report.lowStock.some((product) => product.id === 7));
  });
});
