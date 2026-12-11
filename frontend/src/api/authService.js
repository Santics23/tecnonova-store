import httpClient from './httpClient.js';

export async function loginRequest(credentials) {
  const { data } = await httpClient.post('/auth/login', credentials);
  return data;
}

export async function registerRequest(payload) {
  const { data } = await httpClient.post('/auth/register', payload);
  return data;
}

export async function getProfile() {
  const { data } = await httpClient.get('/auth/me');
  return data;
}

export async function logoutRequest() {
  await httpClient.post('/auth/logout');
}
