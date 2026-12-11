// Fuente única de las reglas de negocio de la tienda.
// El frontend las obtiene desde GET /api/settings para no duplicarlas.
export const SHIPPING_COST = 15000;
export const FREE_SHIPPING_FROM = 300000;
export const PAYMENT_METHODS = ['card', 'pse', 'cash_on_delivery'];
export const DELIVERY_METHODS = ['pickup', 'shipping'];

export const ORDER_STATUS_TRANSITIONS = {
  pending: ['paid', 'cancelled'],
  paid: ['shipped', 'delivered', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: []
};

export const WARRANTY_TYPES = ['warranty', 'technical_service'];

export const WARRANTY_STATUS_TRANSITIONS = {
  received: ['in_review', 'rejected'],
  in_review: ['resolved', 'rejected'],
  resolved: [],
  rejected: []
};

export const WARRANTY_STATUSES = Object.keys(WARRANTY_STATUS_TRANSITIONS);

export function calculateShipping(subtotal, deliveryMethod) {
  if (deliveryMethod !== 'shipping' || subtotal >= FREE_SHIPPING_FROM) {
    return 0;
  }
  return SHIPPING_COST;
}

export function getStoreSettings() {
  return {
    shippingCost: SHIPPING_COST,
    freeShippingFrom: FREE_SHIPPING_FROM,
    paymentMethods: PAYMENT_METHODS,
    deliveryMethods: DELIVERY_METHODS,
    orderStatusTransitions: ORDER_STATUS_TRANSITIONS,
    warrantyStatusTransitions: WARRANTY_STATUS_TRANSITIONS
  };
}
