import {
  calculateShipping,
  DELIVERY_METHODS,
  FREE_SHIPPING_FROM,
  ORDER_STATUS_TRANSITIONS,
  PAYMENT_METHODS,
  SHIPPING_COST
} from '../config/storeRules.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/httpError.js';
import { parseId } from '../utils/ids.js';

export { calculateShipping, DELIVERY_METHODS, FREE_SHIPPING_FROM, PAYMENT_METHODS, SHIPPING_COST };

const ORDER_SELECT = `
  SELECT o.id, o.number, o.user_id AS "userId", o.customer_name AS "customerName",
         o.subtotal, o.shipping, o.total, o.payment_method AS "paymentMethod",
         o.delivery_method AS "deliveryMethod", o.address, o.phone, o.status,
         o.created_at AS "createdAt", o.updated_at AS "updatedAt",
         COALESCE((
           SELECT json_agg(json_build_object(
                    'productId', i.product_id, 'name', i.name, 'price', i.price,
                    'quantity', i.quantity, 'warrantyMonths', i.warranty_months
                  ) ORDER BY i.product_id)
           FROM order_items i WHERE i.order_id = o.id
         ), '[]'::json) AS items
  FROM orders o`;

// Agrupa las líneas por producto para que las existencias se validen sobre la cantidad total pedida.
function groupItems(items) {
  const quantities = new Map();
  items.forEach((item) => {
    const productId = Number(item?.productId);
    if (!Number.isSafeInteger(productId) || productId < 1) {
      throw badRequest(`El producto ${item?.productId} no existe`);
    }
    if (!Number.isSafeInteger(item.quantity) || item.quantity < 1) {
      throw badRequest(`Cantidad no válida para el producto ${productId}`);
    }
    quantities.set(productId, (quantities.get(productId) ?? 0) + item.quantity);
  });
  // Orden fijo por ID para que dos pedidos simultáneos bloqueen las filas en el mismo orden (evita interbloqueos).
  return [...quantities].sort(([a], [b]) => a - b).map(([productId, quantity]) => ({ productId, quantity }));
}

export function createOrderService(db) {
  async function findOrder(executor, id) {
    const [order] = await executor.query(`${ORDER_SELECT} WHERE o.id = $1`, [id]);
    if (!order) {
      throw notFound('El pedido no existe');
    }
    return order;
  }

  function listOrders(user) {
    return user.role === 'admin'
      ? db.query(`${ORDER_SELECT} ORDER BY o.id DESC`)
      : db.query(`${ORDER_SELECT} WHERE o.user_id = $1 ORDER BY o.id DESC`, [user.id]);
  }

  async function getOrder(id, user) {
    const order = await findOrder(db, parseId(id, 'El pedido no existe'));
    if (user.role !== 'admin' && order.userId !== user.id) {
      throw forbidden('El pedido pertenece a otro cliente');
    }
    return order;
  }

  async function createOrder(user, { items, paymentMethod, deliveryMethod, address, phone } = {}) {
    if (!Array.isArray(items) || items.length === 0) {
      throw badRequest('El pedido debe tener al menos un producto');
    }
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      throw badRequest('Medio de pago no válido');
    }
    if (!DELIVERY_METHODS.includes(deliveryMethod)) {
      throw badRequest('Método de entrega no válido');
    }
    if (deliveryMethod === 'shipping' && (typeof address !== 'string' || !address.trim())) {
      throw badRequest('La dirección es obligatoria para envíos');
    }
    if (paymentMethod === 'cash_on_delivery' && deliveryMethod !== 'shipping') {
      throw badRequest('El pago contra entrega solo aplica para envíos');
    }
    const requested = groupItems(items);

    // Todo el pedido ocurre en una transacción: si un producto no alcanza, no se descuenta nada.
    return db.transaction(async (tx) => {
      const lines = [];
      for (const { productId, quantity } of requested) {
        // El descuento es atómico: solo se aplica si hay existencias suficientes en ese momento.
        const [product] = await tx.query(
          `UPDATE products SET stock = stock - $2
           WHERE id = $1 AND stock >= $2
           RETURNING id, name, price, warranty_months AS "warrantyMonths"`,
          [productId, quantity]
        );
        if (!product) {
          const [existing] = await tx.query('SELECT name, stock FROM products WHERE id = $1', [productId]);
          if (!existing) {
            throw badRequest(`El producto ${productId} no existe`);
          }
          throw conflict(`No hay existencias suficientes de ${existing.name} (disponibles: ${existing.stock})`);
        }
        lines.push({ product, quantity });
      }

      const subtotal = lines.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);
      const shipping = calculateShipping(subtotal, deliveryMethod);
      const [{ id }] = await tx.query(
        `INSERT INTO orders (user_id, customer_name, subtotal, shipping, total, payment_method, delivery_method, address, phone, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id`,
        [
          user.id,
          user.name,
          subtotal,
          shipping,
          subtotal + shipping,
          paymentMethod,
          deliveryMethod,
          deliveryMethod === 'shipping' ? address.trim() : null,
          typeof phone === 'string' && phone.trim() ? phone.trim() : null,
          paymentMethod === 'cash_on_delivery' ? 'pending' : 'paid'
        ]
      );
      for (const { product, quantity } of lines) {
        await tx.query(
          `INSERT INTO order_items (order_id, product_id, name, price, quantity, warranty_months)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [id, product.id, product.name, product.price, quantity, product.warrantyMonths]
        );
      }
      return findOrder(tx, id);
    });
  }

  async function updateStatus(id, status) {
    const orderId = parseId(id, 'El pedido no existe');
    return db.transaction(async (tx) => {
      // FOR UPDATE bloquea el pedido para que dos cambios simultáneos no devuelvan el inventario dos veces.
      const [order] = await tx.query('SELECT status FROM orders WHERE id = $1 FOR UPDATE', [orderId]);
      if (!order) {
        throw notFound('El pedido no existe');
      }
      if (!ORDER_STATUS_TRANSITIONS[order.status]?.includes(status)) {
        throw badRequest(`No se puede pasar de "${order.status}" a "${status}"`);
      }
      if (status === 'cancelled') {
        await tx.query(
          `UPDATE products p SET stock = p.stock + i.quantity
           FROM order_items i
           WHERE i.order_id = $1 AND p.id = i.product_id`,
          [orderId]
        );
      }
      await tx.query('UPDATE orders SET status = $2, updated_at = now() WHERE id = $1', [orderId, status]);
      return findOrder(tx, orderId);
    });
  }

  return { listOrders, getOrder, createOrder, updateStatus };
}
