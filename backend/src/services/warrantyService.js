import { WARRANTY_STATUS_TRANSITIONS, WARRANTY_STATUSES, WARRANTY_TYPES } from '../config/storeRules.js';
import { badRequest, notFound } from '../utils/httpError.js';
import { parseId } from '../utils/ids.js';

export { WARRANTY_STATUSES, WARRANTY_TYPES };

const WARRANTY_SELECT = `
  SELECT w.id, w.case_number AS "caseNumber", w.user_id AS "userId", o.number AS "orderNumber",
         w.product_id AS "productId", w.product_name AS "productName", w.type, w.description,
         w.status, w.created_at AS "createdAt", w.updated_at AS "updatedAt"
  FROM warranties w
  JOIN orders o ON o.id = w.order_id`;

export function createWarrantyService(db) {
  async function findWarranty(executor, id) {
    const [warranty] = await executor.query(`${WARRANTY_SELECT} WHERE w.id = $1`, [id]);
    return warranty;
  }

  function listWarranties(user) {
    return user.role === 'admin'
      ? db.query(`${WARRANTY_SELECT} ORDER BY w.id DESC`)
      : db.query(`${WARRANTY_SELECT} WHERE w.user_id = $1 ORDER BY w.id DESC`, [user.id]);
  }

  async function createWarranty(user, { orderNumber, productId, type = 'warranty', description } = {}) {
    if (!WARRANTY_TYPES.includes(type)) {
      throw badRequest('Tipo de solicitud no válido');
    }
    if (typeof description !== 'string' || description.trim().length < 10) {
      throw badRequest('Describa el problema con al menos 10 caracteres');
    }
    const [order] = await db.query('SELECT id, status FROM orders WHERE number = $1 AND user_id = $2', [
      String(orderNumber ?? ''),
      user.id
    ]);
    if (!order) {
      throw badRequest('El pedido no existe o pertenece a otro cliente');
    }
    if (order.status === 'cancelled') {
      throw badRequest('No se pueden registrar solicitudes sobre pedidos cancelados');
    }
    const [item] = Number.isSafeInteger(Number(productId))
      ? await db.query('SELECT product_id AS "productId", name FROM order_items WHERE order_id = $1 AND product_id = $2', [
          order.id,
          Number(productId)
        ])
      : [];
    if (!item) {
      throw badRequest('El producto no hace parte del pedido');
    }
    const [{ id }] = await db.query(
      `INSERT INTO warranties (user_id, order_id, product_id, product_name, type, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [user.id, order.id, item.productId, item.name, type, description.trim()]
    );
    return findWarranty(db, id);
  }

  async function updateStatus(id, status) {
    const warrantyId = parseId(id, 'La solicitud no existe');
    return db.transaction(async (tx) => {
      const [warranty] = await tx.query('SELECT status FROM warranties WHERE id = $1 FOR UPDATE', [warrantyId]);
      if (!warranty) {
        throw notFound('La solicitud no existe');
      }
      if (!WARRANTY_STATUSES.includes(status)) {
        throw badRequest('Estado no válido');
      }
      if (!WARRANTY_STATUS_TRANSITIONS[warranty.status].includes(status)) {
        throw badRequest(`No se puede pasar de "${warranty.status}" a "${status}"`);
      }
      await tx.query('UPDATE warranties SET status = $2, updated_at = now() WHERE id = $1', [warrantyId, status]);
      return findWarranty(tx, warrantyId);
    });
  }

  return { listWarranties, createWarranty, updateStatus };
}
