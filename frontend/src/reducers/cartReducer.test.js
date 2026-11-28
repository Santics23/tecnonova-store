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
  assert.equal(cartReducer(state, { type: cartActions.clear }), initialCartState);
});

test('calcula el costo de envío', () => {
  assert.equal(calculateShipping(118000, 'shipping'), 15000);
  assert.equal(calculateShipping(450000, 'shipping'), 0);
  assert.equal(calculateShipping(118000, 'pickup'), 0);
});
