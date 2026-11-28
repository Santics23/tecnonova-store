const currencyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0
});

const dateFormatter = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' });

export const formatCurrency = (value) => currencyFormatter.format(value ?? 0);

export const formatDate = (value) => dateFormatter.format(new Date(value));

export const orderStatusLabels = {
  pending: 'Pendiente de pago',
  paid: 'Pagado',
  shipped: 'Enviado',
  delivered: 'Entregado',
  cancelled: 'Cancelado'
};

export const orderStatusFlow = {
  pending: ['paid', 'cancelled'],
  paid: ['shipped', 'delivered', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: []
};

export const paymentLabels = {
  card: 'Tarjeta débito/crédito',
  pse: 'PSE',
  cash_on_delivery: 'Pago contra entrega'
};

export const deliveryLabels = {
  pickup: 'Recoger en tienda',
  shipping: 'Envío a domicilio'
};

export const warrantyTypeLabels = {
  warranty: 'Garantía',
  technical_service: 'Servicio técnico'
};

export const warrantyStatusLabels = {
  received: 'Recibida',
  in_review: 'En revisión',
  resolved: 'Resuelta',
  rejected: 'Rechazada'
};
