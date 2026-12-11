import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { getProducts } from '../api/productService.js';
import { cartActions, cartReducer, getCartSummary, initialCartState } from '../reducers/cartReducer.js';
import { useAuth } from './AuthContext.jsx';

const CART_KEY = 'tecnonova.cart';
const CartContext = createContext(null);

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY));
    if (!Array.isArray(saved?.items)) {
      return initialCartState;
    }
    return { items: saved.items, ownerId: saved.ownerId ?? null };
  } catch {
    return initialCartState;
  }
}

export function CartProvider({ children }) {
  const { user, checkingSession } = useAuth();
  const [state, dispatch] = useReducer(cartReducer, initialCartState, loadCart);

  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
    localStorage.setItem(CART_KEY, JSON.stringify(state));
  }, [state]);

  // El carrito pertenece al usuario de la sesión: así no se comparte entre cuentas en el mismo navegador.
  const userId = user?.id ?? null;
  useEffect(() => {
    if (!checkingSession) {
      dispatch({ type: cartActions.setOwner, payload: { ownerId: userId } });
    }
  }, [userId, checkingSession]);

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

  // Consulta el catálogo y ajusta existencias, precios y cantidades del carrito.
  // Devuelve true cuando hubo que modificar el carrito, para poder avisarle al cliente.
  const syncWithCatalog = useCallback(async (signal) => {
    const products = await getProducts({}, signal);
    const action = { type: cartActions.syncStock, payload: { products } };
    const changed = cartReducer(stateRef.current, action) !== stateRef.current;
    dispatch(action);
    return changed;
  }, []);

  const value = useMemo(
    () => ({ items: state.items, ...getCartSummary(state.items), addItem, updateQuantity, removeItem, clearCart, syncWithCatalog }),
    [state.items, addItem, updateQuantity, removeItem, clearCart, syncWithCatalog]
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
