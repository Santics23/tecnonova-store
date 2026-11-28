import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import { cartActions, cartReducer, getCartSummary, initialCartState } from '../reducers/cartReducer.js';

const CART_KEY = 'tecnonova.cart';
const CartContext = createContext(null);

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY));
    return Array.isArray(saved?.items) ? saved : initialCartState;
  } catch {
    return initialCartState;
  }
}

export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(cartReducer, initialCartState, loadCart);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(state));
  }, [state]);

  const addItem = useCallback((product, quantity = 1) => {
    dispatch({ type: cartActions.addItem, payload: { product, quantity } });
  }, []);

  const updateQuantity = useCallback((productId, quantity) => {
    dispatch({ type: cartActions.updateQuantity, payload: { productId, quantity } });
  }, []);

  const removeItem = useCallback((productId) => {
    dispatch({ type: cartActions.removeItem, payload: { productId } });
  }, []);

  const clearCart = useCallback(() => dispatch({ type: cartActions.clear }), []);

  const value = useMemo(
    () => ({ items: state.items, ...getCartSummary(state.items), addItem, updateQuantity, removeItem, clearCart }),
    [state.items, addItem, updateQuantity, removeItem, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart debe usarse dentro de CartProvider');
  }
  return context;
}
