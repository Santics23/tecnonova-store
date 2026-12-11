import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculateShipping, cartActions, cartReducer, getCartSummary, initialCartState } from './cartReducer.js';

const mouse = { id: 7, name: 'Mouse inalámbrico Logitech M170', price: 59000, stock: 4, category: { icon: '🖱️' } };

test('agrega un producto nuevo al carrito', () => {
  const state = cartReducer(initialCartState, { type: cartActions.addItem, payload: { product: mouse, quantity: 1 } });
  assert.equal(state.items.length, 1);
  assert.equal(state.items[0].quantity, 1);
});

test('suma cantidades sin superar las existencias', () => {
  let state = cartReducer(initialCartState, { type: cartActions.addItem, payload: { product: mouse, quantity: 3 } });
  state = cartReducer(state, { type: cartActions.addItem, payload: { product: mouse, quantity: 3 } });
  assert.equal(state.items[0].quantity, 4);
});

test('actualiza, elimina y vacía', () => {
  let state = cartReducer(initialCartState, { type: cartActions.addItem, payload: { product: mouse } });
  state = cartReducer(state, { type: cartActions.updateQuantity, payload: { productId: 7, quantity: 2 } });
  assert.deepEqual(getCartSummary(state.items), { itemCount: 2, subtotal: 118000 });
  state = cartReducer(state, { type: cartActions.removeItem, payload: { productId: 7 } });
  assert.equal(state.items.length, 0);
  assert.deepEqual(cartReducer(state, { type: cartActions.clear }), initialCartState);
});

test('calcula el costo de envío con las reglas que entrega la API', () => {
  const rules = { shippingCost: 15000, freeShippingFrom: 300000 };
  assert.equal(calculateShipping(118000, 'shipping', rules), 15000);
  assert.equal(calculateShipping(450000, 'shipping', rules), 0);
  assert.equal(calculateShipping(118000, 'pickup', rules), 0);
});

test('no agrega productos agotados', () => {
  const state = cartReducer(initialCartState, { type: cartActions.addItem, payload: { product: { ...mouse, stock: 0 } } });
  assert.equal(state, initialCartState);
});

test('sincroniza existencias y precios con el catálogo', () => {
  const keyboard = { ...mouse, id: 8, name: 'Teclado', price: 99000, stock: 5 };
  let state = cartReducer(initialCartState, { type: cartActions.addItem, payload: { product: mouse, quantity: 4 } });
  state = cartReducer(state, { type: cartActions.addItem, payload: { product: keyboard, quantity: 1 } });

  const synced = cartReducer(state, {
    type: cartActions.syncStock,
    payload: { products: [{ ...mouse, stock: 2, price: 55000 }, { ...keyboard, stock: 0 }] }
  });
  assert.equal(synced.items.length, 1);
  assert.equal(synced.items[0].quantity, 2);
  assert.equal(synced.items[0].price, 55000);

  const unchanged = cartReducer(synced, { type: cartActions.syncStock, payload: { products: [{ ...mouse, stock: 2, price: 55000 }] } });
  assert.equal(unchanged, synced);
});

test('el carrito del invitado pasa al usuario y se vacía al cambiar de usuario', () => {
  let state = cartReducer(initialCartState, { type: cartActions.addItem, payload: { product: mouse } });
  state = cartReducer(state, { type: cartActions.setOwner, payload: { ownerId: 2 } });
  assert.equal(state.items.length, 1);
  assert.equal(state.ownerId, 2);

  state = cartReducer(state, { type: cartActions.setOwner, payload: { ownerId: null } });
  assert.deepEqual(state, initialCartState);

  state = cartReducer({ items: [{ productId: 7, quantity: 1 }], ownerId: 2 }, { type: cartActions.setOwner, payload: { ownerId: 3 } });
  assert.deepEqual(state, { items: [], ownerId: 3 });
});
