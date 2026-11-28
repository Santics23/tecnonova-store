import { badRequest, conflict, forbidden, notFound } from '../utils/httpError.js';

export const SHIPPING_COST = 15000;
export const FREE_SHIPPING_FROM = 300000;
export const PAYMENT_METHODS = ['card', 'pse', 'cash_on_delivery'];
export const DELIVERY_METHODS = ['pickup', 'shipping'];

const STATUS_TRANSITIONS = {
  pending: ['paid', 'cancelled'],
  paid: ['shipped', 'delivered', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: []
};

export function calculateShipping(subtotal, deliveryMethod) {
  if (deliveryMethod !== 'shipping' || subtotal >= FREE_SHIPPING_FROM) {
    return 0;
  }
  return SHIPPING_COST;
}

export function createOrderService(db) {
  function findOrder(id) {
    const order = db.orders.find((item) => item.id === Number(id));
    if (!order) {
      throw notFound('El pedido no existe');
    }
    return order;
  }

  function listOrders(user) {
    const orders = user.role === 'admin' ? db.orders : db.orders.filter((order) => order.userId === user.id);
    return [...orders].sort((a, b) => b.id - a.id);
  }

  function getOrder(id, user) {
    const order = findOrder(id);
    if (user.role !== 'admin' && order.userId !== user.id) {
      throw forbidden('El pedido pertenece a otro cliente');
    }
    return order;
  }

  function createOrder(user, { items, paymentMethod, deliveryMethod, address, phone } = {}) {
    if (!Array.isArray(items) || items.length === 0) {
      throw badRequest('El pedido debe tener al menos un producto');
    }
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      throw badRequest('Medio de pago no válido');
    }
    if (!DELIVERY_METHODS.includes(deliveryMethod)) {
      throw badRequest('Método de entrega no válido');
    }
    if (deliveryMethod === 'shipping' && !address?.trim()) {
      throw badRequest('La dirección es obligatoria para envíos');
    }
    if (paymentMethod === 'cash_on_delivery' && deliveryMethod !== 'shipping') {
      throw badRequest('El pago contra entrega solo aplica para envíos');
    }

    const orderItems = items.map(({ productId, quantity }) => {
      const product = db.products.find((item) => item.id === Number(productId));
      if (!product) {
        throw badRequest(`El producto ${productId} no existe`);
      }
      if (!Number.isInteger(quantity) || quantity < 1) {
        throw badRequest(`Cantidad no válida para ${product.name}`);
      }
      if (product.stock < quantity) {
        throw conflict(`No hay existencias suficientes de ${product.name} (disponibles: ${product.stock})`);
      }
      return { product, quantity };
    });

    orderItems.forEach(({ product, quantity }) => {
      product.stock -= quantity;
    });

    const subtotal = orderItems.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);
    const shipping = calculateShipping(subtotal, deliveryMethod);
    const id = Math.max(0, ...db.orders.map((order) => order.id)) + 1;
    const order = {
      id,
      number: `TN-${String(id).padStart(5, '0')}`,
      userId: user.id,
      customerName: user.name,
      items: orderItems.map(({ product, quantity }) => ({
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity,
        warrantyMonths: product.warrantyMonths
      })),
      subtotal,
      shipping,
      total: subtotal + shipping,
      paymentMethod,
      deliveryMethod,
      address: deliveryMethod === 'shipping' ? address.trim() : null,
      phone: phone?.trim() ?? null,
      status: paymentMethod === 'cash_on_delivery' ? 'pending' : 'paid',
      createdAt: new Date().toISOString()
    };
    db.orders.push(order);
    return order;
  }

  function updateStatus(id, status) {
    const order = findOrder(id);
    if (!STATUS_TRANSITIONS[order.status]?.includes(status)) {
      throw badRequest(`No se puede pasar de "${order.status}" a "${status}"`);
    }
    if (status === 'cancelled') {
      order.items.forEach(({ productId, quantity }) => {
        const product = db.products.find((item) => item.id === productId);
        if (product) {
          product.stock += quantity;
        }
      });
    }
    order.status = status;
    order.updatedAt = new Date().toISOString();
    return order;
  }

  return { listOrders, getOrder, createOrder, updateStatus };
}
