import { badRequest, notFound } from '../utils/httpError.js';

export const WARRANTY_TYPES = ['warranty', 'technical_service'];
export const WARRANTY_STATUSES = ['received', 'in_review', 'resolved', 'rejected'];

export function createWarrantyService(db) {
  function listWarranties(user) {
    const warranties = user.role === 'admin' ? db.warranties : db.warranties.filter((item) => item.userId === user.id);
    return [...warranties].sort((a, b) => b.id - a.id);
  }

  function createWarranty(user, { orderNumber, productId, type = 'warranty', description } = {}) {
    if (!WARRANTY_TYPES.includes(type)) {
      throw badRequest('Tipo de solicitud no válido');
    }
    if (!description?.trim() || description.trim().length < 10) {
      throw badRequest('Describa el problema con al menos 10 caracteres');
    }
    const order = db.orders.find((item) => item.number === orderNumber && item.userId === user.id);
    if (!order) {
      throw badRequest('El pedido no existe o pertenece a otro cliente');
    }
    if (order.status === 'cancelled') {
      throw badRequest('No se pueden registrar solicitudes sobre pedidos cancelados');
    }
    const item = order.items.find((orderItem) => orderItem.productId === Number(productId));
    if (!item) {
      throw badRequest('El producto no hace parte del pedido');
    }
    const id = Math.max(0, ...db.warranties.map((warranty) => warranty.id)) + 1;
    const warranty = {
      id,
      caseNumber: `GT-${String(id).padStart(5, '0')}`,
      userId: user.id,
      orderNumber,
      productId: item.productId,
      productName: item.name,
      type,
      description: description.trim(),
      status: 'received',
      createdAt: new Date().toISOString()
    };
    db.warranties.push(warranty);
    return warranty;
  }

  function updateStatus(id, status) {
    const warranty = db.warranties.find((item) => item.id === Number(id));
    if (!warranty) {
      throw notFound('La solicitud no existe');
    }
    if (!WARRANTY_STATUSES.includes(status)) {
      throw badRequest('Estado no válido');
    }
    warranty.status = status;
    return warranty;
  }

  return { listWarranties, createWarranty, updateStatus };
}
