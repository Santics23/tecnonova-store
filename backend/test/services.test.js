import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import { createSeedData } from '../src/data/seedData.js';
import { createAuthService } from '../src/services/authService.js';
import { calculateShipping, createOrderService } from '../src/services/orderService.js';
import { createProductService } from '../src/services/productService.js';
import { createReportService } from '../src/services/reportService.js';
import { createWarrantyService } from '../src/services/warrantyService.js';

let db;
let customer;

beforeEach(() => {
  db = createSeedData();
  customer = db.users.find((user) => user.role === 'customer');
});

describe('productService', () => {
  test('filtra por categoría y busca sin importar tildes', () => {
    const service = createProductService(db);
    const laptops = service.listProducts({ category: 'computadores', search: 'portatil' });
    assert.equal(laptops.length, 2);
    assert.ok(laptops.every((product) => product.category.slug === 'computadores'));
  });

  test('marca existencias bajas cuando stock <= minStock', () => {
    const product = createProductService(db).getProduct(7);
    assert.equal(product.lowStock, true);
  });

  test('rechaza existencias negativas', () => {
    assert.throws(() => createProductService(db).updateStock(1, -2), { status: 400 });
  });
});

describe('authService', () => {
  test('inicia sesión con credenciales válidas y no expone la contraseña', () => {
    const { token, user } = createAuthService(db).login({ email: 'cliente@tecnonova.co', password: 'Cliente123*' });
    assert.ok(token);
    assert.equal(user.passwordHash, undefined);
  });

  test('rechaza una contraseña incorrecta', () => {
    assert.throws(() => createAuthService(db).login({ email: 'cliente@tecnonova.co', password: 'otra' }), { status: 401 });
  });
});

describe('orderService', () => {
  test('crea el pedido, descuenta inventario y calcula el envío', () => {
    const service = createOrderService(db);
    const order = service.createOrder(customer, {
      items: [{ productId: 7, quantity: 2 }],
      paymentMethod: 'pse',
      deliveryMethod: 'shipping',
      address: 'Calle 11 # 10-25, Sogamoso'
    });
    assert.equal(order.number, 'TN-00001');
    assert.equal(order.status, 'paid');
    assert.equal(order.shipping, 15000);
    assert.equal(order.total, 59000 * 2 + 15000);
    assert.equal(db.products.find((product) => product.id === 7).stock, 2);
  });

  test('no permite vender más de lo que hay en bodega', () => {
    const service = createOrderService(db);
    assert.throws(
      () => service.createOrder(customer, { items: [{ productId: 12, quantity: 1 }], paymentMethod: 'card', deliveryMethod: 'pickup' }),
      { status: 409 }
    );
  });

  test('al cancelar devuelve las existencias', () => {
    const service = createOrderService(db);
    const order = service.createOrder(customer, { items: [{ productId: 4, quantity: 3 }], paymentMethod: 'card', deliveryMethod: 'pickup' });
    service.updateStatus(order.id, 'cancelled');
    assert.equal(db.products.find((product) => product.id === 4).stock, 12);
  });

  test('envío gratis desde 300.000', () => {
    assert.equal(calculateShipping(300000, 'shipping'), 0);
    assert.equal(calculateShipping(100000, 'pickup'), 0);
  });
});

describe('warrantyService y reportService', () => {
  test('registra garantía solo para productos del pedido y la refleja en el reporte', () => {
    const order = createOrderService(db).createOrder(customer, {
      items: [{ productId: 9, quantity: 1 }],
      paymentMethod: 'card',
      deliveryMethod: 'pickup'
    });
    const warrantyService = createWarrantyService(db);
    const warranty = warrantyService.createWarranty(customer, {
      orderNumber: order.number,
      productId: 9,
      description: 'El audífono izquierdo no suena'
    });
    assert.equal(warranty.caseNumber, 'GT-00001');
    assert.throws(
      () => warrantyService.createWarranty(customer, { orderNumber: order.number, productId: 1, description: 'Producto que no compró' }),
      { status: 400 }
    );
    const report = createReportService(db).getSalesReport();
    assert.equal(report.totalSales, 219000);
    assert.equal(report.topProducts[0].productId, 9);
  });
});
