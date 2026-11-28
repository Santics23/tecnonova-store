import httpClient from './httpClient.js';

export async function getOrders(signal) {
  const { data } = await httpClient.get('/orders', { signal });
  return data;
}

export async function createOrder(order) {
  const { data } = await httpClient.post('/orders', order);
  return data;
}

export async function updateOrderStatus(id, status) {
  const { data } = await httpClient.patch(`/orders/${id}/status`, { status });
  return data;
}

export async function getWarranties(signal) {
  const { data } = await httpClient.get('/warranties', { signal });
  return data;
}

export async function createWarranty(request) {
  const { data } = await httpClient.post('/warranties', request);
  return data;
}

export async function updateWarrantyStatus(id, status) {
  const { data } = await httpClient.patch(`/warranties/${id}/status`, { status });
  return data;
}

export async function getSalesReport(signal) {
  const { data } = await httpClient.get('/reports/sales', { signal });
  return data;
}
