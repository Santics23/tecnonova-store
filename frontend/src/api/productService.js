import httpClient from './httpClient.js';

export async function getProducts(filters = {}, signal) {
  const { data } = await httpClient.get('/products', { params: filters, signal });
  return data;
}

export async function getProductById(id, signal) {
  const { data } = await httpClient.get(`/products/${id}`, { signal });
  return data;
}

export async function getCategories(signal) {
  const { data } = await httpClient.get('/categories', { signal });
  return data;
}

export async function updateProductStock(id, stock) {
  const { data } = await httpClient.patch(`/products/${id}/stock`, { stock });
  return data;
}
